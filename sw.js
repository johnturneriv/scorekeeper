// Cache only the public app shell. Scores and auth responses never enter Cache Storage.
const version = 'gin500-shell-1';
const root = self.registration.scope;
const sdk = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
const qr = root + 'game-qr.js';
self.addEventListener('install', event => event.waitUntil((async () => {
    const cache = await caches.open(version);
    await cache.addAll([root, qr, sdk]);
    await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
    for (const key of await caches.keys()) {
        if (key.startsWith('gin500-shell-') && key !== version) await caches.delete(key);
    }
    await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    const path = url.origin + url.pathname;
    const page = req.mode === 'navigate' && (path === root || path === root + 'index.html');
    const asset = path === qr || req.url === sdk || path.startsWith(root + 'themes/');
    if (!page && !asset) return;
    event.respondWith((async () => {
        const cache = await caches.open(version);
        const key = page ? root : req.url;
        const saved = await cache.match(key);
        if (saved && !page) return saved;
        try {
            const response = await fetch(req, saved ? {signal: AbortSignal.timeout(4500)} : {});
            if (response.ok) await cache.put(key,response.clone()).catch(() => {});
            else if (saved) return saved;
            return response;
        } catch (err) {
            if (saved) return saved;
            throw err;
        }
    })());
});