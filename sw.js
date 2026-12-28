// public/sw.js — Clean Seaside PWA Service Worker
const CACHE_NAME = 'seaside-wrs-v3';

self.addEventListener('install', (event) => {
    event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(
                    keys
                        .filter((key) => key !== CACHE_NAME)
                        .map((key) => caches.delete(key))
                )
            )
            .then(() => self.clients.claim())
    );
});

self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});

self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);

    // Always bypass cache for version checks, cross-origin requests, and Next.js build/HMR chunks
    if (
        url.origin !== self.location.origin ||
        url.pathname === '/api/version' ||
        url.pathname.startsWith('/_next/')
    ) {
        return;
    }

    // Network-first for page navigations so new deployments load promptly
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (response.ok) {
                        const copy = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
                    }
                    return response;
                })
                .catch(async () => {
                    const cached = await caches.match(request);
                    return cached || caches.match('/');
                })
        );
        return;
    }

    // Network-first for stylesheets/scripts to avoid stale layout CSS after deploys
    const isCodeAsset =
        request.destination === 'style' || request.destination === 'script';

    if (isCodeAsset) {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (response.ok) {
                        const copy = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
                    }
                    return response;
                })
                .catch(() => caches.match(request))
        );
        return;
    }

    // Stale-while-revalidate for images/fonts/other static assets
    event.respondWith(
        caches.open(CACHE_NAME).then((cache) =>
            cache.match(request).then((cached) => {
                const networkFetch = fetch(request)
                    .then((response) => {
                        if (response.ok) {
                            cache.put(request, response.clone()).catch(() => {});
                        }
                        return response;
                    })
                    .catch(() => cached);

                return cached || networkFetch;
            })
        )
    );
});