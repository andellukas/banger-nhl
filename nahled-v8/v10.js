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
      l.className = a.classList.contains('tp') ? 'pt' : pa > ph ? 'pf' : '';
      d.className = h.classList.contains('tp') ? 'pt' : ph > pa ? 'pf' : '';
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
    if (innerWidth >= 720 || H.dataset.v10Vse) return;
    var vh = innerHeight, karta = null, pod = null;
    // první karta se seznamem (řádky), která přesahuje spodní okraj
    document.querySelectorAll('main .sek > .karta').forEach(function (k) {
      if (karta || !k.offsetParent || !k.querySelector(RADKY)) return;
      var b = k.getBoundingClientRect(); if (b.top < vh - 1 && b.bottom > vh + 1) karta = k;
      else if (!pod && b.top >= vh - 1 && k.querySelectorAll(':scope > a.rz, :scope > a.bz').length >= 6) pod = k;
    });
    // v10-0.99 (noc NA, kritik 15): seznam zápasů, který celý leží pod první obrazovkou (zkoušející s kartou Telegramu, den bez tipu…),
    // se sbalí stejně – 4 řádky + „Další N zápasů“; první obrazovka se tím nemění
    if (!karta && pod && !document.querySelector('.v10-dalsi')) karta = pod;
    if (!karta) return;
    var radky = [].slice.call(karta.querySelectorAll(RADKY)).filter(function (r) { return r.offsetParent; });
    if (radky.length < 6 || !karta.querySelector(':scope > a.rz, :scope > a.bz')) return;   // v10-0.2 (kritik-uživatel): sbalují se jen dlouhé seznamy zápasů
    var dno = vh - 12, TL = 48;   // 12 px pod kartou do okraje, řádek „Další“ 48 px
    var vidim = 0;
    while (vidim < radky.length && radky[vidim].getBoundingClientRect().bottom + TL <= dno) vidim++;
    vidim = Math.max(vidim, 4); if (vidim >= radky.length - 1) return;
    radky.slice(vidim).forEach(function (r) { r.style.setProperty('display', 'none', 'important'); schovane.push(r); });
    tl = document.createElement('button'); tl.type = 'button'; tl.className = 'v10-dalsi odk';
    var n = radky.length - vidim;
    var co = karta.querySelector(':scope > a.rz') ? 'zápasů' : 'řádků';
    tl.appendChild(document.createTextNode(n === 1 ? 'Další zápas' : n < 5 ? 'Další ' + n + ' zápasy' : 'Dalších ' + n + ' zápasů'));   /* brankari-dnes-v1.2 (audit 20): Další 4 zápasy */ var ch = document.createElement('span'); ch.className = 'chev'; tl.appendChild(ch);
    tl.addEventListener('click', function () { H.dataset.v10Vse = '1'; vrat(); });
    karta.insertBefore(tl, radky[vidim]);
    var zbytek = dno - karta.getBoundingClientRect().bottom;
    if (false && zbytek > 0) { var vis = radky.slice(0, vidim).concat([tl]), pr = Math.min(14, zbytek / vis.length); vis.forEach(function (e) { e.style.minHeight = (e.getBoundingClientRect().height + pr) + 'px'; rost.push(e); }); }
  }

  function odznaky() {
    // zkratky týmů kreslené jako SVG (seznamy Brankáři, Češi, výsledky, hlavní karty) → stejný barevný odznak
    document.querySelectorAll('main svg.e').forEach(function (sv) {
      var tx = sv.querySelector('text'); if (!tx || sv.dataset.v10) return; sv.dataset.v10 = 1;
      var b = document.createElement('span'); b.className = 'v10-odz' + (sv.classList.contains('v') ? ' v10-odz-v' : ''); b.textContent = tx.textContent;
      b.style.setProperty('--tc', tx.getAttribute('fill') || '#8a8f98'); sv.replaceWith(b);
    });
    document.querySelectorAll('main .tz > span[style], main [data-tym] > span[style], main .tb-zk[style]').forEach(function (e) {
      if (e.dataset.v10) return; var c = e.style.color; if (!c) return; e.dataset.v10 = 1;
      e.classList.add('v10-odz'); e.style.setProperty('--tc', c);
    });
  }
  function ucet() {   // přihlášený: v kolečku první písmeno e-mailu
    var a = document.querySelector('.hl-ucet'); if (!a || !H.classList.contains('ja-prem')) return;
    try { var j = JSON.parse(sessionStorage.getItem('banger_ja') || 'null'); } catch (e) { }
    a.classList.add('v10-in');
  }
  // ikona u nadpisu jen tam, kde sedí k obsahu (kritik-uživatel 2. kolo)
  function ikony() {
    document.querySelectorAll('main section.sek > .sek-h h2').forEach(function (h) {
      var t = h.textContent, s = h.closest('section'), ik = '';
      if (s.classList.contains('den')) ik = '';
      else if (/^Brankáři/.test(t)) ik = 'br';
      else if (/Debata/.test(t)) ik = 'deb';
      else if (/Telegram/.test(t)) ik = 'tg';
      else if (/249|Vyzkoušej|Co dostaneš|Celý BANGER|Soutěž/.test(t)) ik = 'prodej';
      else if (/Výsledk|tipy od|zpětně|zpětný|naše tipy|tipy na góly|nám to jde|Tipy dne|Živé tipy/i.test(t)) ik = 'vysl';
      else if (/^(Dnes|Zítra|Včera|Další)|noci/.test(t)) ik = 'tipy';
      if (!ik && !s.classList.contains('den')) ik = 'info';   // v10-0.26 (kritik 4. kolo): jeden vzor nadpisu – každá sekce má ikonu, ostatní neutrální
      s.dataset.ik = ik;
    });
  }
  // v10-0.6 (Lukáš 18:30): zápas s naším tipem vždy jako první v seznamu
  function tipPrvni() {
    document.querySelectorAll('main .sek > .karta').forEach(function (k) {
      var t = [].filter.call(k.querySelectorAll(':scope > a.rz'), function (r) { return r.querySelector('.tp'); }).concat([].filter.call(k.querySelectorAll(':scope > a.rz'), function (r) { return !r.querySelector('.tp') && r.querySelector('.tipz.zk'); }));   // Tip dne první, za ním zamčené tipy
      for (var i = t.length - 1; i >= 0; i--) { var prvni = k.querySelector(':scope > a.rz'); if (prvni !== t[i]) k.insertBefore(t[i], prvni); }
    });
  }
  // v10-0.11 (kritik-uživatel: „ve zkoušce jsem neviděl nic navíc“): předplatitel a zkoušející vidí doporučení přímo v seznamu
  var odm = false, pokus = 0;
  function odemceno() {
    if (odm) return;
    if (!document.documentElement.classList.contains('ja-prem')) { if (pokus++ < 12) setTimeout(odemceno, 300); return; }
    var radky = document.querySelectorAll('main a.rz[data-gid]'); if (!radky.length) return;
    odm = true;
    var ja = {}; try { ja = JSON.parse(sessionStorage.getItem('banger_ja') || '{}') || {}; } catch (e) { }
    var j = function (u, t) { return fetch('/api/' + u, t ? { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(t) } : { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }); };
    j('packs.php').then(function (p) {
      var b = ((p && p.packs) || []).filter(function (x) { return /^goly-/.test(x.slug); });
      return Promise.all(b.map(function (x) { return j('unlock.php', { slug: x.slug }); }));
    }).then(function (us) {
      var g = {}; (us || []).forEach(function (u) { ((u && u.pack && u.pack.content) || []).forEach(function (x) { g[String(x.gameId)] = x; }); });
      var n = 0, nt = 0;
      radky.forEach(function (r) {
        var x = g[r.dataset.gid], st = r.querySelector('.st'); if (!st) return;
        if (!x) {   // jeden-seznam-v1.0 (kritik celku): zápas bez doporučení v sadě – šedě „bez tipu“ (ne „nesázet“ – to říkáme jen tam, kde to model spočítal);
          // jen v seznamu, kde ostatní doporučení mají (ne celé „Zítra“, kde ještě nejsou spočítaná)
          var kk = r.closest('.karta'); if (!kk || ![].some.call(kk.querySelectorAll('a.rz[data-gid]'), function (q) { return g[q.dataset.gid]; })) return;
          if (!st.querySelector('small.tipz') && !/Konec|Hraje|živě|konec/.test(st.textContent)) { var bt = document.createElement('small'); bt.className = 'tipz'; bt.setAttribute('data-bt', '1'); bt.style.setProperty('color', '#9aa3ad', 'important'); bt.style.setProperty('background', 'none', 'important'); bt.textContent = 'bez tipu'; st.appendChild(bt); }
          return;
        }
        if (st.querySelector('.zv-ok,.zv-ko') || (st.querySelector('.skr.zv') && !st.querySelector('.zive'))) return;   // zive-v2.0: dohraný zápas už ukazuje „tip vyšel/nevyšel“ (zive.js)
        var z = st.querySelector('small.tipz'); if (z && !z.classList.contains('zk')) { n++; nt++; return; }
        if (!z) { z = document.createElement('small'); st.appendChild(z); }
        n++;
        if (x.tip) { var nb = r.querySelector((x.tip === 'home' ? '.h' : '.a') + ' b.num'); if (nb) nb.classList.add('tp'); var pr = r.querySelectorAll('.v10-pr i'); if (pr.length === 2) { pr[0].className = x.tip === 'away' ? 'pt' : (pr[0].className === 'pt' ? '' : pr[0].className); pr[1].className = x.tip === 'home' ? 'pt' : (pr[1].className === 'pt' ? '' : pr[1].className); }   // v10-0.27 (kritik 5. kolo): odemčený tip zvýrazněný jako Tip dne
          var t = r.querySelector((x.tip === 'home' ? '.h' : '.a') + ' .tz'); z.className = 'tipz'; z.removeAttribute('data-nb'); z.textContent = 'tip ' + ((t && t.dataset.tym) || ''); nt++; }
        else { z.className = 'tipz'; z.setAttribute('data-nb', '1'); z.style.setProperty('color', '#9aa3ad', 'important'); z.style.setProperty('background', 'rgba(255,255,255,.08)', 'important'); z.textContent = 'nesázet'; }   // jeden-seznam-v1.0: dřív „bez sázky“
        z.title = x.tip && x.vyplatiOd ? 'Vsadit od kurzu ' + String(x.vyplatiOd).replace('.', ',') : 'U tohoto zápasu nesázíme';
      });
      var vid = {}; n = 0; nt = 0;
      radky.forEach(function (r) { var z = r.querySelector('.st small.tipz'); if (!z || z.classList.contains('zk') || z.hasAttribute('data-bt') || vid[r.dataset.gid]) return; vid[r.dataset.gid] = 1; n++; if (!/nesázet|bez sázky/.test(z.textContent)) nt++; });
      if (!n || document.querySelector('.v10-odm')) return;
      var k = document.querySelector('main a.rz[data-gid]').closest('.karta'); if (!k) return;
      var e = document.createElement('p'); e.className = 'v10-odm';
      // jeden-seznam-v1.0 (kritik celku: „1× tip, 5× bez sázky“ nesrozumitelné): „Ve zkoušce vidíš všech 8 doporučení · 1 tip, 7× nesázet“ (z dat)
      var tipy = nt + '\u00a0' + (nt === 1 ? 'tip' : nt > 1 && nt < 5 ? 'tipy' : 'tipů'), ns = n - nt;
      e.innerHTML = ''; var eb = document.createElement('b'); eb.textContent = (ja.z ? 'V předplatném' : 'Ve zkoušce') + ' vidíš ' + (n === 1 ? 'doporučení' : 'všech ' + n + ' doporučení'); e.appendChild(eb);
      // odm-v1.1 (1. 1. 2027): „18× nesázet“ na úvodu odrazuje – pozitivně a pravdivě: kolik tipů se vyplatí
      var es = document.createElement('span'); es.textContent = nt ? tipy + '\u00a0se vyplatí' : 'dnes žádný tip'; e.appendChild(es);
      k.parentNode.insertBefore(e, k);
    });
  }
  addEventListener('banger:ja', function () { setTimeout(function () { odemceno(); ucet(); }, 50); });   // v10-0.55: kolečko účtu zezelená hned po přihlášení
  // v10-0.15 (kritik vzhledu): na stránce zápasu je zvýrazněná záložka Tipy (aria-current="true" – přejetí prstem tu záložky nepřepíná)
  (function () { if (!/\/zapas\//.test(location.pathname)) return; var z = document.querySelector('.zal'); if (!z || z.querySelector('[aria-current]')) return; var a = z.querySelector('a'); if (a) a.setAttribute('aria-current', 'true'); })();
  // v10-0.18: odkaz, který vede na tutéž stránku (např. „Jak to funguje“ na stránce Telegram), schovat
  (function () { var tu = location.pathname.replace(/index\.html$/, ''); document.querySelectorAll('main a.odk[href]').forEach(function (a) { try { var u = new URL(a.getAttribute('href'), location.href); if (u.origin === location.origin && !u.hash && u.pathname.replace(/index\.html$/, '') === tu && !u.search) a.style.display = 'none'; } catch (e) { } }); })();
  // v10-0.20 (kritik): odkaz, který už je v „Co dál“, se v patičce neopakuje
  (function () {
    var cd = [].slice.call(document.querySelectorAll('main .sek .karta a[href]')).map(function (x) { return x.getAttribute('href'); });
    document.querySelectorAll('footer.pata nav a[href]').forEach(function (x) { if (cd.indexOf(x.getAttribute('href')) >= 0) x.style.display = 'none'; });
  })();
  // v10-0.27: součet dne ve Výsledcích zeleně/červeně podle znaménka
  document.querySelectorAll('main .sek-h > span').forEach(function (x) { var t = x.textContent.trim(); if (/^\+\d[\d\s\u00a0]*Kč$/.test(t)) x.classList.add('v10-plus'); else if (/^[−-]\d[\d\s\u00a0]*Kč$/.test(t)) x.classList.add('v10-minus'); });
  // v10-0.30: patička vynechá odkaz na stránku, na které právě jsi
  (function () { var ted = location.pathname.replace(/index\.html$/, ''); document.querySelectorAll('footer.pata nav a[href]').forEach(function (x) { try { var u = new URL(x.getAttribute('href'), location.href); if (u.pathname.replace(/index\.html$/, '') === ted && !u.hash) x.style.display = 'none'; } catch (e) { } }); })();
  // v10-0.40 (kritik 12. kolo): Tip dne na zápase má jeden podtitul – „Silný tip“ jako začátek věty pod nadpisem (nadtitulek se nesmí zkracovat)
  (function () { var d = document.querySelector('.v10-td p.druh'), t = document.querySelector('.v10-td p.txt'); if (d && t && t.textContent.indexOf(d.textContent.trim()) !== 0) { t.textContent = d.textContent.trim() + '. ' + t.textContent; d.style.display = 'none'; } })();
  // v10-0.42: vysvětlivka „Číslo = šance…“ patří pod první seznam zápasů
  (function () { var l = document.querySelector('main section .leg'); var k = document.querySelector('main .sek > .karta > a.rz'); if (!l || !k || !/Číslo = šance/.test(l.textContent)) return; var kk = k.closest('.karta'); if (l.previousElementSibling !== kk) kk.insertAdjacentElement('afterend', l); })();
  // v10-0.49: poznámka „Podle sestav NHL…“ (Češi) hned pod seznamem hráčů
  (function () { var l = [].filter.call(document.querySelectorAll('main .leg'), function (x) { return /^Podle sestav NHL/.test(x.textContent.trim()); })[0]; if (!l) return; var ks = [].filter.call(document.querySelectorAll('main .sek'), function (s) { return s.querySelector(':scope > .karta .tz, :scope > .karta .v10-odz') && !s.querySelector('.nab'); }); var k = ks.length && ks[ks.length - 1].querySelector(':scope > .karta'); if (k && l.previousElementSibling !== k) k.insertAdjacentElement('afterend', l); })();
  // v10-0.50: na stránce zápasu vede „Proč ›“ na důvody tohoto tipu (debata), ne na obecnou stránku
  (function () { if (!/\/zapas\//.test(location.pathname) || !document.getElementById('debata')) return; var a = document.querySelector('.v10-td .tip-k a.proc-m'); if (a) a.setAttribute('href', '#debata'); })();
  var hotovo = false;
  function vse() { odemceno(); tipPrvni(); pruhy(); odznaky(); ucet(); ikony(); if (!hotovo) { hotovo = true; jednaPlocha(); } }
  document.addEventListener('DOMContentLoaded', function () { tipPrvni(); pruhy(); odznaky(); ikony(); });
  addEventListener('load', function () { setTimeout(vse, 80); });
  // v10-0.6: žádné přepočítání při resize – na mobilu se při posunu mění výška okna a seznam by se sám otevřel
  addEventListener('banger:panel', function () { setTimeout(function () { tipPrvni(); pruhy(); odznaky(); }, 80); });
})();
