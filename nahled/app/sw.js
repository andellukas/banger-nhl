// BANGER service worker (app-v0.70; v0.19 = offline skořápka podle aktuálních verzí a písma Archivo): appka se otevře i bez signálu, data vždy nejdřív z internetu.
const CACHE = 'banger-app-v7.0';   // app-v5.5 noc NA: góly „od 21. 12. 2026“ s rokem, komentář zive.js bez zdrojů dat   // app-v5.4 konec-zkousky-v1.0   // app-v5.3 zavri-v1.0   // app-v5.2 den-noci-v1.0   // app-v5.1 goly-dop-v2.0   // app-v5.0 zive-v2.0   // app-v4.9 goly-dop-v1.0   // app-v4.8 rok-od-v1.0: „od 6. 12. 2026“ s rokem   // app-v4.6 axislab-v1.0: AxisLab Systems v patičce   // app-v4.5 playoff-v2.1: Šance na play-off rovnou na playoff.html     // app-v4.4 brankari-dnes + unava: A k tomu 7 dalších nástrojů   // app-v4.3 playoff-v2.0 + strely-v1.0: A k tomu 5 dalších     // app-v4.2 predplatne-v2.1 tlačítko na střed, věta A k tomu     // app-v4.1 predplatne-v2.0 kratší nabídka     // app-v4.0 tip-dne-v2.1 den bez tipu po kritice     // app-v3.9 neomezené členství     // app-v3.8 kurzy-cz-v2.0 český kurz   // app-v3.7 ucet-login-v1.0 přihlášení bez souhlasů   // app-v3.6 tip-dne-v2.0 den bez tipu   // app-v3.5 predplatne-v1.7 jen 249 Kč měsíčně   // app-v3.4 predplatne-v1.0 text nabídky   // app-v3.2 Češi pod zápasy   // app-v3.1 Jak sázet   // app-v2.54   // app-v2.21: stránky vždy ověřit na serveru (cache: no-cache), aby oprava přišla hned
const SKORAPKA = ['../app/index.html', '../app/app.js?v=app-v0.70', '../app/app.css?v=app-v0.70', '../styl.css?v=app-v0.70', '../app/manifest.webmanifest', '../app/ikona-192.png', '../fonty/archivo-v3-latin.woff2', '../fonty/archivo-v3-cs.woff2', '../obrazky/rink-banner.svg', '../obrazky/stadium-ice.webp'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(SKORAPKA.map((u) => c.add(new Request(u, { cache: 'reload' }))))).then(() => self.skipWaiting())));   // app-v2.21: chybějící soubor už nezastaví aktualizaci
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return; // účet a platby nikdy z mezipaměti
  const nav = e.request.mode === 'navigate';   // app-v2.22: stránku vždy ověřit na serveru (Request s mode navigate nejde kopírovat)
  e.respondWith((nav ? fetch(e.request.url, { cache: 'no-cache', credentials: 'include' }) : fetch(e.request)).then((r) => {
    if (r.ok) { const k = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, k)); }
    return r;
  }).catch(() => caches.match(e.request)));
});
