/* zpet-v1.5 (kritik kolo 4): sklo průhlednější (.8, blur 24 px), chování beze změny.
   zpet-v1.4 (kritik kolo 3): hustší sklo v CSS, rezerva dole na všech podstránkách.
   zpet-v1.3 (kritik 7/10: v klidu ležel přes text, např. „Chance“ v Kde vsadit, „Jak s tím pracovat?“ v Častých otázkách): kruh přesně 44 px, 12 px od levého okraje; při posunu dolů schované, při posunu nahoru vidět; po zastavení (1 s) zůstane vidět jen tam, kde pod ním není text, ikona ani odkaz (mřížka elementsFromPoint + textové uzly + ::before/::after), jinak se plynule schová a vrátí při dalším posunu nahoru; na konci stránky (rezerva 72 px) vidět vždy.
   zpet-v1.2 (kritik kolo 2: nad textem se nikdy neschovává; ukáže se po posunu nahoru od 8 px, schová po posunu dolů o víc než 48 px; v klidu 2 s ztlumení na 60 %). zpet-v1.1 (kritik 6/10: v klidu se ztlumí na .4, nad textem nebo ikonou se v klidu schová, left 8 px, šipka SVG 18 px). zpet-v1.0 (Lukáš 31. 12. 2026 10:01): na mobilu nepatrné plovoucí tlačítko Zpět – vrací vždy o jeden krok tam, odkud jsem přišel.
   - Jen šířka < 720 px, jen podstránky (zápas, Střelci dne, Statistiky, Češi, ceník, účet…); na hlavních záložkách menu ne – tam je menu.
   - Předchozí stránka je náš web → history.back() (prohlížeč vrátí stejnou záložku, např. Výsledky #goly, i pozici posunu;
     pozici si navíc pamatujeme v sessionStorage, kdyby ji prohlížeč neobnovil). Jinak (Google, odkaz) → logický rodič, nikdy pryč z webu.
   - Horní „‹ Zápasy / ‹ Tipy“ zůstává; chová se stejně chytře, a dokud je vidět, plovoucí tlačítko se neukazuje (žádná dvojice).
   - Při posunu dolů se schová, při posunu nahoru a na konci stránky ukáže; uhne, když by překrylo zelené tlačítko nebo pole formuláře.
   - V aplikaci (stránka ve vrstvě) se neukazuje – vrstva má vlastní Zpět. */
