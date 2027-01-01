// BANGER app-v6.0 (Lukáš 1. 1. 2027: „aplikace bude vypadat úplně stejně jako stránky“): aplikace = web.
// Tenhle service worker jen uklidí starou aplikaci (app-v5.x, mezipaměti banger-app-*) a sám se odregistruje.
// Offline teď zajišťuje service worker webu sw.js v kořeni (pwa-v1.0, web/vzhled-v8/sw.js) – registruje ho index.html a pwa.js.
const VERZE = 'app-v6.0-uklid';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k.indexOf('banger-app-') === 0).map((k) => caches.delete(k))))
    .then(() => self.registration.unregister())
    .then(() => self.clients.matchAll({ type: 'window' }))
    .then((cs) => cs.forEach((c) => { try { c.navigate(c.url); } catch (x) { } }))
));
