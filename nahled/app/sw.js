// BANGER service worker (app-v0.70; v0.19 = offline skořápka podle aktuálních verzí a písma Archivo): appka se otevře i bez signálu, data vždy nejdřív z internetu.
const CACHE = 'banger-app-v8.1';   // app-v5.15 zive-v2.4: podnadpis se při živém stavu nezalomí (noc NA)
//   // app-v5.14 den-vecer-v1.0 + konec-tipu-v1.0 (noc NA)
//   // app-v5.13 (NB)
//   // app-v5.12 jeden-seznam-v1.0 (NB)
//   // app-v5.11 noc-NC: kritik celku
//   // app-v5.10 noc-NC: hlídání brankářů bez slibu e-mailu
//   // app-v5.9 noc-NC: úklid starých mezipamětí i při prvním požadavku (stará verze ji po aktivaci nové ještě stihla znovu založit – v Chrome Lukáše zůstala banger-app-v6.8)   // app-v5.8 nove-stranky-v1.8
//      // app-v5.7 stavy-v1.0 (NB)
//   // app-v5.6 noc-NC: Účet ve všech stavech, ikona-v2, skořápka podle aktuálních verzí, stránky v mezipaměti bez ?parametrů
// předtím:   // app-v5.5 noc NA: góly „od 21. 12. 2026“ s rokem, komentář zive.js bez zdrojů dat   // app-v5.4 konec-zkousky-v1.0   // app-v5.3 zavri-v1.0   // app-v5.2 den-noci-v1.0   // app-v5.1 goly-dop-v2.0   // app-v5.0 zive-v2.0   // app-v4.9 goly-dop-v1.0   // app-v4.8 rok-od-v1.0: „od 6. 12. 2026“ s rokem   // app-v4.6 axislab-v1.0: AxisLab Systems v patičce   // app-v4.5 playoff-v2.1: Šance na play-off rovnou na playoff.html     // app-v4.4 brankari-dnes + unava: A k tomu 7 dalších nástrojů   // app-v4.3 playoff-v2.0 + strely-v1.0: A k tomu 5 dalších     // app-v4.2 predplatne-v2.1 tlačítko na střed, věta A k tomu     // app-v4.1 predplatne-v2.0 kratší nabídka     // app-v4.0 tip-dne-v2.1 den bez tipu po kritice     // app-v3.9 neomezené členství     // app-v3.8 kurzy-cz-v2.0 český kurz   // app-v3.7 ucet-login-v1.0 přihlášení bez souhlasů   // app-v3.6 tip-dne-v2.0 den bez tipu   // app-v3.5 predplatne-v1.7 jen 249 Kč měsíčně   // app-v3.4 predplatne-v1.0 text nabídky   // app-v3.2 Češi pod zápasy   // app-v3.1 Jak sázet   // app-v2.54   // app-v2.21: stránky vždy ověřit na serveru (cache: no-cache), aby oprava přišla hned
const SKORAPKA = ['../app/index.html', '../app/app.css?v=app-v5.13', '../app/app.js?v=app-v5.15', '../app/plocha2.js?v=app-v5.7', '../app/v10app.js?v=app-v2.52', '../app/zavri.js?v=zavri-v1.0', '../app/zive.js?v=zive-v2.4', '../styl.css?v=app-v0.70', '../app/manifest.webmanifest', '../app/ikona-192.png?v=ikona-v2', '../fonty/archivo-v3-latin.woff2', '../fonty/archivo-v3-cs.woff2', '../data/dnes.json'];   // app-v5.6: i dnešní data – appka bez signálu ukáže zápasy hned po první návštěvě: stejné adresy jako index.html (dřív app-v0.70 – offline skořápka neseděla)
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(SKORAPKA.map((u) => c.add(new Request(u, { cache: 'reload' }))))).then(() => self.skipWaiting())));   // app-v2.21: chybějící soubor už nezastaví aktualizaci
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
let uklizeno = false;
const uklid = () => caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k.indexOf('banger-app-') === 0).map((k) => caches.delete(k))));
self.addEventListener('fetch', (e) => {
  if (!uklizeno) { uklizeno = true; e.waitUntil(uklid()); }   // app-v5.9
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return; // účet a platby nikdy z mezipaměti
  const nav = e.request.mode === 'navigate';   // app-v2.22: stránku vždy ověřit na serveru (Request s mode navigate nejde kopírovat)
  e.respondWith((nav ? fetch(e.request.url, { cache: 'no-cache', credentials: 'include' }) : fetch(e.request)).then((r) => {
    if (r.ok) { const k = r.clone(); caches.open(CACHE).then((c) => c.put(nav ? u.origin + u.pathname : e.request, k)); }   // app-v5.5: stránka jednou bez ?x= (mezipaměť neroste s každým odkazem)
    return r;
  }).catch(() => nav ? zaloha(u, e.request) : caches.match(e.request)));
});
// app-v5.6 (pozor: žádné '../index.html' v uvozovkách – nahled.py je přepíše na cestu): offline stránka – přesná adresa bez ?x=, pak …/index.html (skořápka se stáhne pod tímhle jménem), pak cokoli se stejnou cestou
function zaloha(u, req) {
  const p = u.origin + u.pathname;
  return caches.match(p).then((m) => m || (/\/$/.test(u.pathname) ? caches.match(p + 'index.html') : null)).then((m) => m || caches.match(req, { ignoreSearch: true }));
}
