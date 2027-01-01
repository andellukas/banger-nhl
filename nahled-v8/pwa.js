/* pwa-v1.0 (app-v6.0, Lukáš 1. 1. 2027 11:37: „aplikace bude vypadat úplně absolutně stejně jako stránky, žádný rozdíl“).
   Aplikace = web. Každá stránka má odkaz na manifest aplikace (přidání na plochu z menu prohlížeče).
   V aplikaci (spuštěné z plochy, nebo po otevření /app/ – značka banger-app v sessionStorage) zaregistruje service worker
   sw.js z kořene webu → stránky, které už člověk otevřel, fungují i bez signálu.
   Obyčejnému návštěvníkovi webu se nic nemění: žádný service worker a žádná vyskakovací lišta „Přidat na plochu“. */
(function () {
  var s = document.currentScript; if (!s || !s.src) return;
  var koren = new URL('./', s.src), H = document.documentElement, app = false, zApp = false;
  try { app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { }
  try { zApp = sessionStorage.getItem('banger-app') === '1'; if (app) sessionStorage.setItem('banger-app', '1'); } catch (e) { }
  if (app) H.classList.add('v-pwa');
  if (!app && !zApp) addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); });
  if ((app || zApp) && 'serviceWorker' in navigator) navigator.serviceWorker.register(new URL('sw.js', koren).href).catch(function () { });
})();
