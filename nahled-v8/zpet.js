/* zpet-v3.0 (Lukáš 31. 12. 19:37, snímky stránky zápasu): na stránkách s horním zeleným odkazem zpět (‹ Zápasy, ‹ Tipy…) je dole místo kulatého Zpět
   VPRAVO kulaté tlačítko se šipkou NAHORU (plynule na začátek) a VLEVO na stejném skle zelený odkaz „‹ Zápasy“ – stejný text, cíl i chytrý návrat jako horní odkaz.
   Obojí se ukazuje spolu a stejně chytře jako v2.x (až horní odkaz odjede; rychlý posun nahoru, konec stránky, delší čtení; po 3 s pryč; nikdy přes zelené tlačítko či pole, nikdy na první obrazovce).
   Na podstránkách bez horního odkazu zůstává kulaté Zpět vlevo (v2.1).
   zpet-v2.1: rychlý posun nahoru = hlavní signál „chci zpátky“ – ukáže se vždy (i nad textem, sklo s rozmazáním, za 3 s pryč); jen nad volným místem zůstává nabídka po 20 s; zelená tlačítka a pole dál uhýbá.
   zpet-v2.0 (Lukáš 31. 12. 13:02: „tlačítko musí být inteligentní – nebude vidět, zobrazí se jen když systém vyhodnotí, že je potřeba“): výchozí stav skryté, ukáže se jen na konci stránky, po rychlém posunu nahoru nebo jednou po 20 s čtení; sklo z v1.5.
   zpet-v1.5 (kritik kolo 4): sklo průhlednější (.8, blur 24 px), chování beze změny.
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

  var b = document.createElement('button'), odk = null, PRVKY;
  b.type = 'button'; b.className = 'zpet-f uhne'; b.tabIndex = -1;
  if (horni) {   /* v3.0: šipka nahoru vpravo + zelený odkaz zpět vlevo */
    b.className = 'zpet-f zpet-nahoru uhne'; b.setAttribute('aria-label', 'Nahoru na začátek'); b.title = 'Nahoru';
    b.innerHTML = '<svg viewBox="0 0 18 18" aria-hidden="true" focusable="false"><path d="M3.5 11.5 9 6l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    b.addEventListener('click', function () { var r = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches; try { scrollTo({ top: 0, behavior: r ? 'auto' : 'smooth' }); } catch (e) { scrollTo(0, 0); } });
    odk = document.createElement('a');
    odk.className = 'zpet-o uhne'; odk.tabIndex = -1; odk.href = horni.getAttribute('href');
    var txt = (horni.textContent || '').replace(/\s+/g, ' ').trim() || 'Zpět';
    odk.innerHTML = '<svg viewBox="0 0 18 18" aria-hidden="true" focusable="false"><path d="M11.5 3.5 6 9l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span></span>';
    odk.lastChild.textContent = txt; odk.setAttribute('aria-label', 'Zpět: ' + txt);
    odk.addEventListener('click', function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); horni.click(); });   // stejný cíl i chytrý návrat jako horní odkaz
  } else {
    b.setAttribute('aria-label', 'Zpět'); b.title = 'Zpět';
    b.innerHTML = '<svg viewBox="0 0 18 18" aria-hidden="true" focusable="false"><path d="M11.5 3.5 6 9l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    b.addEventListener('click', zpet);
  }
  PRVKY = odk ? [b, odk] : [b];

  var horniVidet = false, posl = scrollY, ceka = false, start = Date.now(), nabidnuto = false;
  if (horni && 'IntersectionObserver' in W) {
    horniVidet = true;
    new IntersectionObserver(function (z) { horniVidet = z[0].isIntersecting; stav(); }).observe(horni.closest('nav') || horni);
  }
  function prekryva() {
    var c = document.querySelectorAll('main .btn-z, main .btn-s, main button:not(.zpet-f), main input, main select, main textarea, .uc-sheet');
    for (var p = 0; p < PRVKY.length; p++) {
      var r = PRVKY[p].getBoundingClientRect(); if (!r.width) continue;
      for (var i = 0; i < c.length; i++) {
        var q = c[i].getBoundingClientRect(); if (!q.width || !q.height) continue;
        if (q.left < r.right + 8 && q.right > r.left - 8 && q.top < r.bottom + 8 && q.bottom > r.top - 8) return true;
      }
    }
    return false;
  }
  /* zpet-v1.3: leží pod tlačítkem něco, co by zakrylo? (text, ikona, obrázek, odkaz nebo jiný klikací prvek, malé ::before/::after) */
  var KLIK = 'a,button,input,select,textarea,summary,label,[role=button],[role=tab],[role=link],[onclick],[tabindex]:not([tabindex="-1"])';
  function pres(q, r) { return q.width > 0 && q.height > 0 && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; }
  function pruhledna(c) { return !c || c === 'transparent' || /rgba\([^)]*,\s*0(\.0+)?\)$/.test(c); }
  function hrana(e, q, r) {   // vede přes plochu tlačítka okraj (rámeček nebo hrana pozadí) většího prvku?
    var cs = getComputedStyle(e), bg = !pruhledna(cs.backgroundColor) || cs.backgroundImage !== 'none';
    var st = [['Top', q.top, 1], ['Bottom', q.bottom, 1], ['Left', q.left, 0], ['Right', q.right, 0]];
    for (var i = 0; i < 4; i++) {
      var ram = parseFloat(cs['border' + st[i][0] + 'Width']) > 0 && !pruhledna(cs['border' + st[i][0] + 'Color']) && cs['border' + st[i][0] + 'Style'] !== 'none';
      if (!ram && !bg) continue;
      if (!st[i][2] && q.height > 120) continue;   // svislý okraj vysoké karty pod sklem nevadí (jako v iOS), vadí vodorovná čára a text
      var v = st[i][1];
      if (st[i][2] ? (v > r.top && v < r.bottom && q.left < r.right && q.right > r.left) : (v > r.left && v < r.right && q.top < r.bottom && q.bottom > r.top)) return true;
    }
    return false;
  }
  function podNim() { for (var p = 0; p < PRVKY.length; p++) if (podPrvkem(PRVKY[p])) return true; return false; }
  function podPrvkem(b) {
    var r0 = b.getBoundingClientRect(); if (!r0.width) return false;
    var r = { left: r0.left - 4, right: r0.right + 4, top: r0.top - 4, bottom: r0.bottom + 4 }, vid = [], i, j, k;
    for (i = 0; i < 7; i++) for (j = 0; j < 7; j++) {
      var x = Math.min(innerWidth - 1, Math.max(0, r.left + i * (r.right - r.left) / 6)), y = Math.min(innerHeight - 1, Math.max(0, r.top + j * (r.bottom - r.top) / 6));
      var el = document.elementsFromPoint(x, y);
      for (k = 0; k < el.length; k++) if (vid.indexOf(el[k]) < 0) vid.push(el[k]);
    }
    for (i = 0; i < vid.length; i++) {
      var e = vid[i]; if (e === b || b.contains(e) || e === H || e === document.body || (odk && (odk.contains(e) || e === odk)) || e.closest('.zpet-f')) continue;
      var q = e.getBoundingClientRect(), kl = e.closest(KLIK);
      if (kl && kl !== b && pres(kl.getBoundingClientRect(), r)) return true;
      if (/^(IMG|SVG|svg|CANVAS|VIDEO|PICTURE|IFRAME|PATH|path|CIRCLE|circle)$/.test(e.tagName) && pres(q, r)) return true;
      for (k = 0; k < e.childNodes.length; k++) {
        var n = e.childNodes[k]; if (n.nodeType !== 3 || !n.nodeValue.trim()) continue;
        var g = document.createRange(); g.selectNodeContents(n); var rr = g.getClientRects();
        for (j = 0; j < rr.length; j++) if (pres(rr[j], r)) return true;
      }
      if (hrana(e, q, r)) return true;   // v2.0: přes tlačítko nevede okraj karty ani čára
      var maly = q.width <= 160 && q.height <= 160;
      if (maly) {
        var cs = getComputedStyle(e);
        if (q.width <= 64 && q.height <= 64 && pres(q, r) && (!pruhledna(cs.backgroundColor) || cs.backgroundImage !== 'none' || parseFloat(cs.borderTopWidth) > 0)) return true;   // tečka, štítek, ikona
        for (k = 0; k < 2; k++) { var ps = getComputedStyle(e, k ? '::after' : '::before'); if (ps.content && ps.content !== 'none' && ps.content !== 'normal' && pres(q, r)) return true; }
      }
    }
    return false;
  }
  /* zpet-v2.0: výchozí stav SKRYTÉ. Ukáže se jen na signál „chci zpátky“:
     1) konec stránky (dočetl) – vidět, dokud je u konce (rezerva 72 px, nic pod ním);
     2) rychlý posun nahoru ≥ 120 px během 0,6 s;
     3) horní ‹ Zápasy už není vidět, na stránce je déle než 20 s a právě se zastavil – nabídne se jednou;
     u 2) a 3) jen když pod ním není text, ikona ani odkaz; po 3 s bez interakce se plynule schová.
     Nikdy: první obrazovka, vidět horní ‹ Zápasy, posun dolů, nad zeleným tlačítkem/polem (a hlavní záložky, počítač, aplikace – výše). */
  var ukaz = false, ukazT = 0, klidT = 0, stopa = [];
  function konec() { return innerHeight + scrollY >= document.documentElement.scrollHeight - 4; }
  function prvni() { return scrollY < innerHeight * 0.5; }
  function zakazano() { return innerWidth >= 720 || horniVidet || prvni() || prekryva(); }
  function nastav(v) {
    for (var p = 0; p < PRVKY.length; p++) {
      var x = PRVKY[p]; x.classList.toggle('uhne', !v); x.classList.remove('pryc'); x.classList.remove('klid');
      x.tabIndex = v ? 0 : -1; x.setAttribute('aria-hidden', v ? 'false' : 'true');
    }
    if (v && odk) { var t = (horni.textContent || '').replace(/\s+/g, ' ').trim(); if (t && odk.lastChild.textContent !== t) { odk.lastChild.textContent = t; odk.setAttribute('aria-label', 'Zpět: ' + t); } odk.href = horni.href; }
  }
  function stav() {
    var v;
    if (zakazano()) { ukaz = false; v = false; }
    else if (konec()) v = true;
    else v = ukaz;
    nastav(v);
  }
  function nabidni(vzdy) {   // ukázat na 3 s; nabídka po 20 s jen nad volným místem, rychlý posun nahoru vždy (sklo rozmaže, za 3 s pryč)
    if (zakazano() || konec()) { stav(); return; }
    if (!vzdy) { nastav(true); if (podNim()) { ukaz = false; stav(); return; } }
    ukaz = true; stav(); casovac();
  }
  function casovac() { clearTimeout(ukazT); ukazT = setTimeout(function () { ukaz = false; stav(); }, 3000); }
  var chce = false, zastT = 0;
  addEventListener('scroll', function () {
    var y = scrollY, t = Date.now(), d = y - posl; posl = y;
    stopa.push([t, y]); while (stopa.length && t - stopa[0][0] > 600) stopa.shift();
    if (d > 2 && !konec()) { ukaz = false; chce = false; }    // posun dolů: pryč
    else if (d < 0) {                                          // rychlý posun nahoru ≥ 120 px / 0,6 s
      var max = 0; for (var i = 0; i < stopa.length; i++) if (stopa[i][1] > max) max = stopa[i][1];
      if (max - y >= 120) chce = true;
      if (ukaz) casovac();
    }
    clearTimeout(zastT);
    zastT = setTimeout(function () {                           // posun doběhl (150 ms): rozhodnout na místě
      if (chce) { chce = false; stopa = []; nabidni(true); }
    }, 150);
    clearTimeout(klidT);
    klidT = setTimeout(function () {                           // zastavil se (1 s)
      if (!nabidnuto && !ukaz && Date.now() - start > 20000 && !horniVidet && !prvni() && !konec()) { nabidnuto = true; nabidni(false); }
    }, 1000);
    if (!ceka) { ceka = true; requestAnimationFrame(function () { ceka = false; stav(); }); }
  }, { passive: true });
  b._pod = podNim;   // pro e2e: leží pod tlačítkem něco?
  addEventListener('resize', stav);
  PRVKY.forEach(function (x) { x.addEventListener('pointerdown', function () { clearTimeout(ukazT); }); });
  addEventListener('pageshow', function () { ukaz = false; posl = scrollY; stopa = []; stav(); });
  function vloz() { if (odk) document.body.appendChild(odk); document.body.appendChild(b); H.classList.add('zpet-on'); stav(); }
  if (document.body) vloz(); else document.addEventListener('DOMContentLoaded', vloz);
})();
