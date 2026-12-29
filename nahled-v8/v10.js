/* BANGER v10-0.1 (Lukáš 29. 12. 2026 17:10–17:16): barevný, hustý a jednoplochový vzhled.
   1) U každého zápasu pruh šance (tip zeleně, favorit modře, zbytek šedě) – barva bez barev týmů.
   2) Jednoplochová první obrazovka bez natahování mezer: na mobilu se do karty zápasů nechá jen tolik celých řádků,
      kolik se vejde nad spodní okraj; zbytek schová řádek „Další zápasy (N)“. Zbylé místo (< 1 řádek) se rozdělí
      rovnoměrně do výšky viditelných řádků (každý nejvýš +14 px), takže karta končí přesně u okraje. */
(function () {
  var H = document.documentElement;
  function cislo(b) { return b ? parseFloat((b.textContent || '').replace(',', '.')) : NaN; }

  function pruhy() {
    document.querySelectorAll('a.rz').forEach(function (r) {
      if (r.querySelector('.v10-pr')) return;
      var a = r.querySelector('.a b.num'), h = r.querySelector('.h b.num'), pa = cislo(a), ph = cislo(h);
      if (!(pa >= 0) || !(ph >= 0) || pa + ph < 90) return;
      var p = document.createElement('span'); p.className = 'v10-pr'; p.setAttribute('aria-hidden', 'true');
      var l = document.createElement('i'), d = document.createElement('i');
      l.style.width = pa + '%'; d.style.width = ph + '%';
      l.className = a.classList.contains('tp') ? 'tip' : pa > ph ? 'fav' : '';
      d.className = h.classList.contains('tp') ? 'tip' : ph > pa ? 'fav' : '';
      p.appendChild(l); p.appendChild(d); r.appendChild(p);
    });
  }

  var schovane = [], tl = null, rost = [];
  function vrat() {
    schovane.forEach(function (e) { e.style.display = ''; }); schovane = [];
    rost.forEach(function (e) { e.style.minHeight = ''; }); rost = [];
    if (tl) { tl.remove(); tl = null; }
  }
  var TL0 = 60;
  var RADKY = ':scope > a.rz, :scope > .bz, :scope > .vr, :scope > .tl-r, :scope > .ra, :scope > a.odk, :scope > details, :scope > .gt-r';
  function jednaPlocha() {
    vrat();
    if (innerWidth >= 720 || scrollY > 4 || H.dataset.v10Vse) return;
    var vh = innerHeight, karta = null;
    // první karta se seznamem (řádky), která přesahuje spodní okraj
    document.querySelectorAll('main .sek > .karta').forEach(function (k) {
      if (karta || !k.offsetParent || !k.querySelector(RADKY)) return;
      var b = k.getBoundingClientRect(); if (b.top < vh - 1 && b.bottom > vh + 1) karta = k;
    });
    if (!karta) return;
    var radky = [].slice.call(karta.querySelectorAll(RADKY)).filter(function (r) { return r.offsetParent; });
    if (radky.length < 2 || karta.getBoundingClientRect().top + TL0 > vh - 12) return;   // karta začíná až u okraje – nechat
    var dno = vh - 12, TL = 48;   // 12 px pod kartou do okraje, řádek „Další“ 48 px
    var vidim = 0;
    while (vidim < radky.length && radky[vidim].getBoundingClientRect().bottom + TL <= dno) vidim++;
    if (vidim >= radky.length) return;
    radky.slice(vidim).forEach(function (r) { r.style.display = 'none'; schovane.push(r); });
    tl = document.createElement('button'); tl.type = 'button'; tl.className = 'v10-dalsi odk';
    var n = radky.length - vidim;
    var co = karta.querySelector(':scope > a.rz') ? 'zápasů' : 'řádků';
    tl.appendChild(document.createTextNode(vidim ? 'Zobrazit další (' + n + ')' : 'Zobrazit všech ' + n + ' ' + co)); var ch = document.createElement('span'); ch.className = 'chev'; tl.appendChild(ch);
    tl.addEventListener('click', function () { H.dataset.v10Vse = '1'; vrat(); });
    karta.insertBefore(tl, radky[vidim]);
    var zbytek = dno - karta.getBoundingClientRect().bottom;
    if (zbytek > 0) { var vis = radky.slice(0, vidim).concat([tl]), pr = Math.min(14, zbytek / vis.length); vis.forEach(function (e) { e.style.minHeight = (e.getBoundingClientRect().height + pr) + 'px'; rost.push(e); }); }
  }

  function vse() { pruhy(); jednaPlocha(); }
  document.addEventListener('DOMContentLoaded', pruhy);
  addEventListener('load', function () { setTimeout(vse, 80); });
  addEventListener('resize', function () { clearTimeout(vse.t); vse.t = setTimeout(jednaPlocha, 120); });
  addEventListener('banger:panel', function () { setTimeout(vse, 80); });
})();
