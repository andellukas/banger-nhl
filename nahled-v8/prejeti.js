/* v8-0.8: přejetí prstem doleva/doprava přepíná záložky (jako v aplikaci). Svislý posun zůstává normální scroll. */
(function () {
  /* v8-1.1: aktivní záložka vždy celá vidět (lišta se posune) */
  var ak = document.querySelector('.zal [aria-current]');
  if (ak) { var l = ak.parentNode, pr = ak.offsetLeft + ak.offsetWidth - l.clientWidth; if (pr > 1) l.scrollLeft = pr + 4;
    var od = function () { l.classList.toggle('od', l.scrollLeft > 2); }; od(); l.addEventListener('scroll', od, { passive: true }); }   // v8-2.1: levé ztmavení jen po posunutí lišty   // v8-1.8: posunout jen o tolik, kolik chybí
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
/* v8-1.9: první obrazovka podstránek končí celým řádkem (kritik bod 5) – když spodní hrana usekne řádek,
   hlavní karta (.hk) se protáhne tak, aby useknutý řádek celý odjel pod hranu (celkem nejvýš o 150 px). */
(function () {
  var SEL = 'main .sek-h, main .rz, main .gar-k, main .zive .hk-v, main .zive .hk-p, main .zive .spark-w, main .zive .spark-p, main .zive .hk-r, main .blok-s:not(.zive), main .vr, main .bz-h, main .bg, main .fk, main .ot, main .d1, main .kr, main .br8, main .seg, main .vic-b, main .odk';
  function krok(k, vh) {
    var kb = k.getBoundingClientRect().bottom;
    var rr = [].slice.call(document.querySelectorAll(SEL)).filter(function (x) { return !k.contains(x) && x.getBoundingClientRect().top >= kb - 1; });
    var posl = null, rez = null, iP = -1;
    rr.forEach(function (x, i) { var b = x.getBoundingClientRect(); if (b.bottom <= vh + 0.5) { posl = x; iP = i; } else if (!rez && b.top < vh - 0.5) rez = x; });
    var dalsi = rr[iP + 1];
    if (posl && (posl.classList.contains('sek-h') || posl.classList.contains('bz-h')) &&   /* v8-7.40 (kritik 11. kolo): ani hlavička zápasu u Brankářů nesmí zůstat dole sama */
        (rez || !dalsi || dalsi.getBoundingClientRect().top >= vh)) rez = posl;   // nadpis sekce nesmí zůstat sám
    krok.rez = rez;
    return rez ? vh - rez.getBoundingClientRect().top : 0;
  }
  var posunute = [];
  function fit() { if (document.documentElement.classList.contains('v9')) return;   /* v9-0.1: přirozené mezery, nic se neroztahuje */ 
    if (window.BANGER_P2) return;   // v8-8.1: dorovnává plocha2.js
    if (document.querySelector('main [role=tabpanel]')) return;   /* v8-7.5 (Lukáš 22:47): Výsledky dorovnává jejich vlastní skript (v8-7.2+) – dvě dorovnání se rvala a po přepnutí na Góly dělala díru pod kartou */
    var k = [].filter.call(document.querySelectorAll('main .hk'), function (e) { return e.offsetParent; })[0]; if (!k) return;   // v8-3.5: viditelná karta (i záložka Góly)   // v8-3.2: úvodní stránku dorovnává její vlastní skript (karta .tip.roztazena) – dvě dorovnání se rvala a karta se rozbila (Lukáš 11:46)
    var hk = k.classList.contains('hk');
    k.style.marginBottom = ''; k.style.minHeight = ''; k.style.marginTop = ''; k.style.paddingTop = ''; k.style.paddingBottom = ''; delete k.dataset.rostl;
    posunute.forEach(function (e) { e.style.marginTop = ''; }); posunute = [];
    var hv0 = k.querySelector('.hk-v, .hk-stat b'); if (hv0) { hv0.style.fontSize = ''; hv0.style.whiteSpace = ''; }
    var mt0 = parseFloat(getComputedStyle(k).marginTop) || 0, pt0 = parseFloat(getComputedStyle(k).paddingTop) || 0, pb0 = parseFloat(getComputedStyle(k).paddingBottom) || 0;
    if (innerWidth >= 720 || scrollY > 40) return;
    var vh = innerHeight, celkem = 0, h0 = k.offsetHeight;   // v8-2.1: polovina místa do karty (rozdělí se mezi bloky), polovina pod kartu
    for (var i = 0; i < 4; i++) {
      var d = krok(k, vh); if (d <= 0.5) return;
      if (celkem + d > 60) { k.style.marginBottom = ''; k.style.minHeight = ''; k.style.marginTop = ''; k.style.paddingTop = ''; k.style.paddingBottom = ''; return; }   // v8-4.3: víc než 40 px díra, raději nic
      celkem += d;
      var rz = krok.rez, cil = null;
      if (hk && rz) { cil = rz.classList.contains('sek-h') ? rz.parentElement : (rz.matches('.gar-k, .blok-s, .karta') ? rz : null); }
      if (cil && d > 24) return;   // v8-4.9 kritik 16: bloky se už neposouvají vůbec (dělalo to díry mezi sekcemi)   // v8-4.3 kritik 10: velký posun dělal díru uprostřed stránky – raději nechat
      if (cil && cil !== k && !cil.contains(k)) { cil.style.marginTop = (parseFloat(getComputedStyle(cil).marginTop) + d + 2) + 'px'; posunute.push(cil); return; }   // v8-4.2 kritik 9: posune se jen useknutý blok, karta zůstane podle obsahu
      if (hk && !k.dataset.rostl) { var hv = k.querySelector('.hk-stat b, .hk-v');   // v8-5.2 kritik 19: místo mezery pod kartou nejdřív větší hlavní číslo (dorovná se přesně)
        if (hv) { k.dataset.rostl = '1'; var f0 = parseFloat(getComputedStyle(hv).fontSize), fz = f0; hv.style.whiteSpace = 'nowrap';
          for (var t = 0; t < 8; t++) { var d2 = krok(k, vh); if (d2 <= 0.5) break; fz += d2 / 1.25; if (fz > f0 + 24) break; hv.style.fontSize = fz + 'px'; if (hv.scrollWidth > hv.clientWidth + 1) { fz = 0; break; } }
          if (fz && fz <= f0 + 24 && krok(k, vh) <= 0.5) return;
          hv.style.fontSize = ''; hv.style.whiteSpace = ''; d = krok(k, vh); if (d <= 0.5) return; } }
      if (hk) { k.style.paddingTop = (pt0 + celkem / 2) + 'px'; k.style.paddingBottom = (pb0 + celkem / 2) + 'px'; }   /* v8-7.18 (kritik 2. kolo): místo díry pod kartou obsah karty svisle na střed (jako Výsledky v8-7.4) */
      else { k.style.marginTop = (mt0 + celkem / 2) + 'px'; k.style.marginBottom = (celkem / 2) + 'px'; }   // karta Tip dne: půlka nad, půlka pod
    }
  }
  addEventListener('load', fit); addEventListener('resize', fit); addEventListener('banger:panel', fit); if (document.fonts) document.fonts.ready.then(fit);
})();
/* v8-3.4 (pořadník 4a-5): čísla ze zpětného testu – po načtení se přepíšou podle nahled/data/test.json (obnovuje se při každém nasazení) */
(function () {
  var s = document.currentScript && document.currentScript.src; if (!s || !document.querySelector('[data-t]')) return;
  var url = s.replace(/nahled-v8\/prejeti\.js.*$/, 'nahled/data/test.json');
  function tis(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function kc(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + tis(Math.abs(n)) + ' Kč'; }
  function zze(n) { var t = String(n); return [12, 13, 14, 17].indexOf(n) > -1 || '2347'.indexOf(t[0]) > -1 || (n >= 100 && n < 200) ? 'ze' : 'z'; }
  function fraze(v, t, pres) { return (pres && v % 10 ? 'přes ' + tis(Math.floor(v / 10) * 10) : tis(v)) + ' ' + zze(t) + ' ' + tis(t) + ' tipů vyšlo'; }
  fetch(url, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d || !d.vitez || !(d.zapasu > 1000)) return;
    var v = d.vitez, g = d.goly || null;
    var m = { zapasu: tis(d.zapasu), v_zisk: kc(v.zisk), v_fraze: fraze(v.vyslo, v.tipu, true), v_proc: Math.round(v.vyslo / v.tipu * 100) + ' %', strel: tis(Math.floor(d.strel / 1000) * 1000), v_vyslo: tis(v.vyslo), v_tipu: tis(v.tipu), v_zapasu: tis(v.zapasu || d.zapasu) };   // backtest-od-2021: zápasy období vítěze
    if (g) { m.g_zapasu = tis(g.zapasu); m.g_zisk = kc(g.zisk); m.g_fraze = fraze(g.vyslo, g.tipu); }
    [].forEach.call(document.querySelectorAll('[data-t]'), function (e) { var t = m[e.getAttribute('data-t')]; if (t && e.textContent !== t) e.textContent = t; });
  }).catch(function () {});
})();
/* v8-7.13 (pořadník 4a-25): klik na erb a zkratku týmu v řádku zápasu → Tabulka se zvýrazněným týmem (zbytek řádku dál vede na zápas) */
document.addEventListener('click', function (e) {
  var z = e.target.closest && e.target.closest('.rz .tz[data-tym]'); if (!z) return;
  e.preventDefault(); e.stopPropagation(); location.href = 'tabulka.html?tym=' + encodeURIComponent(z.getAttribute('data-tym'));
}, true);
