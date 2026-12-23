// sw.js — GoodLedger (WebBasedPOS) Multi-Tenant PWA Service Worker
const CACHE_PREFIX = 'goodledger-pwa';
const BUILD_TAG = new URL(self.location.href).searchParams.get('v') || 'v2';
const SHELL_CACHE = `${CACHE_PREFIX}-shell-${BUILD_TAG}`;
const ASSET_CACHE = `${CACHE_PREFIX}-assets-${BUILD_TAG}`;
const ACTIVE_CACHES = new Set([SHELL_CACHE, ASSET_CACHE]);

const OFFLINE_FALLBACK_URL = '/';

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(SHELL_CACHE)
            .then((cache) => cache.addAll([OFFLINE_FALLBACK_URL]).catch(() => {}))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(
                    keys
                        .filter((key) => key.startsWith(CACHE_PREFIX) && !ACTIVE_CACHES.has(key))
                        .map((key) => caches.delete(key))
                )
            )
            .then(() => self.clients.claim())
    );
});

self.addEventListener('message', (event) => {
    const data = event.data;
    if (!data || typeof data !== 'object') return;

    if (data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    } else if (data.type === 'CLEAR_PWA_CACHES') {
        event.waitUntil(
            caches.keys().then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
        );
    }
});

function isCacheableStaticAsset(url) {
    if (url.origin !== self.location.origin) return false;
    if (url.pathname.startsWith('/_next/static/')) return true;
    return /\.(?:js|css|woff2?|ttf|png|jpg|jpeg|webp|svg|ico)$/i.test(url.pathname);
}

function isNetworkOnlyRoute(url) {
    if (url.origin !== self.location.origin) return true;
    return (
        url.pathname.startsWith('/api/') ||
        url.pathname === '/sw.js' ||
        url.pathname === '/manifest.json'
    );
}

self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);

    // Never cache APIs, auth/version checks, manifests, or cross-origin requests
    if (isNetworkOnlyRoute(url)) {
        return;
    }

    // HTML navigations: NetworkFirst with timeout, fallback to cached route or shell
    if (request.mode === 'navigate') {
        event.respondWith(
            (async () => {
                const controller = new AbortController();
                const timer = setTimeout(() => controller.abort(), 5000);

                try {
                    const response = await fetch(request, { signal: controller.signal });
                    clearTimeout(timer);
                    if (response && response.ok && response.type === 'basic') {
                        const cache = await caches.open(SHELL_CACHE);
                        cache.put(request, response.clone()).catch(() => {});
                    }
                    return response;
                } catch {
                    clearTimeout(timer);
                    const cachedPage = await caches.match(request, { ignoreSearch: false });
                    if (cachedPage) return cachedPage;
                    const cachedShell = await caches.match(OFFLINE_FALLBACK_URL);
                    if (cachedShell) return cachedShell;
                    return new Response('Offline — please reconnect to GoodLedger.', {
                        status: 503,
                        statusText: 'Service Unavailable',
                        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
                    });
                }
            })()
        );
        return;
    }

    // Same-origin static assets: StaleWhileRevalidate / CacheFirst for immutable Next chunks
    if (isCacheableStaticAsset(url)) {
        event.respondWith(
            (async () => {
                const cache = await caches.open(ASSET_CACHE);
                const cached = await cache.match(request);

                const networkFetch = fetch(request)
                    .then((response) => {
                        if (response && response.ok && response.type === 'basic') {
                            cache.put(request, response.clone()).catch(() => {});
                        }
                        return response;
                    })
                    .catch(() => null);

                if (url.pathname.startsWith('/_next/static/') && cached) {
                    return cached;
                }

                if (cached) {
                    event.waitUntil(networkFetch);
                    return cached;
                }

                const fresh = await networkFetch;
                return (
                    fresh ||
                    new Response('', {
                        status: 504,
                        statusText: 'Gateway Timeout',
                    })
                );
            })()
        );
    }
});