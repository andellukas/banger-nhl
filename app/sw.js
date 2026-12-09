// BANGER service worker (app-v0.11): appka se otevře i bez signálu, data vždy nejdřív z internetu.
const CACHE = 'banger-app-v0.11';
const SKORAPKA = ['../app/index.html', '../app/app.js?v=app-v0.11', '../app/app.css?v=app-v0.11', '../styl.css?v=app-v0.11', '../app/manifest.webmanifest', '../app/ikona-192.png', '../fonty/inter-latin-wght-normal.woff2', '../fonty/inter-cs-wght-normal.woff2', '../fonty/barlow-condensed-latin-700-normal.woff2', '../fonty/barlow-condensed-cs-700-normal.woff2', '../obrazky/rink-banner.svg', '../obrazky/stadium-ice.webp'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SKORAPKA)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('../api/index.html')) return; // účet a platby nikdy z mezipaměti
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const k = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, k)); }
    return r;
  }).catch(() => caches.match(e.request)));
});
