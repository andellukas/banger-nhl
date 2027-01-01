// BANGER service worker webu – pwa-v1.0 (app-v6.0, Lukáš 1. 1. 2027 11:37: „aplikace bude vypadat úplně stejně jako stránky“).
// Aplikace = web. Tenhle soubor leží v kořeni webu (banger-tipy.cz/sw.js), takže pokryje všechny stránky.
// Registruje se JEN v aplikaci (start z plochy, nebo otevření /app/) – obyčejnému návštěvníkovi webu se nic nemění (pwa.js).
// Vždy nejdřív z internetu (nic zastaralého), mezipaměť jen když není signál. Účet a platby (/api/) nikdy z mezipaměti.
// Klíč mezipaměti = adresa bez ?parametrů → každý soubor jen jednou (mezipaměť neroste s verzemi ?v=).
const CACHE = 'banger-web-v1';
const KOREN = new URL('./', self.location.href);
const ZAKLAD = ['./', 'vysledky.html', 'telegram.html', 'jak-to-funguje.html', 'ucet.html', 'cenik.html', 'bankroll.html'];
const ok = (r) => !!r && r.status === 200 && r.type === 'basic';
const klic = (u) => { u = new URL(u, KOREN); return u.origin + u.pathname; };
async function predem() {
  const c = await caches.open(CACHE), dalsi = new Set([new URL('../nahled/app/index.html', KOREN).href]);
  for (const p of ZAKLAD) {
    const s = new URL(p, KOREN).href;
    try {
      const r = await fetch(s, { cache: 'no-cache', credentials: 'include' }); if (!ok(r)) continue;
      const t = await r.clone().text(); await c.put(klic(s), r);
      t.replace(/(?:src|href)="([^"#:]+\.(?:css|js|woff2|png|webp|svg)(?:\?[^"]*)?)"/g, (m, a) => { const u = new URL(a, s); if (u.origin === KOREN.origin) dalsi.add(u.href); return m; });
    } catch (x) { }
  }
  await Promise.allSettled([...dalsi].map((a) => fetch(a, { cache: 'no-cache' }).then((r) => ok(r) ? c.put(klic(a), r) : null)));
}
self.addEventListener('install', (e) => e.waitUntil(predem().catch(() => { }).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && /^banger-(web|app)-/.test(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
function offline() {
  return new Response('<!doctype html><html lang="cs"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0a0b0d"><title>BANGER – bez signálu</title>'
    + '<body style="margin:0;background:#0a0b0d;color:#fff;font:16px/1.5 system-ui,sans-serif"><div style="padding:24px 16px;max-width:560px;margin:0 auto"><p style="font-size:20px;font-weight:700;margin:0 0 8px">Teď nejsi připojený</p>'
    + '<p style="color:#9aa0a6;margin:0 0 24px">Tuhle stránku jsi ještě neotevřel, takže ji bez signálu neukážeme.</p><a href="' + KOREN.href + '" style="display:block;text-align:center;background:#32d17a;color:#0a0b0d;font-weight:700;border-radius:12px;padding:12px;text-decoration:none">Zpět na Tipy</a></div></body></html>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
async function zaloha(u, nav) {
  const c = await caches.open(CACHE), k = u.origin + u.pathname;
  let m = await c.match(k);
  if (!m && /\/$/.test(u.pathname)) m = await c.match(k + 'index.html');
  if (!m && /\/index\.html$/.test(u.pathname)) m = await c.match(k.replace(/index\.html$/, ''));
  return m || (nav ? offline() : Response.error());
}
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== KOREN.origin || /\/api\//.test(u.pathname) || /\/sw\.js$/.test(u.pathname) || r.headers.has('range')) return;
  const nav = r.mode === 'navigate';
  // stránka vždy ověřená na serveru (no-cache); přesměrování (/app/ → /nahled/app/) nechá na prohlížeči (redirect: manual)
  const f = nav ? fetch(r.url, { cache: 'no-cache', credentials: 'include', redirect: 'manual' }) : fetch(r);
  e.respondWith(f.then((res) => {
    if (ok(res)) { const kopie = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(klic(r.url), kopie)).catch(() => { })); }
    return res;
  }).catch(() => zaloha(u, nav)));
});
