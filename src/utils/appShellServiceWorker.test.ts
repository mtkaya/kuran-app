import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const origin = 'https://quran.test';
const code = readFileSync('public/sw.js', 'utf8');
const reply = (marker: string, status = 200) => ({ marker, ok: status >= 200 && status < 300, status, clone() { return reply(marker, status); } });
type Reply = ReturnType<typeof reply>;
const key = (request: string | { url: string }) => typeof request === 'string' ? request : request.url;
function worker() {
    const listeners = new Map<string, (event: unknown) => void>();
    const stores = new Map<string, Map<string, Reply>>();
    const cache = (name: string) => {
        if (!stores.has(name)) stores.set(name, new Map());
        const values = stores.get(name)!;
        return {
            match: vi.fn(async (request: string | { url: string }) => values.get(key(request))),
            put: vi.fn(async (request: string | { url: string }, response: Reply) => { values.set(key(request), response); }),
            addAll: vi.fn(async () => {}),
        };
    };
    const fetch = vi.fn().mockResolvedValue(reply('new shell'));
    const caches = { open: vi.fn(async (name: string) => cache(name)), keys: vi.fn(async () => [...stores.keys()]), delete: vi.fn(async (name: string) => stores.delete(name)) };
    runInNewContext(code, {
        self: { registration: { scope: origin + '/' }, location: { origin }, addEventListener: (name: string, callback: (event: unknown) => void) => listeners.set(name, callback), skipWaiting: vi.fn(), clients: { claim: vi.fn() } },
        caches, fetch, URL, console: { log: vi.fn(), warn: vi.fn() },
        Response: class { status: number; constructor(_body: unknown, options: { status: number }) { this.status = options.status; } },
    });
    async function navigate(path = '/') {
        let response: Promise<Reply> | undefined;
        const request = { url: origin + path, method: 'GET', mode: 'navigate' };
        listeners.get('fetch')!({ request, respondWith: (value: Promise<Reply>) => { response = value; } });
        if (!response) throw new Error('Navigation was not handled');
        return response;
    }
    return { cache, caches, fetch, navigate, stores };
}

describe('release shell update without clearing personal data or media', () => {
    it('returns new HTML on the first navigation even when dynamic cache contains the old intro', async () => {
        const w = worker(); await w.cache('kuran-dynamic-v1').put(origin + '/', reply('old intro'));
        expect((await w.navigate()).marker).toBe('new shell');
        expect(w.fetch).toHaveBeenCalledWith(expect.objectContaining({ mode: 'navigate' }), { cache: 'no-store' });
        expect(w.caches.delete).not.toHaveBeenCalled();
    });
    it('opens a previously unvisited deep link offline with the last successful shell', async () => {
        const w = worker(); await w.navigate('/surah/2');
        w.fetch.mockRejectedValue(new Error('offline'));
        expect((await w.navigate('/notes')).marker).toBe('new shell');
    });
    it('uses the installation shell when no navigation has been cached yet', async () => {
        const w = worker(); await w.cache('kuran-static-v1').put('/index.html', reply('installed shell'));
        w.fetch.mockRejectedValue(new Error('offline'));
        expect((await w.navigate()).marker).toBe('installed shell');
    });
    it('does not overwrite a usable offline shell with an HTTP error', async () => {
        const w = worker(); await w.navigate(); w.fetch.mockResolvedValue(reply('server error', 500));
        expect((await w.navigate()).marker).toBe('new shell');
    });
    it('still displays the online app when browser cache storage is unavailable', async () => {
        const w = worker(); w.caches.open.mockRejectedValue(new Error('denied'));
        expect((await w.navigate()).marker).toBe('new shell');
    });
    it('returns an explicit unavailable response if there is no network or offline shell', async () => {
        const w = worker(); w.fetch.mockRejectedValue(new Error('offline'));
        expect((await w.navigate()).status).toBe(503);
    });
});

describe('native packages do not reuse the web worker over a new bundle', () => {
    it('only unregisters this app worker and does not clear caches or local storage', async () => {
        const inline = readFileSync('index.html', 'utf8').match(/<script>\s*([\s\S]*?)<\/script>/)![1];
        const unregister = vi.fn(async () => true), unrelated = vi.fn();
        const serviceWorker = { register: vi.fn(), getRegistrations: vi.fn(async () => [
            { active: { scriptURL: origin + '/sw.js' }, unregister },
            { active: { scriptURL: origin + '/another-worker.js' }, unregister: unrelated },
        ]) };
        const localStorage = { clear: vi.fn(), setItem: vi.fn(), removeItem: vi.fn() }, caches = { delete: vi.fn() };
        runInNewContext(inline, { window: { Capacitor: { isNativePlatform: () => true } }, location: new URL(origin), navigator: { serviceWorker }, URL, localStorage, caches, console: { warn: vi.fn() } });
        await vi.waitFor(() => expect(unregister).toHaveBeenCalledOnce());
        expect(unrelated).not.toHaveBeenCalled();
        expect(serviceWorker.register).not.toHaveBeenCalled();
        expect(localStorage.clear).not.toHaveBeenCalled();
        expect(localStorage.setItem).not.toHaveBeenCalled();
        expect(localStorage.removeItem).not.toHaveBeenCalled();
        expect(caches.delete).not.toHaveBeenCalled();
    });
});
