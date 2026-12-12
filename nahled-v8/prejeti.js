/* v8-0.8: přejetí prstem doleva/doprava přepíná záložky (jako v aplikaci). Svislý posun zůstává normální scroll. */
(function () {
  /* v8-1.1: aktivní záložka vždy celá vidět (lišta se posune) */
  var ak = document.querySelector('.zal [aria-current]');
  if (ak) { var l = ak.parentNode, pr = ak.offsetLeft + ak.offsetWidth - l.clientWidth; if (pr > 1) l.scrollLeft = pr + 4; }   // v8-1.8: posunout jen o tolik, kolik chybí
  if (!('ontouchstart' in window) && !(navigator.maxTouchPoints > 0)) return;
  var odkazy = [].slice.call(document.querySelectorAll('.zal a'));
  var ted = odkazy.findIndex(function (a) { return a.getAttribute('aria-current') === 'page'; });
  var main = document.querySelector('main');
  if (ted < 0 || !main) return;
  var klid = matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    var smer = sessionStorage.getItem('banger-prejeti'); sessionStorage.removeItem('banger-prejeti');
    if (smer && !klid) {
      main.style.transform = 'translateX(' + (smer === 'vpred' ? 40 : -40) + 'px)'; main.style.opacity = '0';
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        main.style.transition = 'transform .22s ease-out, opacity .22s ease-out'; main.style.transform = ''; main.style.opacity = '';
      }); });
    }
  } catch (e) {}
  var x0 = 0, y0 = 0, dx = 0, sled = false, roz = false;
  function vScrollu(el) {
    for (; el && el !== document.body; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(el).overflowX)) return true;
      if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return true;
    }
    return false;
  }
  function jdi(cil) {
    try { sessionStorage.setItem('banger-prejeti', cil > ted ? 'vpred' : 'zpet'); } catch (e) {}
    if (!klid) { main.style.transition = 'transform .15s ease-in, opacity .15s ease-in'; main.style.transform = 'translateX(' + (cil > ted ? -60 : 60) + 'px)'; main.style.opacity = '0'; }
    setTimeout(function () { location.href = odkazy[cil].href; }, klid ? 0 : 140);
  }
  document.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1 || vScrollu(e.target)) { sled = false; return; }
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; sled = true; roz = false; main.style.transition = '';
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!sled) return;
    var mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
    if (!roz) { if (Math.abs(mx) < 10 && Math.abs(my) < 10) return; roz = true; if (Math.abs(mx) < Math.abs(my) * 1.5) { sled = false; return; } }
    dx = mx;
    var konec = (dx > 0 && ted === 0) || (dx < 0 && ted === odkazy.length - 1);
    if (!klid) main.style.transform = 'translateX(' + (konec ? dx * 0.15 : dx * 0.5) + 'px)';
  }, { passive: true });
  function konecTahu() {
    if (!sled || !roz) return; sled = false;
    var cil = dx < -70 ? ted + 1 : dx > 70 ? ted - 1 : -1;
    if (cil >= 0 && cil < odkazy.length) jdi(cil);
    else { main.style.transition = 'transform .2s ease-out'; main.style.transform = ''; }
  }
  document.addEventListener('touchend', konecTahu);
  document.addEventListener('touchcancel', konecTahu);   // v8-1.1: Chrome na Androidu někdy pošle místo konce zrušení
  addEventListener('pageshow', function (e) { if (e.persisted) { main.style.transition = ''; main.style.transform = ''; main.style.opacity = ''; } });
})();
