/* zavri-v1.0 (Lukáš 1. 1. 2027 2:10): cokoli, co uživatel rozklikne, se samo zavře, když ho odscrolluje celé mimo obraz.
   Jeden skript pro web (obal() v postav.py) i appku (web/app/zavri.js = kopie tohoto souboru).
   Pokrývá tři druhy rozbalování:
   A) <details> otevřené klepnutím na <summary> (Jak to funguje + Sbalit, FAQ, Rozbor zápasu, Co to znamená, mapa střel,
      „A k tomu N dalších nástrojů“, Zpětný výpočet, Naše tipy na góly, Jak velké byly výkyvy, srovnání, metodika, brankáři…),
   B) tlačítka s aria-expanded (Debata „Proč takhle“ a Víc/Méně, Střelci dne – řádek hráče): zavírá se klepnutím na totéž
      tlačítko, takže zůstane jejich logika (otevřená jen jedna, aria-expanded, ikony),
   C) jednorázová tlačítka „Zobrazit starší dny / dalších N“ (.vic-b, .v10-starsi, .v10-dalsi): odkryté řádky se znovu
      schovají a tlačítko se vrátí na své místo; vlastní prvky se přihlásí přes window.BangerZavri.pridej().
   Nezavírá: co je otevřené už při načtení (mapa střel u předplatitele, otevřená kapitola metodiky) nebo co otevřelo
   hledání v textu (Ctrl+F) – jen to, co otevřel uživatel klepnutím; nic během tisku, po klepnutí na odkaz/kotvu
   a při posunu, který neudělal uživatel (skript, kotva, tlačítko Nahoru); nic, v čem má uživatel kurzor (pole formuláře).
   Zavře se jen prvek celý mimo obraz (rezerva 16 px). Když se zavírá prvek NAD obrazem, posune se stránka o rozdíl výšky
   ve stejném snímku (vlastní kotva uprostřed obrazovky, prohlížečové scroll-anchoring na ten okamžik vypnuté),
   takže obsah v obraze neposkočí. V klidu skript na stránce nic nemění (žádný posun rozložení). */
