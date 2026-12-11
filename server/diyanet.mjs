import { PRAYER_KEYS, validDate } from '../wearables/huawei/entry/src/main/js/default/common/protocol.js';

export class PrayerApiError extends Error {
  constructor(code, status = 502) { super(code); this.code = code; this.status = status; }
}
const field = (value, name) => value?.[name] ?? value?.[name[0].toUpperCase() + name.slice(1)];
const fail = () => { throw new PrayerApiError('invalid-upstream'); };
export const placeId = value => {
  if (!/^\d{1,10}$/.test(String(value)) || Number(value) < 1 || Number(value) > 2147483647) throw new PrayerApiError('invalid-place', 400);
  return Number(value);
};
export function places(raw) {
  if (!Array.isArray(raw) || raw.length > 10000) return fail();
  const seen = new Set();
  return raw.map(item => {
    const id = placeId(field(item, 'id')), name = field(item, 'name');
    if (typeof name !== 'string' || !name.trim() || name.length > 100 || /[\u0000-\u001f]/.test(name) || seen.has(id)) return fail();
    seen.add(id); return { id, name };
  });
}

// V1 is deliberately Turkey-only: never infer a city's time zone from the phone.
export function normalizeMonth(raw) {
  if (!Array.isArray(raw) || !raw.length || raw.length > 40) return fail();
  const seen = new Set();
  const days = raw.map(item => {
    const iso = field(item, 'gregorianDateShortIso8601');
    const date = typeof iso === 'string' ? iso.slice(0, 10) : '';
    if (!validDate(date) || (iso.length > 10 && !/^20\d\d-\d\d-\d\dT00:00:00(?:\.0+)?(?:Z|[+-]\d\d:\d\d)?$/.test(iso)) || seen.has(date)) return fail();
    seen.add(date);
    const times = PRAYER_KEYS.map(key => {
      const time = field(item, key);
      if (typeof time !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return fail();
      return Math.floor(Date.parse(`${date}T${time}:00+03:00`) / 1000);
    });
    // Fail closed if Turkey changes its time-zone rules, rather than showing a guessed hour.
    const formatter = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    times.forEach((time, i) => { if (formatter.format(new Date(time * 1000)) !== field(item, PRAYER_KEYS[i]) || (i && time <= times[i-1])) fail(); });
    return { date, offset: 180, times };
  }).sort((a,b) => a.date.localeCompare(b.date));
  for (let i = 1; i < days.length; i++) if (Date.parse(days[i].date) - Date.parse(days[i-1].date) !== 86400000) fail();
  return days;
}

export function createDiyanetClient({ email, password, fetchImpl = fetch, now = Date.now, maxEntries = 512, initialCache = {entries:[],budgets:[]}, persistCache = async () => {} } = {}) {
  let token = null, authFlight = null;
  const cache = new Map(initialCache.entries), flights = new Map(), budgets = new Map(initialCache.budgets), failures = new Map();
  const persist = () => persistCache({v:1,entries:[...cache],budgets:[...budgets]});
  const origin = 'https://awqatsalah.diyanet.gov.tr';
  async function request(path, options = {}) {
    let response;
    try { response = await fetchImpl(origin + path, { ...options, redirect: 'error', signal: AbortSignal.timeout(12000) }); }
    catch { throw new PrayerApiError('upstream-unavailable'); }
    if (response.status === 429) throw new PrayerApiError('upstream-quota', 429);
    if (response.status === 401 || response.status === 403) throw new PrayerApiError('upstream-auth', 503);
    if (!response.ok) throw new PrayerApiError('upstream-unavailable');
    // Bound the actual response, not just its optional Content-Length header.
    const reader = response.body?.getReader();
    if (!reader) return fail();
    const chunks = []; let bytes = 0;
    try {
      while (true) { const part = await reader.read(); if (part.done) break; bytes += part.value.length; if (bytes > 2000000) { await reader.cancel(); return fail(); } chunks.push(part.value); }
      const body = Buffer.concat(chunks).toString('utf8');
      const json = JSON.parse(body);
      if (field(json, 'success') !== true || !Object.hasOwn(json, 'data') && !Object.hasOwn(json, 'Data')) return fail();
      return field(json, 'data');
    } catch (error) { if (error instanceof PrayerApiError) throw error; return fail(); }
  }
  async function authorize() {
    if (!email || !password) throw new PrayerApiError('configuration-required', 503);
    if (token && token.expires > now()) return token.access;
    if (authFlight) return authFlight;
    authFlight = (async () => {
      let value;
      if (token?.refresh) {
        try { value = await request('/Auth/RefreshToken/' + encodeURIComponent(token.refresh)); }
        catch (error) { if (error.code !== 'upstream-auth') throw error; }
      }
      if (!value) value = await request('/Auth/Login', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ email, password }) });
      const access = field(value, 'accessToken'), refresh = field(value, 'refreshToken');
      if (typeof access !== 'string' || !access || typeof refresh !== 'string' || !refresh || access.length > 16384 || refresh.length > 16384) return fail();
      token = { access, refresh, expires: now() + 44 * 60000 }; return access;
    })();
    try { return await authFlight; } finally { authFlight = null; }
  }
  async function cached(path, ttl, normalize) {
    const old = cache.get(path);
    if (old && old.expires > now()) return old.value;
    const failure = failures.get(path);
    if (failure && failure.until > now()) throw failure.error;
    if (flights.has(path)) return flights.get(path);
    const promise = (async () => {
      // A conservative local ceiling; the real provider quota remains authoritative.
      const bucket = budgets.get(path);
      if (bucket && bucket.until > now() && bucket.count >= 8) throw new PrayerApiError('upstream-quota', 429);
      const counter = bucket && bucket.until > now() ? bucket : { count: 0, until: now() + 31*86400000 };
      if (budgets.size >= 4096 && !budgets.has(path)) throw new PrayerApiError('capacity', 503);
      const access = await authorize();
      budgets.set(path, counter); counter.count++;
      await persist();
      let raw;
      try { raw = await request(path, {headers:{Authorization:'Bearer ' + access}}); }
      catch (error) {
        // One refresh/retry only; failed data requests are never cached as success.
        if (error.code !== 'upstream-auth') throw error;
        if (token?.access === access) token.expires = 0;
        const refreshed = await authorize();
        if (counter.count >= 8) throw new PrayerApiError('upstream-quota',429);
        counter.count++; await persist();
        raw = await request(path, {headers:{Authorization:'Bearer ' + refreshed}});
      }
      const value = normalize(raw);
      if (cache.size >= maxEntries) cache.delete(cache.keys().next().value);
      cache.set(path, { value, expires: now() + ttl });
      try { await persist(); } catch { cache.delete(path); throw new PrayerApiError('cache-write-failed',503); }
      failures.delete(path); return value;
    })();
    flights.set(path, promise);
    try { return await promise; }
    catch (error) {
      if (error.code !== 'configuration-required') {
        if (failures.size >= maxEntries) failures.delete(failures.keys().next().value);
        failures.set(path,{error,until:now() + (error.code === 'upstream-quota' ? 15*60000 : 60000)});
      }
      throw error;
    } finally { flights.delete(path); }
  }
  async function states() {
    const countries = await cached('/api/Place/Countries', 7*86400000, places);
    const turkey = countries.find(p => ['türkiye','turkey'].includes(p.name.toLocaleLowerCase('tr-TR')));
    if (!turkey) throw new PrayerApiError('unsupported-country', 503);
    return cached('/api/Place/States/' + turkey.id, 7*86400000, places);
  }
  async function cities(stateId) {
    const id = placeId(stateId);
    if (!(await states()).some(p => p.id === id)) throw new PrayerApiError('invalid-place', 400);
    return cached('/api/Place/Cities/' + id, 7*86400000, places);
  }
  async function month(stateId, cityId) {
    const id = placeId(cityId), state = placeId(stateId);
    const city = (await cities(state)).find(p => p.id === id);
    if (!city) throw new PrayerApiError('invalid-place', 400);
    const path = '/api/PrayerTime/Monthly/' + id;
    const normalize = raw => ({days:normalizeMonth(raw),fetchedAt:now()});
    let value = await cached(path, 25*86400000, normalize);
    const today = new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now()));
    if (!value.days.some(day=>day.date === today)) {
      if (value.fetchedAt > now() - 15*60000) throw new PrayerApiError('stale-upstream',503);
      cache.delete(path);
      value = await cached(path, 25*86400000, normalize);
      if (!value.days.some(day=>day.date === today)) throw new PrayerApiError('stale-upstream',503);
    }
    return { source: 'diyanet', zone: 'Europe/Istanbul', city, days:value.days, fetchedAt:value.fetchedAt };
  }
  return { states, cities, month };
}
