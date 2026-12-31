/* zpet-v1.0 (Lukáš 31. 12. 2026 10:01): na mobilu nepatrné plovoucí tlačítko Zpět – vrací vždy o jeden krok tam, odkud jsem přišel.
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
  b.innerHTML = '<span class="zpet-f-s" aria-hidden="true"></span>';
  b.addEventListener('click', zpet);
  function vloz() { document.body.appendChild(b); H.classList.add('zpet-on'); stav(); }

  var horniVidet = false, schovat = false, posl = scrollY, ceka = false;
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
  function stav() {
    var konec = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    var skryt = innerWidth >= 720 || horniVidet || (schovat && !konec);
    b.classList.toggle('pryc', skryt);
    if (!skryt) b.classList.toggle('pryc', prekryva());
    b.tabIndex = b.classList.contains('pryc') ? -1 : 0;
  }
  addEventListener('scroll', function () {
    var y = scrollY, d = y - posl;
    if (Math.abs(d) > 6) { schovat = d > 0 && y > 80; posl = y; }
    if (!ceka) { ceka = true; requestAnimationFrame(function () { ceka = false; stav(); }); }
  }, { passive: true });
  addEventListener('resize', stav);
  addEventListener('pageshow', function () { schovat = false; posl = scrollY; stav(); });
  if (document.body) vloz(); else document.addEventListener('DOMContentLoaded', vloz);
})();