(function () {
  'use strict';
  var W = window, D = document;
  if (W.BangerZavri) return;
  var REZ = 16;                 // px za okrajem obrazu, než se prvek zavře
  var polozky = [];             // { prvky: fn → [el], otevreno: fn → bool, zavri: fn }
  var uzivatelDo = 0, pauzaDo = 0, tisk = false, vlastni = false, naplanovano = false;
  var sumKlik = null, sumCas = 0;
  function ted() { return Date.now(); }

  function pridej(p) {
    if (!p || typeof p.zavri !== 'function') return;
    var pr = p.prvky; p.prvky = typeof pr === 'function' ? pr : function () { return pr; };
    if (!p.otevreno) p.otevreno = function () { return true; };
    polozky = polozky.filter(function (x) { return !(p.klic && x.klic === p.klic); });
    polozky.push(p);
  }

  // ---- uživatelský posun: dotyk (i setrvačnost po puštění), kolečko, klávesy ----
  function uzivatel(ms) { uzivatelDo = Math.max(uzivatelDo, ted() + ms); }
  D.addEventListener('touchstart', function () { uzivatel(4000); }, { passive: true, capture: true });
  D.addEventListener('touchmove', function () { uzivatel(4000); }, { passive: true, capture: true });
  D.addEventListener('touchend', function () { uzivatel(3000); }, { passive: true, capture: true });
  D.addEventListener('wheel', function () { uzivatel(800); }, { passive: true, capture: true });
  D.addEventListener('keydown', function (e) {
    if (/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End| |Spacebar)$/.test(e.key) && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) uzivatel(1200);
  }, true);
  D.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && (e.target === D.documentElement || e.clientX >= D.documentElement.clientWidth)) uzivatel(1500); }, true);   // táhlo posuvníku

  // ---- pauzy: odkaz/kotva, tisk ----
  D.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (a) pauzaDo = ted() + 1500;   // klepnutí na odkaz (i kotvu do prvku): posun, který následuje, nic nezavře
  }, true);
  addEventListener('hashchange', function () { pauzaDo = ted() + 1500; });
  addEventListener('beforeprint', function () { tisk = true; });
  addEventListener('afterprint', function () { tisk = false; });

  // ---- A) <details> otevřené klepnutím na summary ----
  D.addEventListener('click', function (e) {
    var s = e.target && e.target.closest && e.target.closest('summary');
    if (s && s.parentElement && s.parentElement.tagName === 'DETAILS') { sumKlik = s.parentElement; sumCas = ted(); }
  }, true);
  D.addEventListener('toggle', function (e) {
    var d = e.target;
    if (!d || d.tagName !== 'DETAILS' || !d.open) return;
    if (d !== sumKlik || ted() - sumCas > 1500) return;   // otevřelo hledání v textu, skript nebo výchozí stav → nechat
    sumKlik = null;
    pridej({ klic: d, prvky: [d], otevreno: function () { return d.open && d.isConnected; }, zavri: function () { d.open = false; } });
  }, true);

  // ---- B) tlačítka s aria-expanded ----
  D.addEventListener('click', function (e) {
    if (vlastni) return;
    var b = e.target && e.target.closest && e.target.closest('button[aria-expanded],[role=button][aria-expanded]');
    if (!b || b.tagName === 'SUMMARY') return;
    setTimeout(function () {
      if (b.getAttribute('aria-expanded') !== 'true') return;
      function panel() { var id = b.getAttribute('aria-controls'); return (id && D.getElementById(id)) || b.nextElementSibling; }
      pridej({ klic: b, prvky: function () { var p = panel(); return p ? [b, p] : [b]; },
        otevreno: function () { return b.isConnected && b.getAttribute('aria-expanded') === 'true'; },
        zavri: function () { vlastni = true; try { b.click(); } finally { vlastni = false; } } });
    }, 0);
  }, false);

  // ---- C) jednorázová tlačítka „Zobrazit starší / dalších“ ----
  var JEDNOU = '.vic-b,.v10-starsi,.v10-dalsi';
  function skryty(x) { return x.hidden || x.style.display === 'none'; }
  D.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest(JEDNOU);
    if (!b || vlastni) return;
    var rodic = b.parentNode, za = b.nextSibling;
    if (b._zvSkryte) {   // už jednou zavřené naším skriptem: odkryjeme sami (jejich posluchač počítal s jediným klepnutím)
      e.stopImmediatePropagation(); e.preventDefault();
      var sk = b._zvSkryte; b._zvSkryte = null;
      sk.forEach(function (x) { x.hidden = false; if (x.style.display === 'none') x.style.display = ''; });
      b.remove(); hlidej(b, sk, rodic, za); return;
    }
    var pred = [].filter.call(rodic.children, function (x) { return x !== b && skryty(x); });
    var cil = b.dataset && b.dataset.cil && D.getElementById(b.dataset.cil); if (cil && skryty(cil) && pred.indexOf(cil) < 0) pred.push(cil);
    setTimeout(function () {
      var odkryte = pred.filter(function (x) { return x.isConnected && !skryty(x); });
      if (odkryte.length && !b.isConnected) hlidej(b, odkryte, rodic, za);
    }, 0);
  }, true);
  function hlidej(b, odkryte, rodic, za) {
    var otevreno = true;
    pridej({ klic: b, prvky: odkryte, otevreno: function () { return otevreno && !b.isConnected; },
      zavri: function () {
        otevreno = false;
        odkryte.forEach(function (x) { if (x.style.display === '' && b.classList.contains('v10-dalsi')) x.style.setProperty('display', 'none', 'important'); else x.hidden = true; });
        rodic.insertBefore(b, za && za.parentNode === rodic ? za : null);
        b._zvSkryte = odkryte;
      } });
  }

  // ---- kontrola po posunu (ve stejném snímku jako vykreslení) ----
  function venku(el, vh) {
    if (!el || !el.isConnected) return true;
    var r = el.getBoundingClientRect();
    if (!r.width && !r.height) return true;
    return r.bottom < -REZ || r.top > vh + REZ;
  }
  function fixovany(el) {
    for (var x = el; x && x !== D.body && x !== D.documentElement; x = x.parentElement) { var p = getComputedStyle(x).position; if (p === 'fixed' || p === 'sticky') return true; }
    return false;
  }
  function kotva(vh, mimo) {
    var sx = D.documentElement.clientWidth / 2, ys = [0.5, 0.35, 0.65, 0.2, 0.8];
    for (var i = 0; i < ys.length; i++) {
      // kotva = prvek v obraze, který zavíraný prvek neobsahuje ani v něm neleží (obal seznamu by se neposunul → špatný rozdíl)
      var el = D.elementFromPoint(sx, vh * ys[i]);
      if (el && el !== D.documentElement && el !== D.body && !fixovany(el) && !mimo.some(function (m) { return m.contains(el) || el.contains(m); })) return el;
    }
    return null;
  }
  function posuvnik(el) {
    for (var x = el && el.parentElement; x && x !== D.body && x !== D.documentElement; x = x.parentElement) {
      var o = getComputedStyle(x).overflowY; if ((o === 'auto' || o === 'scroll') && x.scrollHeight > x.clientHeight + 1) return x;
    }
    return null;
  }
  function zavriTed(p, vh) {
    var prvky = p.prvky().filter(Boolean);
    var k = kotva(vh, prvky), pred = k ? k.getBoundingClientRect().top : 0;
    var H = D.documentElement, B = D.body, oa = H.style.overflowAnchor, ob = B.style.overflowAnchor, sb = H.style.scrollBehavior;
    H.style.overflowAnchor = 'none'; B.style.overflowAnchor = 'none';   // jen naše vyrovnání, ne dvakrát
    // vnořené otevřené prvky zavřít s ním (příště se otevře čistý)
    polozky.forEach(function (q) { if (q !== p && q.otevreno() && q.prvky().some(function (e) { return e && prvky.some(function (m) { return m !== e && m.contains(e); }); })) { try { q.zavri(); } catch (e) { } q.hotovo = true; } });
    try { p.zavri(); } catch (e) { }
    p.hotovo = true;
    if (k && k.isConnected) {
      var d = k.getBoundingClientRect().top - pred;
      if (Math.abs(d) > 0.5) {
        H.style.scrollBehavior = 'auto';
        var sp = posuvnik(k);
        if (sp) sp.scrollTop += d; else W.scrollBy(0, d);
        H.style.scrollBehavior = sb;
      }
    }
    requestAnimationFrame(function () { H.style.overflowAnchor = oa; B.style.overflowAnchor = ob; });
  }
  function kontrola() {
    naplanovano = false;
    polozky = polozky.filter(function (p) { return !p.hotovo && p.otevreno(); });
    if (!polozky.length || tisk || ted() < pauzaDo || ted() > uzivatelDo) return;
    var a = D.activeElement;
    var vh = W.innerHeight;
    polozky.slice().forEach(function (p) {
      if (p.hotovo || !p.otevreno()) return;
      var prvky = p.prvky().filter(Boolean);
      if (!prvky.length || !prvky.every(function (e) { return venku(e, vh); })) return;
      if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && prvky.some(function (e) { return e.contains(a); })) return;
      zavriTed(p, vh);
    });
    polozky = polozky.filter(function (p) { return !p.hotovo; });
  }
  D.addEventListener('scroll', function () {
    if (naplanovano || !polozky.length) return;
    naplanovano = true; requestAnimationFrame(kontrola);
  }, { passive: true, capture: true });

  W.BangerZavri = { verze: 'zavri-v1.0', pridej: pridej, _stav: function () { return polozky.filter(function (p) { return !p.hotovo && p.otevreno(); }).length; } };
})();