(function () {
  var H = document.documentElement, W = window;
  if (W.top !== W) return;   // vrstva v aplikaci
  var skript = document.currentScript, KOREN;
  try { KOREN = new URL('.', skript ? skript.src : location.href); } catch (e) { return; }
  var KLIC = 'banger-zpet-pos';

  function cesta(u) { try { u = new URL(u, location.href); } catch (e) { return ''; } return u.pathname.replace(/index\.html$/, ''); }
  function soubor() { var p = location.pathname, k = KOREN.pathname; return p.indexOf(k) === 0 ? p.slice(k.length) : p.replace(/^.*\//, ''); }
  var S = soubor();
  var HLAVNI = { '': 1, 'index.html': 1, 'telegram.html': 1, 'vysledky.html': 1, 'jak-to-funguje.html': 1, 'bankroll.html': 1 };
  function rodic() {
    if (/^zapas\//.test(S)) return KOREN.href;
    if (S === 'metodika.html') return new URL('jak-to-funguje.html', KOREN).href;
    return KOREN.href;
  }

  /* pozice posunu každé stránky (pro návrat) */
  function uloz() { try { var m = JSON.parse(sessionStorage.getItem(KLIC) || '{}'); m[location.pathname + location.hash] = scrollY; sessionStorage.setItem(KLIC, JSON.stringify(m)); } catch (e) {} }
  var pojistka = 0;
  addEventListener('pagehide', function () { clearTimeout(pojistka); uloz(); });
  try {
    var nav = performance.getEntriesByType('navigation')[0];
    if (nav && nav.type === 'back_forward') {
      var m0 = JSON.parse(sessionStorage.getItem(KLIC) || '{}'), y0 = m0[location.pathname + location.hash];
      if (y0 > 0) addEventListener('load', function () { setTimeout(function () { if (Math.abs(scrollY - y0) > 40) scrollTo(0, y0); }, 60); });
    }
  } catch (e) {}

  function nasPredchozi() {
    var r = document.referrer; if (!r || history.length < 2) return false;
    try { r = new URL(r); } catch (e) { return false; }
    return r.origin === location.origin && cesta(r.href) !== cesta(location.href);
  }
  function zpet(e) {
    if (e) e.preventDefault();
    if (nasPredchozi()) {
      var tady = location.href; history.back();
      pojistka = setTimeout(function () { if (location.href === tady && document.visibilityState === 'visible') location.href = rodic(); }, 600);   // pojistka: když historie nikam nevede
    } else location.href = rodic();
  }

  /* horní „‹ Zápasy / ‹ Tipy“ – stejné chování (vrátí i na stejné místo) */
  var horni = document.querySelector('[data-zpet]');
  if (horni) horni.addEventListener('click', function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; if (nasPredchozi()) zpet(e); });

  if (HLAVNI[S]) return;

  var b = document.createElement('button');
  b.type = 'button'; b.className = 'zpet-f'; b.setAttribute('aria-label', 'Zpět'); b.title = 'Zpět';
  b.innerHTML = '<svg viewBox="0 0 18 18" aria-hidden="true" focusable="false"><path d="M11.5 3.5 6 9l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  b.addEventListener('click', zpet);
  function vloz() { document.body.appendChild(b); H.classList.add('zpet-on'); pohyb(); stav(); }

  var horniVidet = false, schovat = false, posl = scrollY, ceka = false, smerNahoru = false, kotva = scrollY;
  if (horni && 'IntersectionObserver' in W) {
    horniVidet = true;
    new IntersectionObserver(function (z) { horniVidet = z[0].isIntersecting; stav(); }).observe(horni.closest('nav') || horni);
  }
  function prekryva() {
    var r = b.getBoundingClientRect(); if (!r.width) return false;
    var c = document.querySelectorAll('main .btn-z, main .btn-s, main button:not(.zpet-f), main input, main select, main textarea, .uc-sheet');
    for (var i = 0; i < c.length; i++) {
      var q = c[i].getBoundingClientRect(); if (!q.width || !q.height) continue;
      if (q.left < r.right + 8 && q.right > r.left - 8 && q.top < r.bottom + 8 && q.bottom > r.top - 8) return true;
    }
    return false;
  }
  /* zpet-v1.3: leží pod tlačítkem něco, co by zakrylo? (text, ikona, obrázek, odkaz nebo jiný klikací prvek, malé ::before/::after) */
  var KLIK = 'a,button,input,select,textarea,summary,label,[role=button],[role=tab],[role=link],[onclick],[tabindex]:not([tabindex="-1"])';
  function pres(q, r) { return q.width > 0 && q.height > 0 && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; }
  function pruhledna(c) { return !c || c === 'transparent' || /rgba\([^)]*,\s*0(\.0+)?\)$/.test(c); }
  function podNim() {
    var r0 = b.getBoundingClientRect(); if (!r0.width) return false;
    var r = { left: r0.left - 4, right: r0.right + 4, top: r0.top - 4, bottom: r0.bottom + 4 }, vid = [], i, j, k;
    for (i = 0; i < 7; i++) for (j = 0; j < 7; j++) {
      var x = Math.min(innerWidth - 1, Math.max(0, r.left + i * (r.right - r.left) / 6)), y = Math.min(innerHeight - 1, Math.max(0, r.top + j * (r.bottom - r.top) / 6));
      var el = document.elementsFromPoint(x, y);
      for (k = 0; k < el.length; k++) if (vid.indexOf(el[k]) < 0) vid.push(el[k]);
    }
    for (i = 0; i < vid.length; i++) {
      var e = vid[i]; if (e === b || b.contains(e) || e === H || e === document.body) continue;
      var q = e.getBoundingClientRect(), kl = e.closest(KLIK);
      if (kl && kl !== b && pres(kl.getBoundingClientRect(), r)) return true;
      if (/^(IMG|SVG|svg|CANVAS|VIDEO|PICTURE|IFRAME|PATH|path|CIRCLE|circle)$/.test(e.tagName) && pres(q, r)) return true;
      for (k = 0; k < e.childNodes.length; k++) {
        var n = e.childNodes[k]; if (n.nodeType !== 3 || !n.nodeValue.trim()) continue;
        var g = document.createRange(); g.selectNodeContents(n); var rr = g.getClientRects();
        for (j = 0; j < rr.length; j++) if (pres(rr[j], r)) return true;
      }
      var maly = q.width <= 160 && q.height <= 160;
      if (maly) {
        var cs = getComputedStyle(e);
        if (q.width <= 64 && q.height <= 64 && pres(q, r) && (!pruhledna(cs.backgroundColor) || cs.backgroundImage !== 'none' || parseFloat(cs.borderTopWidth) > 0)) return true;   // tečka, štítek, ikona
        for (k = 0; k < 2; k++) { var ps = getComputedStyle(e, k ? '::after' : '::before'); if (ps.content && ps.content !== 'none' && ps.content !== 'normal' && pres(q, r)) return true; }
      }
    }
    return false;
  }
  var klidT = 0, vKlidu = false, uhnout = false;
  function pohyb() { vKlidu = false; uhnout = false; clearTimeout(klidT); klidT = setTimeout(function () { vKlidu = true; stav(true); }, 1000); }
  function stav(test) {
    var konec = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    var skryt = innerWidth >= 720 || horniVidet || (schovat && !konec);
    if (!skryt && prekryva()) skryt = true;
    if (!skryt && vKlidu && !konec && (test ? (uhnout = podNim()) : uhnout)) skryt = true;   // v klidu nad textem: plynule pryč
    else if (konec) uhnout = false;
    b.classList.toggle('pryc', skryt && !uhnout);
    b.classList.toggle('uhne', skryt && uhnout);
    b.classList.toggle('klid', vKlidu && !skryt);
    b.tabIndex = skryt ? -1 : 0;
  }
  addEventListener('scroll', function () {
    var y = scrollY, d = y - posl;
    if (d < 0) { if (!smerNahoru) { smerNahoru = true; kotva = posl; } if (kotva - y >= 8) schovat = false; }   // nahoru: ukázat už od 8 px
    else if (d > 0) { if (smerNahoru) { smerNahoru = false; kotva = posl; } if ((y - kotva > 48 && y > 80) || b.classList.contains('uhne') || b.classList.contains('pryc')) schovat = true; }   // dolů: schovat po 48 px, a co je schované (i uhnuté nad textem), zůstane schované   // dolů: schovat až po víc než 48 px
    posl = y;
    pohyb();
    if (!ceka) { ceka = true; requestAnimationFrame(function () { ceka = false; stav(); }); }
  }, { passive: true });
  addEventListener('resize', stav);
  addEventListener('touchstart', function () { if (vKlidu && !uhnout) { pohyb(); stav(); } }, { passive: true });   // uhnuté nad textem se dotykem nevrací (až posunem nahoru)
  b.addEventListener('pointerdown', function () { vKlidu = false; b.classList.remove('klid'); });
  addEventListener('pageshow', function () { schovat = false; posl = kotva = scrollY; pohyb(); stav(); });
  if (document.body) vloz(); else document.addEventListener('DOMContentLoaded', vloz);
})();
