import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const fontPath = 'fonts/scheherazade-new-4.500.woff2';
const swSource = readFileSync('public/sw.js', 'utf8');

function worker(scope = 'https://reader.example/') {
    const handlers: Record<string, (event: unknown) => void> = {};
    const cache = { addAll: vi.fn().mockResolvedValue(undefined), match: vi.fn(), put: vi.fn().mockResolvedValue(undefined) };
    const open = vi.fn().mockResolvedValue(cache);
    const network = vi.fn();
    runInNewContext(swSource, {
        self: { registration: { scope }, location: { origin: new URL(scope).origin },
            addEventListener: (name: string, handler: (event: unknown) => void) => { handlers[name] = handler; },
            skipWaiting: vi.fn().mockResolvedValue(undefined) },
        caches: { open }, fetch: network, URL, Response, console: { log: vi.fn(), warn: vi.fn(), error: vi.fn() },
    });
    const request = (url = new URL(fontPath, scope).href) => {
        let response: Promise<Response> | undefined;
        handlers.fetch({ request: { url, method: 'GET' }, respondWith: (promise: Promise<Response>) => { response = promise; } });
        return response!;
    };
    return { handlers, cache, open, network, request };
}

describe('local digital reading font delivery', () => {
    it('ships the exact official WOFF2, its license and a single local font-face', () => {
        const bytes = readFileSync(`public/${fontPath}`);
        expect(bytes.subarray(0, 4).toString()).toBe('wOF2');
        expect(bytes.length).toBe(124783);
        expect(createHash('sha256').update(bytes).digest('hex')).toBe('fd12c322cd8a0033d5c30b0a9fc0432e1d51288cd065f3f04a85a7974f1de3b7');
        expect(readFileSync('public/fonts/scheherazade-new-OFL.txt', 'utf8')).toContain('SIL OPEN FONT LICENSE Version 1.1');
        const css = readFileSync('src/index.css', 'utf8');
        expect(css).toContain(`src: url('/${fontPath}') format('woff2');`);
        expect(css).not.toContain('family=Scheherazade+New');
        expect(css.match(/font-family: 'Scheherazade New'/g)).toHaveLength(1);
    });

    it.each(['https://reader.example/', 'https://reader.example/quran/'])('precaches both reading faces under scope %s', async scope => {
        const { handlers, cache } = worker(scope);
        let installed: Promise<unknown> | undefined;
        handlers.install({ waitUntil: (promise: Promise<unknown>) => { installed = promise; } });
        await installed;
        expect(cache.addAll).toHaveBeenCalledWith(expect.arrayContaining([
            new URL(fontPath, scope).href, new URL('fonts/amiri-quran.woff2', scope).href,
        ]));
    });

    it('serves an offline precached face without reaching the network', async () => {
        const { cache, open, network, request } = worker();
        const cached = new Response('cached font');
        cache.match.mockImplementation((_request: unknown, options?: CacheQueryOptions) =>
            Promise.resolve(options?.ignoreVary ? cached : undefined));
        expect(await request()).toBe(cached);
        expect(cache.match).toHaveBeenCalledWith(expect.anything(), { ignoreVary: true });
        expect(open).toHaveBeenCalledWith('kuran-fonts-v2');
        expect(network).not.toHaveBeenCalled();
    });

    it('caches a successful local font response but not an HTTP error', async () => {
        const { cache, network, request } = worker();
        cache.match.mockResolvedValue(undefined);
        network.mockResolvedValueOnce(new Response('font bytes')).mockResolvedValueOnce(new Response(null, { status: 404 }));
        expect((await request()).status).toBe(200);
        expect(cache.put).toHaveBeenCalledTimes(1);
        expect((await request()).status).toBe(404);
        expect(cache.put).toHaveBeenCalledTimes(1);
    });

    it('returns an explicit font failure rather than an undefined successful response', async () => {
        const { cache, network, request } = worker();
        cache.match.mockResolvedValue(undefined);
        network.mockRejectedValue(new Error('offline'));
        expect((await request()).status).toBe(503);
        expect(cache.put).not.toHaveBeenCalled();
    });

    it('keeps successful online font loading when cache storage is unavailable', async () => {
        const { open, network, request } = worker();
        open.mockRejectedValue(new Error('cache unavailable'));
        network.mockResolvedValue(new Response('font'));
        expect((await request()).status).toBe(200);
    });

    it('does not discard a successful download when the cache quota is exhausted', async () => {
        const { cache, network, request } = worker();
        cache.match.mockResolvedValue(undefined);
        cache.put.mockRejectedValue(new DOMException('full', 'QuotaExceededError'));
        network.mockResolvedValue(new Response('font'));
        expect((await request()).status).toBe(200);
    });
});
