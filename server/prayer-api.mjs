import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { isIP } from 'node:net';
import { createDiyanetClient, PrayerApiError } from './diyanet.mjs';
import { openPrayerCache } from './cache.mjs';

export function createPrayerServer({ client, allowedOrigins = [], now = Date.now, trustProxy = false } = {}) {
  const clients = new Map();
  const server = createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    const reply = (status, data) => { if(res.destroyed || res.writableEnded) return; res.writeHead(status); res.end(status === 204 ? undefined : JSON.stringify(data)); };
    const origin = req.headers.origin;
    if (origin) {
      if (!allowedOrigins.includes(origin)) return reply(403, {error:'origin-denied'});
      res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    }
    if (req.method === 'OPTIONS') return reply(204, null);
    if (req.method !== 'GET') return reply(405, {error:'method-not-allowed'});
    // Trust only an explicitly configured loopback proxy which OVERWRITES X-Real-IP.
    // Never use arbitrary X-Forwarded-For supplied by an external client.
    let ip = req.socket.remoteAddress || 'unknown';
    if (trustProxy && ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(ip)) {
      const forwarded = req.headers['x-real-ip'];
      if (typeof forwarded !== 'string' || !isIP(forwarded)) return reply(400,{error:'proxy-ip-required'});
      ip = forwarded;
    }
    const old = clients.get(ip);
    const bucket = old && old.until > now() ? old : { count: 0, until: now() + 60000 };
    if (clients.size >= 2048 && !clients.has(ip)) {
      for (const [key, value] of clients) if (value.until <= now()) clients.delete(key);
      if (clients.size >= 2048) return reply(503, {error:'capacity'});
    }
    clients.set(ip, bucket);
    if (++bucket.count > 60) return reply(429, {error:'rate-limit'});
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname === '/api/prayer/states' && !url.search) return reply(200, await client.states());
      if (url.pathname === '/api/prayer/cities' && [...url.searchParams.keys()].join(',') === 'stateId') return reply(200, await client.cities(url.searchParams.get('stateId')));
      if (url.pathname === '/api/prayer/month' && [...url.searchParams.keys()].sort().join(',') === 'cityId,stateId') return reply(200, await client.month(url.searchParams.get('stateId'), url.searchParams.get('cityId')));
      return reply(404, {error:'not-found'});
    } catch (error) {
      // Never return upstream messages, tokens, URLs or credentials to the client/log.
      const safe = error instanceof PrayerApiError ? error : new PrayerApiError('server-error', 500);
      return reply(safe.status, { error: safe.code });
    }
  });
  server.requestTimeout = 15000; server.headersTimeout = 10000; server.maxHeadersCount = 30;
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const disk = await openPrayerCache(process.env.PRAYER_CACHE_FILE || '.cache/prayer-cache.json');
  const client = createDiyanetClient({email:process.env.DIYANET_EMAIL, password:process.env.DIYANET_PASSWORD,initialCache:disk.seed,persistCache:disk.save});
  const allowedOrigins = (process.env.PRAYER_ALLOWED_ORIGINS || '').split(',').map(s=>s.trim()).filter(Boolean);
  const server = createPrayerServer({client, allowedOrigins,trustProxy:process.env.PRAYER_TRUST_PROXY === '1'});
  const port = Number(process.env.PRAYER_PORT || 8787);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PRAYER_PORT');
  server.listen(port, '127.0.0.1', () => console.log('Prayer API listening on loopback port ' + port));
}
