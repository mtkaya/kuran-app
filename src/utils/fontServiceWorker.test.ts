import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const code = readFileSync('public/sw.js', 'utf8');
const FONT_CACHE = 'kuran-fonts-v2';
const FONT_PATH = '/fonts/amiri-quran.woff2';
const origin = 'https://quran.test';
interface TestRequest { url: string; method: string }
interface Reply { status: number; ok: boolean; clone(): Reply }
const reply = (status = 200): Reply => ({ status, ok: status >= 200 && status < 300, clone: () => reply(status) });
function makeCache() {
    return {
        addAll: vi.fn<(urls: string[]) => Promise<void>>().mockResolvedValue(undefined),
        match: vi.fn<(request: TestRequest, options?: { ignoreVary?: boolean }) => Promise<Reply | undefined>>().mockResolvedValue(undefined),
        put: vi.fn<(request: TestRequest, response: Reply) => Promise<void>>().mockResolvedValue(undefined),
    };
}
type Cache = ReturnType<typeof makeCache>;
type Event = { request?: TestRequest; waitUntil?: (promise: Promise<unknown>) => void; respondWith?: (promise: Promise<Reply>) => void };
function worker() {
    const listeners = new Map<string, (event: Event) => void>();
    const store = new Map<string, Cache>();
    const cache = (name: string) => {
        if (!store.has(name)) store.set(name, makeCache());
        return store.get(name)!;
    };
    const caches = {
        open: vi.fn(async (name: string) => cache(name)),
        keys: vi.fn(async () => [...store.keys()]),
        delete: vi.fn(async (name: string) => store.delete(name)),
    };
    const fetch = vi.fn<(request: TestRequest) => Promise<Reply>>().mockResolvedValue(reply());
    const skipWaiting = vi.fn(async () => {}), claim = vi.fn(async () => {});
    runInNewContext(code, {
        self: { registration: { scope: origin + '/' }, location: { origin }, addEventListener: (name: string, listener: (event: Event) => void) => listeners.set(name, listener),
            skipWaiting, clients: { claim } },
        caches, fetch, URL, console: { log: vi.fn(), warn: vi.fn(), error: vi.fn() },
        Response: class { status: number; constructor(_body: unknown, options: { status: number }) { this.status = options.status; } },
    });
    const lifecycle = (type: 'install' | 'activate') => {
        let result: Promise<unknown> | undefined;
        listeners.get(type)!({ waitUntil: promise => { result = promise; } });
        if (!result) throw new Error('Missing lifecycle promise');
        return result;
    };
    const request = async (url = origin + FONT_PATH) => {
        const request = { url, method: 'GET' };
        let result: Promise<Reply> | undefined;
        listeners.get('fetch')!({ request, respondWith: promise => { result = promise; } });
        if (!result) throw new Error('Missing response promise');
        return { request, response: await result };
    };
    return { cache, caches, fetch, skipWaiting, claim, lifecycle, request, listeners };
}

describe('bundled font service worker strategy', () => {
    it('pre-caches the bundled font separately before installation completes', async () => {
        const w = worker(); await w.lifecycle('install');
        expect(w.cache(FONT_CACHE).addAll).toHaveBeenCalledWith([origin + FONT_PATH, origin + '/fonts/scheherazade-new-4.500.woff2']);
        expect(w.cache('kuran-static-v1').addAll).toHaveBeenCalledWith(['/', '/index.html', '/manifest.json', '/logo.svg']);
        expect(w.skipWaiting).toHaveBeenCalledOnce();
    });
    it('does not mark the worker installed when offline font pre-caching fails', async () => {
        const w = worker(); w.cache(FONT_CACHE).addAll.mockRejectedValue(new Error('offline'));
        await expect(w.lifecycle('install')).rejects.toThrow('offline');
        expect(w.skipWaiting).not.toHaveBeenCalled();
        expect(w.caches.delete).not.toHaveBeenCalled();
    });
    it('preserves current font, Mushaf, audio and dynamic caches on activation', async () => {
        const w = worker();
        for (const name of [FONT_CACHE, 'kuran-static-v1', 'kuran-audio-v1', 'kuran-dynamic-v1', 'unrelated-cache', 'kuran-fonts-v0']) w.cache(name);
        await w.lifecycle('activate');
        expect(w.caches.delete.mock.calls).toEqual([['kuran-fonts-v0']]);
        expect(w.claim).toHaveBeenCalledOnce();
    });
    it.each([FONT_PATH, '/fonts/scheherazade-new-4.500.woff2'])('serves installed %s offline without any network request', async path => {
        const w = worker(), installed = reply();
        w.cache(FONT_CACHE).match.mockResolvedValue(installed);
        w.fetch.mockRejectedValue(new Error('offline'));
        expect((await w.request(origin + path)).response).toBe(installed);
        expect(w.fetch).not.toHaveBeenCalled();
        expect(w.caches.open).not.toHaveBeenCalledWith('kuran-dynamic-v1');
    });
    it('handles Origin-header variations for the same immutable bundled font offline', async () => {
        const w = worker(), installed = reply();
        w.cache(FONT_CACHE).match.mockImplementation(async (_request, options) => options?.ignoreVary ? installed : undefined);
        w.fetch.mockRejectedValue(new Error('offline'));
        const { request, response } = await w.request();
        expect(response).toBe(installed);
        expect(w.cache(FONT_CACHE).match).toHaveBeenCalledWith(request, { ignoreVary: true });
        expect(w.fetch).not.toHaveBeenCalled();
    });
    it('fills an evicted font cache from a successful same-origin response', async () => {
        const w = worker(); const { request, response } = await w.request();
        expect(response.status).toBe(200);
        expect(w.fetch).toHaveBeenCalledWith(request);
        expect(w.cache(FONT_CACHE).put).toHaveBeenCalledWith(request, expect.objectContaining({ status: 200 }));
    });
    it('does not cache an HTTP error as a font', async () => {
        const w = worker(); w.fetch.mockResolvedValue(reply(404));
        expect((await w.request()).response.status).toBe(404);
        expect(w.cache(FONT_CACHE).put).not.toHaveBeenCalled();
    });
    it('still returns the online font if cache writes fail', async () => {
        const w = worker(); w.cache(FONT_CACHE).put.mockRejectedValue(new Error('quota'));
        expect((await w.request()).response.status).toBe(200);
        expect(w.fetch).toHaveBeenCalledOnce();
    });
    it('still returns the online font if cache reads fail', async () => {
        const w = worker(); w.caches.open.mockRejectedValue(new Error('denied'));
        expect((await w.request()).response.status).toBe(200);
        expect(w.fetch).toHaveBeenCalledOnce();
    });
    it('returns an explicit unavailable response if both cache and network lack the font', async () => {
        const w = worker(); w.fetch.mockRejectedValue(new Error('offline'));
        expect((await w.request()).response.status).toBe(503);
    });
    it('keeps cross-origin font requests on the existing dynamic strategy', async () => {
        const w = worker(); await w.request('https://cdn.test' + FONT_PATH);
        expect(w.caches.open).toHaveBeenCalledWith('kuran-dynamic-v1');
        expect(w.caches.open).not.toHaveBeenCalledWith(FONT_CACHE);
    });
    it.each(['file:', 'capacitor:'])('does not intercept packaged %s assets', protocol => {
        const w = worker(), respondWith = vi.fn();
        w.listeners.get('fetch')!({ request: { url: `${protocol}//localhost${FONT_PATH}`, method: 'GET' }, respondWith });
        expect(respondWith).not.toHaveBeenCalled();
    });
});
