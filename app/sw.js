// BANGER service worker (app-v0.24; v0.19 = offline skořápka podle aktuálních verzí a písma Archivo): appka se otevře i bez signálu, data vždy nejdřív z internetu.
const CACHE = 'banger-app-v0.24';
const SKORAPKA = ['../app/index.html', '../app/app.js?v=app-v0.24', '../app/app.css?v=app-v0.24', '../styl.css?v=app-v0.24', '../app/manifest.webmanifest', '../app/ikona-192.png', '../fonty/archivo-latin-standard-normal.woff2', '../fonty/archivo-latin-ext-standard-normal.woff2', '../obrazky/rink-banner.svg', '../obrazky/stadium-ice.webp'];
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
