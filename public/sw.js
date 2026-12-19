// Kur'an App Service Worker
const CACHE_NAME = 'kuran-app-v1';
const STATIC_CACHE = 'kuran-static-v1';
const DYNAMIC_CACHE = 'kuran-dynamic-v1';
const AUDIO_CACHE = 'kuran-audio-v1';
// HTML must not be served stale after a release. Keep media caches intact.
const SHELL_CACHE = 'kuran-shell-v2';
// Keep fonts separate: adding offline font support must not evict downloaded
// Mushaf pages or audio from the existing caches.
const FONT_CACHE = 'kuran-fonts-v2';
const BUNDLED_FONTS = [
    'fonts/amiri-quran.woff2',
    'fonts/scheherazade-new-4.500.woff2'
].map(path => new URL(path, self.registration.scope).href);

// Assets to cache immediately on install
const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/manifest.json',
    '/logo.svg'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
    console.log('[SW] Installing Service Worker...');
    event.waitUntil(
        Promise.all([
            caches.open(STATIC_CACHE).then((cache) => {
                console.log('[SW] Caching static assets');
                return cache.addAll(STATIC_ASSETS);
            }),
            caches.open(FONT_CACHE).then(cache => cache.addAll(BUNDLED_FONTS)),
        ])
            .then(() => self.skipWaiting())
    );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
    console.log('[SW] Activating Service Worker...');
    event.waitUntil(
        caches.keys()
            .then((cacheNames) => {
                return Promise.all(
                    cacheNames
                        .filter((name) => {
                            return name.startsWith('kuran-') &&
                                name !== STATIC_CACHE &&
                                name !== DYNAMIC_CACHE &&
                                name !== AUDIO_CACHE &&
                                name !== SHELL_CACHE &&
                                name !== FONT_CACHE;
                        })
                        .map((name) => {
                            console.log('[SW] Deleting old cache:', name);
                            return caches.delete(name);
                        })
                );
            })
            .then(() => self.clients.claim())
    );
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    // Skip non-GET requests
    if (request.method !== 'GET') return;

    // Skip chrome-extension and other non-http(s) requests
    if (!url.protocol.startsWith('http')) return;

    if (url.origin === self.location.origin && request.mode === 'navigate') {
        event.respondWith(handleNavigation(request));
        return;
    }

    if (url.origin === self.location.origin && BUNDLED_FONTS.includes(request.url)) {
        event.respondWith(handleBundledFontRequest(request));
        return;
    }

    // Handle audio files specially
    if (url.pathname.includes('/audio/') || request.url.includes('everyayah.com')) {
        event.respondWith(handleAudioRequest(request));
        return;
    }

    // Handle Mushaf images
    if (url.pathname.includes('/mushaf/')) {
        event.respondWith(handleMushafRequest(request));
        return;
    }

    // Handle API requests (don't cache)
    if (url.pathname.includes('/api/')) {
        event.respondWith(fetch(request));
        return;
    }

    // For all other requests, use stale-while-revalidate strategy
    event.respondWith(staleWhileRevalidate(request));
});

async function handleNavigation(request) {
    const shellUrl = new URL('index.html', self.registration.scope).href;
    let cache;
    try { cache = await caches.open(SHELL_CACHE); } catch { /* Online reading still works. */ }
    let response;
    try {
        response = await fetch(request, { cache: 'no-store' });
        if (response.ok) {
            if (cache) {
                try {
                    await cache.put(shellUrl, response.clone());
                    await cache.put(request, response.clone());
                } catch { /* A full cache must not replace a successful response. */ }
            }
            return response;
        }
    } catch { /* Use the last usable shell only when the network is unavailable. */ }
    try {
        const cached = cache && (await cache.match(request) || await cache.match(shellUrl));
        if (cached) return cached;
        const installed = await (await caches.open(STATIC_CACHE)).match('/index.html');
        if (installed) return installed;
    } catch { /* Storage may be blocked. */ }
    return response || new Response(null, { status: 503, statusText: 'App unavailable offline' });
}

// The immutable bundled font is available as soon as installation succeeds,
// without depending on a previous visit to the reader or on a CDN.
async function handleBundledFontRequest(request) {
    let cache;
    try {
        cache = await caches.open(FONT_CACHE);
        // CSS font requests carry Origin while installation prefetches may
        // not. Vary: Origin must not hide this same-origin immutable asset.
        const cached = await cache.match(request, { ignoreVary: true });
        if (cached) return cached;
    } catch (error) {
        console.warn('[SW] Font cache read failed:', error);
    }
    try {
        const response = await fetch(request);
        if (response.ok && cache) {
            try { await cache.put(request, response.clone()); }
            catch (error) { console.warn('[SW] Font cache write failed:', error); }
        }
        return response;
    } catch {
        return new Response(null, { status: 503, statusText: 'Font unavailable offline' });
    }
}

// Stale-while-revalidate strategy
async function staleWhileRevalidate(request) {
    const cache = await caches.open(DYNAMIC_CACHE);
    const cachedResponse = await cache.match(request);

    const fetchPromise = fetch(request)
        .then((networkResponse) => {
            if (networkResponse.ok) {
                cache.put(request, networkResponse.clone());
            }
            return networkResponse;
        })
        .catch(() => cachedResponse);

    return cachedResponse || fetchPromise;
}

// Handle audio with cache-first strategy
async function handleAudioRequest(request) {
    const cache = await caches.open(AUDIO_CACHE);
    const cachedResponse = await cache.match(request);

    if (cachedResponse) {
        console.log('[SW] Serving audio from cache:', request.url);
        return cachedResponse;
    }

    try {
        const networkResponse = await fetch(request);
        if (networkResponse.ok) {
            // Clone and cache the response
            cache.put(request, networkResponse.clone());
            console.log('[SW] Cached new audio:', request.url);
        }
        return networkResponse;
    } catch (error) {
        console.error('[SW] Audio fetch failed:', error);
        // Return an empty response for failed audio
        return new Response(null, { status: 503, statusText: 'Audio unavailable' });
    }
}

// Handle Mushaf images with cache-first strategy
async function handleMushafRequest(request) {
    const cache = await caches.open(STATIC_CACHE);
    const cachedResponse = await cache.match(request);

    if (cachedResponse) {
        return cachedResponse;
    }

    try {
        const networkResponse = await fetch(request);
        if (networkResponse.ok) {
            cache.put(request, networkResponse.clone());
        }
        return networkResponse;
    } catch (error) {
        console.error('[SW] Mushaf fetch failed:', error);
        return new Response(null, { status: 503, statusText: 'Image unavailable' });
    }
}

// Listen for messages from the main app
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }

    if (event.data && event.data.type === 'CACHE_AUDIO') {
        // Pre-cache audio for a specific surah
        const { surahId, reciterId } = event.data;
        cacheAudioForSurah(surahId, reciterId);
    }

    if (event.data && event.data.type === 'CLEAR_AUDIO_CACHE') {
        caches.delete(AUDIO_CACHE);
    }
});

// Pre-cache audio for offline listening
async function cacheAudioForSurah(surahId, reciterId) {
    const cache = await caches.open(AUDIO_CACHE);
    // The app will send specific URLs to cache
    console.log(`[SW] Pre-caching audio for Surah ${surahId} with reciter ${reciterId}`);
}
