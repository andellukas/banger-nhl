/* jtf-anim-v1.1 (koordinátor 1. 1.: přilepený nadpis s plným pozadím a linkou, vytlačení místo prolínání). jtf-anim-v1.0 (Lukáš 1. 1. 2027 2:10: „Podrobně, část po části je na mobilu při scrollování dlouhé a monotónní – chci drahou, prémiovou, chytrou animaci“).
   Stránka Jak to funguje, sekce Podrobně (8 částí ve 3 skupinách) a další karty pod ní:
   1) osa vlevo v každé skupině vede přes tečky částí a při posunu se plní zelenou až k části, kterou právě čteš (i v otevřené části – čtecí ukazatel);
      projeté tečky zezelenají, aktuální má tenký kroužek;
   2) nadpis skupiny se při průjezdu přilepí pod lištu a vpravo ukazuje „Část 3 z 8“;
   3) karty při prvním vjetí do obrazu jemně vyjedou (jen jednou, jen průhlednost a posun).
   Zásady: jen transform/opacity/barva, žádný nový prvek v DOM (pred_po 0 rozdílů), bez JS vše normálně viditelné,
   prefers-reduced-motion = bez vyjíždění. Kontrola e2e/jtf_anim.py. */
(function () {
  var sek = document.querySelector('.jtf-met');
  if (!sek || !('IntersectionObserver' in window)) return;
  var root = document.documentElement;
  root.classList.add('ja');
  var klid = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var karty = [].slice.call(sek.querySelectorAll(':scope > .karta'));
  var nadp = [].slice.call(sek.querySelectorAll(':scope > p.jtf-sk'));
  var vse = [].slice.call(sek.querySelectorAll('details.met-kap'));
  var celkem = vse.length;
  var geo = [], hl = 0, cara = 0;

  function hlava() {
    var h = document.querySelector('header.hl');
    return h && getComputedStyle(h).position !== 'static' ? Math.max(0, Math.round(h.getBoundingClientRect().bottom)) : 0;
  }

  /* geometrie jen při změně velikosti (otevření/zavření části, otočení telefonu) – při posunu se nic neměří */
  function zmer() {
    hl = hlava();
    sek.style.setProperty('--ja-hl', hl + 'px');
    var sy = scrollY;
    geo = karty.map(function (k) {
      var kr = k.getBoundingClientRect(), kt = kr.top + sy;
      var rr = [].slice.call(k.querySelectorAll(':scope > details.met-kap'));
      var body = rr.map(function (d) {
        var t = d.querySelector('.jtf-tecka'), tr = t ? t.getBoundingClientRect() : d.getBoundingClientRect();
        var dr = d.getBoundingClientRect();
        return { d: d, y: tr.top + tr.height / 2 + sy, dno: dr.bottom + sy, i: vse.indexOf(d) };
      });
      if (!body.length) return null;
      var od = body[0].y - kt, po = body[body.length - 1];
      var konec = (po.d.open ? po.dno - 24 : po.y) - kt;   /* otevřená poslední část: osa vede až k jejímu konci */
      var v = Math.max(0, konec - od);
      var t0 = rr[0].querySelector('.jtf-tecka');
      if (t0) { var r0 = t0.getBoundingClientRect(); k.style.setProperty('--ja-x', (r0.left + r0.width / 2 - kr.left - k.clientLeft - 1).toFixed(1) + 'px'); }   /* osa přesně středem teček (mobil i počítač) */
      k.style.setProperty('--ja-t', (od - k.clientTop).toFixed(1) + 'px');
      k.style.setProperty('--ja-h', v.toFixed(1) + 'px');
      return { k: k, y0: kt + od, v: v, body: body, p: -1 };
    }).filter(Boolean);
    cara = hl + Math.max(0, innerHeight - hl) * 0.42;   /* čtecí čára: kousek nad středem volné plochy */
    kresli();
  }

  var akt = null, cekam = false;
  function kresli() {
    cekam = false;
    var y = scrollY + cara, nova = null, cislo = 0;
    geo.forEach(function (g) {
      var p = g.v ? Math.min(1, Math.max(0, (y - g.y0) / g.v)) : (y >= g.y0 ? 1 : 0);
      p = Math.round(p * 1000) / 1000;
      if (p !== g.p) { g.k.style.setProperty('--ja-p', p); g.p = p; }
      g.body.forEach(function (b) {
        var pr = y >= b.y;
        if (pr !== b.d.classList.contains('ja-pr')) b.d.classList.toggle('ja-pr', pr);
        if (pr) { cislo = b.i + 1; if (y < b.dno) nova = b.d; }
      });
    });
    if (nova !== akt) { if (akt) akt.classList.remove('ja-akt'); if (nova) nova.classList.add('ja-akt'); akt = nova; }
    /* přilepený nadpis skupiny (jtf-anim-v1.1): plné pozadí + linka; na konci skupiny ho její karta vytlačí nahoru pod lištu
       (jako v seznamech iPhonu) – nic neprolíná, nadpis předchozí skupiny nikdy nepřekryje další. Nejdřív všechno změřit, pak zapsat. */
    var mer = nadp.map(function (n, i) {
      var r = n.getBoundingClientRect(), s0 = n._jaS || 0, k = karty[i];
      var top = r.top - s0, dno = r.bottom - s0, lep = Math.abs(top - hl) < 1;
      var sh = lep && k ? Math.min(0, k.getBoundingClientRect().bottom - (dno + 9)) : 0;
      return { n: n, i: i, lep: lep, sh: Math.round(sh * 10) / 10 };
    });
    var nahore = null;
    mer.forEach(function (m) { if (m.lep && m.sh > -(m.n.offsetHeight + 9)) nahore = m; });
    mer.forEach(function (m) {
      var n = m.n, st = !!nahore && m.n === nahore.n;
      if ((n._jaS || 0) !== m.sh) { n.style.transform = m.sh ? 'translateY(' + m.sh + 'px)' : ''; n._jaS = m.sh; }
      if (st) {
        var g = geo[m.i], od = g ? g.body[0].i + 1 : 1, po = g ? g.body[g.body.length - 1].i + 1 : celkem;
        var t = 'Část ' + Math.min(po, Math.max(od, cislo)) + ' z ' + celkem;   /* číslo vždy z části této skupiny */
        if (n.getAttribute('data-ja') !== t) n.setAttribute('data-ja', t);
      }
      if (st !== n.classList.contains('ja-st')) n.classList.toggle('ja-st', st);
      var lp = m.lep; if (lp !== n.classList.contains('ja-lep')) n.classList.toggle('ja-lep', lp);
    });
  }
  function naPosun() { if (!cekam) { cekam = true; requestAnimationFrame(kresli); } }

  addEventListener('scroll', naPosun, { passive: true });
  addEventListener('resize', function () { requestAnimationFrame(zmer); });
  if ('ResizeObserver' in window) new ResizeObserver(function () { requestAnimationFrame(zmer); }).observe(sek);
  vse.forEach(function (d) { d.addEventListener('toggle', function () { requestAnimationFrame(zmer); }); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(zmer);
  zmer();

  /* vyjetí karet: jen jednou, jen to, co při načtení ještě nebylo vidět (první obrazovka se nehýbe) */
  if (klid) return;
  var cile = [].slice.call(document.querySelectorAll('.jtf-met > .karta, .jtf-vy > .karta, .jtf-out > .karta, .jtf-faq > .karta'));
  var dole = cile.filter(function (e) { return e.getBoundingClientRect().top >= innerHeight; });
  var io = new IntersectionObserver(function (zz) {
    zz.forEach(function (z) {
      if (!z.isIntersecting) return;
      io.unobserve(z.target);
      if (z.boundingClientRect.top < 0) return;   /* skok přes kotvu nad prvek: bez animace */
      z.target.classList.add('ja-vj');
      z.target.addEventListener('animationend', function hotovo(e) { if (e.target === z.target) { z.target.classList.remove('ja-vj'); z.target.removeEventListener('animationend', hotovo); } });
    });
  }, { rootMargin: '0px 0px -24px 0px' });
  dole.forEach(function (e) { io.observe(e); });
})();
