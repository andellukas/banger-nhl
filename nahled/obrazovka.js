/* BANGER – chování jako aplikace na mobilu (web-gen-v3.8–v4.2, Lukáš 10. 12. 2026)
   1) První obrazovka úvodu končí přesně na spodním okraji displeje (žádný useknutý řádek), další obsah až po posunutí.
   2) Přejetí prstem doleva/doprava přepne na další/předchozí záložku menu, obsah jede s prstem.
   Jen mobil (do 719 px), bez knihoven; respektuje „omezit pohyb“. */
(function () {
  var mobil = function () { return window.matchMedia('(max-width:719px)').matches; };
  var klid = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- 1) první obrazovka ----------
  // web-gen-v4.2 (Lukáš 10. 12. 16:21: „nahoře natlačené, pak mezera jako kráva, box, mezera, a dole zase natlačené“):
  // volné místo už nejde do dvou velkých děr kolem boxu. Rozdělí se jako v profi appce:
  //  a) box Tip dne trochu „nadechne“ (větší vnitřní okraj),
  //  b) mezery hlavička→nadpis, text→box a box→Včera se srovnají na STEJNOU velikost (stejný rytmus),
  //  c) co zbyde nad strop mezer: box ještě trochu, zbytek zase rovnoměrně do mezer; dole pod Včera stejný okraj jako po stranách.
  var MEZ_MAX = 24, BOX_MAX = 16, BOX_STROP = 48, DOLE = 16;   // web-gen-v7.5 (vzhled v7, web/DESIGN.md): pevný rytmus mezer, zbytek do výšky karty (nejvýš +48 px), ne do děr
  var zbytekBox = 0;   // dřív:   // web-gen-v7.4: karta má pevný vnitřní okraj 20 px (kritika: nerovný 40/48)   // web-gen-v7.0: víc rytmu, ať karta nemá uvnitř díru
  function dorovnej() {
    zbytekBox = 0;
    var main = document.querySelector('main'), hero = document.querySelector('main .hero'), ph0 = document.querySelector('main .prehled');
    // web-gen-v7.3: další blok za Tipem dne (přehled) – dřív to byl vždy tiket Včera
    var vcera = ph0 ? ph0.nextElementSibling : document.querySelector('main .vcera.jen-mob');
    var lead = [].slice.call(document.querySelectorAll('main .lead-p, main .lead-h')).filter(function (e) { return e.getClientRects().length; }).pop();   // v7.5: jen viditelný (na malém telefonu je úvodní věta schovaná)
    [hero, vcera].forEach(function (e) { if (e) { e.style.marginTop = ''; e.style.paddingTop = ''; e.style.paddingBottom = ''; e.style.minHeight = ''; } });
    if (main) main.style.paddingTop = '';
    var ph = document.querySelector('main .prehled'), phr = ph ? [].slice.call(ph.querySelectorAll('.ph-r')) : [];
    if (ph) ph.style.marginTop = '';
    var dalsi = document.querySelector('main .legenda');
    if (dalsi) dalsi.style.marginTop = '';
    // web-gen-v7.6: malý telefon – když se karta i s větou pod nadpisem a cenou nevejde, nejdřív schovat větu, pak cenu (Tip dne musí být celý)
    [].slice.call(document.querySelectorAll('main .lead-p, main .hero>.cta-pozn, main .hero .cz-l, main .hero .why-1')).forEach(function (e) { e.classList.remove('skryt'); });
    if (mobil() && hero) {
      // web-gen-v7.9: cena pod tlačítkem zůstává vždy (DESIGN 8b); když se karta nevejde, nejdřív zmizí řádek Čechů, pak věta pod nadpisem
      var lp = document.querySelector('main .lead-p'), cx = document.querySelector('main .hero .cz-l');
      if (cx && hero.getBoundingClientRect().bottom > window.innerHeight - 4) cx.classList.add('skryt');
      var w1 = document.querySelector('main .hero .why-1');   // web-gen-v8.3: pak první věta vysvětlení (kurz a příklad zůstanou)
      if (w1 && hero.getBoundingClientRect().bottom > window.innerHeight - 4) w1.classList.add('skryt');
      if (lp && hero.getBoundingClientRect().bottom > window.innerHeight - 4) lp.classList.add('skryt');
      lead = [].slice.call(document.querySelectorAll('main .lead-p, main .lead-h')).filter(function (e) { return e.getClientRects().length; }).pop();
    }
    if (!mobil() || !hero || !vcera || !lead || !main || window.scrollY > 40) return;   // jen úvod (má řádek Včera), podstránky nechat přirozeně
    var vh = window.innerHeight, y = window.scrollY, r = function (e) { return e.getBoundingClientRect(); };
    // „Včera“ se nevejde celé → celé až pod okraj a místo se rozdělí jen mezi nadpis a box (žádná prázdná plocha pod boxem)
    var vejde = r(vcera).bottom + y <= vh - 8, konec = vejde ? vcera : hero, dole = DOLE;
    // web-gen-v7.3 (vzor FotMob): pod Tipem dne kompaktní seznam dnešních zápasů – obrazovka skončí přesně na hraně
    // posledního celého řádku (žádný useknutý řádek, žádná díra), seznam pokračuje po posunutí
    if (ph && getComputedStyle(ph).display !== 'none') {
      vejde = false; vcera = ph; var posl = null;
      phr.forEach(function (e) { if (r(e).bottom + y <= vh) posl = e; });
      if (!posl) {   // nevejde se ani jeden řádek → zkusit menší mezeru nad seznamem (16 px), ať je vidět aspoň nadpis a první zápas
        ph.style.setProperty('margin-top', '16px', 'important');
        phr.forEach(function (e) { if (r(e).bottom + y <= vh) posl = e; });
        if (!posl) {   // web-gen-v7.6: pořád nic → schovat větu pod nadpisem, ať je pod kartou aspoň jeden celý zápas
          var lp2 = document.querySelector('main .lead-p');
          if (lp2 && !lp2.classList.contains('skryt')) {
            lp2.classList.add('skryt');
            phr.forEach(function (e) { if (r(e).bottom + y <= vh) posl = e; });
            if (posl) lead = document.querySelector('main .lead-h'); else lp2.classList.remove('skryt');
          }
        }
        if (!posl) ph.style.marginTop = '';
      }
      if (posl) { konec = posl; dole = 0; }
      else {   // web-gen-v7.6 (kritika v9: díra 100 px pod kartou): zbytek místa do výšky karty (nejvýš +48), seznam začne přesně na spodní hraně
        var zb = vh - (r(hero).bottom + y) - 16;
        if (zb > 0 && zb <= 48) { hero.style.setProperty('min-height', (r(hero).height + zb) + 'px', 'important'); ph.style.setProperty('margin-top', '16px', 'important'); return; }
        else ph.style.setProperty('margin-top', Math.max(0, vh - (r(hero).bottom + y)) + 24 + 'px', 'important');
        konec = hero;
      }
    }
    var volno = vh - (r(konec).bottom + y) - dole;   // místo do spodního okraje (dole stejný okraj jako po stranách)
    if (!vejde && vcera !== ph) vcera.style.setProperty('margin-top', Math.max(0, vh - (r(konec).bottom + y)) + 24 + 'px', 'important');
    else if (vejde && dalsi) dalsi.style.setProperty('margin-top', '40px', 'important');
    if (volno <= 0) return;
    var cs = function (e, k) { return parseFloat(getComputedStyle(e)[k]) || 0; };
    // a) box se nadechne: nejvýš BOX_MAX, nejvýš třetina volného místa
    var box = Math.min(BOX_MAX, Math.round(volno / 3)); volno -= box;
    // b) tři mezery na stejnou velikost (vodní hladina: nejdřív se zvětší ty nejmenší)
    var hdr = document.querySelector('.hdr'), hdrDole = hdr ? r(hdr).bottom + y : 0;
    var m = [
      { k: 'pad', v: r(main.querySelector('h1') || lead).top + y - hdrDole },
      { k: 'hero', v: r(hero).top - r(lead).bottom },
      { k: 'vcera', v: r(vcera).top - r(hero).bottom }
    ];
    if (!vejde) m.pop();
    var n = m.length;
    var cil = Math.max.apply(null, m.map(function (x) { return x.v; }));
    var potreba = m.reduce(function (s, x) { return s + (cil - x.v); }, 0);
    if (potreba > volno) {                    // nestačí na srovnání s největší → najít společnou hladinu
      var serazene = m.map(function (x) { return x.v; }).sort(function (p, q) { return p - q; }), zbyva = volno, i = 0;
      cil = serazene[0];
      for (i = 0; i < n; i++) {
        var dalsiH = i < n - 1 ? serazene[i + 1] : Infinity, krok = Math.min(dalsiH - cil, zbyva / (i + 1));
        cil += krok; zbyva -= krok * (i + 1); if (zbyva <= 0.5) break;
      }
      volno = 0;
    } else {
      volno -= potreba;
      var nahoru = Math.min(volno / n, Math.max(0, MEZ_MAX - cil)); cil += nahoru; volno -= nahoru * n;
      if (volno > 0) {                        // c) velký displej: box nejvýš o dalších BOX_MAX, zbytek rovnoměrně do všech tří mezer
        var navic = Math.min(BOX_MAX, volno / 2); box += navic; volno -= navic;
        zbytekBox = Math.min(volno, Math.max(0, BOX_STROP - box)); volno -= zbytekBox; volno = 0;   // web-gen-v8.2 (kritika R11: díra 80 px nad nadpisem): co přeteče strop, zůstane pod obsahem
      }
    }
    var pridej = function (x) { return Math.max(0, cil - x.v); };
    main.style.setProperty('padding-top', cs(main, 'paddingTop') + pridej(m[0]) + 'px', 'important');
    hero.style.setProperty('margin-top', cs(hero, 'marginTop') + pridej(m[1]) + 'px', 'important');
    if (vejde) vcera.style.setProperty('margin-top', cs(vcera, 'marginTop') + pridej(m[2]) + 'px', 'important');
    hero.style.setProperty('padding-top', cs(hero, 'paddingTop') + box / 2 + 'px', 'important');
    hero.style.setProperty('padding-bottom', cs(hero, 'paddingBottom') + box / 2 + 'px', 'important');
    if (zbytekBox > 0) hero.style.setProperty('min-height', (r(hero).height + zbytekBox) + 'px', 'important');   // v7.5: karta vyšší, obsah uvnitř rovnoměrně
    if (!vejde && vcera !== ph) vcera.style.setProperty('margin-top', Math.max(0, vh - (r(konec).bottom + y)) + 24 + 'px', 'important');   // po nadechnutí boxu znovu
  }
  // ---------- 1c) podstránky: první obrazovka končí celým řádkem (web-gen-v7.6, kritika v9) ----------
  // Když spodní hrana displeje usekne řádek seznamu / tabulky / panel, mezery nad obsahem se o kousek zvětší,
  // aby useknutý řádek začínal přesně na spodní hraně (jako v appce). Hlavní box stránky musí zůstat celý vidět.
  var RADKY = '.list>.m, .kg-r, .udaje .gk>li, .udaje>div:not(:has(.gk)), .tbl tbody tr, .rows>.r, .seznam .r, .skup .r, .gl>*, .faq details, .sbal, .ph-r, .kg, .tydny li, .zap-nav, .udaje>div, .kroky li, .sec-h, .r.pr, .offer, .pruh-tip, .souhrn, .answer, .hero, .tabule, .res-r, .mp, .stat5, .hrac-h, .fakta';
  function podstranka() {
    var main = document.querySelector('main'), m0 = document.querySelector('main .prehled, main .vcera.jen-mob');
    if (!main || m0) return;   // úvod má vlastní dorovnání
    var wrap = main.querySelector('.uzky') || main.querySelector('.wrap');
    if (!wrap) return;
    var kont = wrap.querySelector(':scope > .jeden-sl > .hl-sl, :scope > .dva-sl > .hl-sl') || wrap;
    var deti = [].slice.call(wrap.children).concat(kont !== wrap ? [].slice.call(kont.children) : []);
    deti.forEach(function (e) { if (e.dataset.pr) { e.style.marginTop = ''; e.style.marginBottom = ''; delete e.dataset.pr; } });
    wrap.style.marginTop = '';
    [].slice.call(document.querySelectorAll('main [data-vy]')).forEach(function (e) { e.style.minHeight = ''; delete e.dataset.vy; });
    if (!mobil() || window.scrollY > 40) return;
    var videno = []; videno.d = [];
    for (var kolo = 0; kolo < 14; kolo++) if (!jednou(wrap, kont, deti, videno)) break;
  }
  function jednou(wrap, kont, deti, videno) {
    var vh = window.innerHeight, rez = null;
    [].slice.call(document.querySelectorAll(RADKY)).forEach(function (e) {
      if (rez || !e.getClientRects().length) return;
      var b = e.getBoundingClientRect(); if (b.top < vh - 1 && b.bottom > vh + 1) rez = e;
    });
    // nadpis sekce na konci obrazovky bez obsahu pod sebou se bere jako useknutý
    if (!rez) {
      [].slice.call(document.querySelectorAll('main .sec-h, main h2')).forEach(function (h) {
        if (rez || !h.getClientRects().length) return;
        var hb = h.getBoundingClientRect();
        if (hb.top > vh * 0.55 && hb.bottom <= vh && hb.bottom > vh - 96) rez = h.closest('.sec') || h;
      });
      if (rez && rez.getBoundingClientRect().bottom <= vh + 1) rez = null;
    }
    if (!rez) return false;
    [].slice.call(rez.querySelectorAll(RADKY)).forEach(function (e) { var b = e.getBoundingClientRect(); if (b.top < vh - 1 && b.bottom > vh + 1) rez = e; });
    var rb = rez.getBoundingClientRect(), nahoru = Math.ceil(rb.bottom - vh), dolu = Math.ceil(vh - rb.top);
    var ix = videno.indexOf(rez), znovu = ix >= 0 && !(videno.d[ix] > dolu); videno.push(rez); videno.d.push(dolu);   // znovu = vrátil se bez pokroku   // stejný řádek se vrátil → jen celý blok pod okraj (jinak by se to přelévalo)
    var hdr = document.querySelector('.hdr'), prvni = wrap.firstElementChild;
    var volnoNahore = hdr && prvni ? prvni.getBoundingClientRect().top - hdr.getBoundingClientRect().bottom - 24 : 0;
    // a) nahoře je volné místo → stáhnout obsah nahoru
    if (!znovu && nahoru <= volnoNahore) { wrap.style.marginTop = (parseFloat(wrap.style.marginTop) || 0) - nahoru + 'px'; return true; }
    var mezery = deti.filter(function (e) {
      if (e === kont.parentElement || e === wrap.firstElementChild || !e.getClientRects().length || e.matches('.sbal+.sbal')) return false;   // spojené panely se nerozdělují
      var t = e.getBoundingClientRect().top; return t > 0 && t <= rb.top + 1;
    });
    var gapy = mezery.map(function (e) { var p = e.previousElementSibling; while (p && !p.getClientRects().length) p = p.previousElementSibling; return p ? e.getBoundingClientRect().top - p.getBoundingClientRect().bottom : 0; });
    var nastav = function (e, v) { e.dataset.pr = 1; e.style.setProperty('margin-top', Math.max(0, v) + 'px', 'important'); var p = e.previousElementSibling; while (p && !p.getClientRects().length) p = p.previousElementSibling; if (p) { p.dataset.pr = 1; p.style.setProperty('margin-bottom', '0px', 'important'); } };   // okraje se slévají – spodní okraj předchozího prvku pryč, ať platí přesně nastavená mezera
    // b) mezery nad useknutým řádkem jsou větší než 16 px → zmenšit je, řádek se vejde celý
    var lzeUbrat = gapy.reduce(function (s, g) { return s + Math.max(0, g - 16); }, 0) + Math.max(0, volnoNahore);
    if (!znovu && nahoru <= lzeUbrat && nahoru <= 64) {
      var zbyva = nahoru;
      if (volnoNahore > 0) { var u = Math.min(volnoNahore, zbyva); wrap.style.marginTop = (parseFloat(wrap.style.marginTop) || 0) - u + 'px'; zbyva -= u; }
      var celkem = gapy.reduce(function (s, g) { return s + Math.max(0, g - 16); }, 0);
      if (zbyva > 0 && celkem > 0) mezery.forEach(function (e, i) { var g = Math.max(0, gapy[i] - 16); if (g) nastav(e, gapy[i] - zbyva * g / celkem); });
      return true;
    }
    // b2) poslední možnost bez díry: mezery nad řádkem zmenšit až na 12 px
    var lze12 = gapy.reduce(function (s, g) { return s + Math.max(0, g - 12); }, 0);
    if ((videno.b2 || 0) < 8 && nahoru <= lze12 && nahoru <= 48) {
      videno.b2 = (videno.b2 || 0) + 1;
      mezery.forEach(function (e, i) { var g = Math.max(0, gapy[i] - 12); if (g) nastav(e, gapy[i] - nahoru * g / lze12); });
      return true;
    }
    // c) posunout useknutý řádek pod okraj – rozdělit do mezer (každá nejvýš +24 px)
    var hl = document.querySelector('main .hero, main .souhrn, main .answer, main .tabule');
    if (!znovu && mezery.length && dolu <= 16 * mezery.length && !(hl && hl.getBoundingClientRect().bottom + dolu > vh)) {
      var kus = dolu / mezery.length;
      mezery.forEach(function (e, i) { nastav(e, gapy[i] + kus); });
      return true;
    }
    // d) jinak blok s useknutým řádkem začne až pod okrajem (obrazovka končí celým blokem nad ním)
    var blok = rez; while (blok.parentElement && blok.parentElement !== wrap && blok.parentElement !== kont) blok = blok.parentElement;
    while (blok.matches('.sbal+.sbal') && blok.previousElementSibling) blok = blok.previousElementSibling;
    if (blok === hl || blok === wrap.firstElementChild) return false;
    var bt = blok.getBoundingClientRect().top, posun = Math.ceil(vh - bt) + 16;
    if (bt > vh * 0.5 && posun <= 72) {   // web-gen-v7.9: větší posun dělal díry (kritika R8) – pak raději nic
      var i = mezery.indexOf(blok), g0 = i >= 0 ? gapy[i] : parseFloat(getComputedStyle(blok).marginTop) || 0;
      nastav(blok, g0 + posun); return true;
    }
    // e) useknutá samostatná karta (vlastní rámeček) uvnitř sekce → jen ona začne pod okrajem
    var cs = getComputedStyle(rez), rt = rez.getBoundingClientRect().top;
    if (rez !== blok && parseFloat(cs.borderTopLeftRadius) >= 8 && rt > vh * 0.5 && vh - rt + 16 <= 56 && !rez.dataset.pr) {
      var p0 = rez.previousElementSibling, g1 = p0 ? rt - p0.getBoundingClientRect().bottom : parseFloat(cs.marginTop) || 0;
      nastav(rez, g1 + Math.ceil(vh - rt) + 16); return true;
    }
    return false;
  }
  window.addEventListener('load', function () { podstranka(); setTimeout(podstranka, 350); setTimeout(podstranka, 1200); });   // písmo se může dotáhnout později
  window.addEventListener('resize', function () { clearTimeout(podstranka.t); podstranka.t = setTimeout(podstranka, 160); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(podstranka);

  // web-gen-v7.3: řádek „Včera“ v přehledu otevře sbalený tiket
  function otevriTiket() { if (location.hash === '#tiket') { var t = document.getElementById('tiket'); if (t && t.tagName === 'DETAILS') t.open = true; } }
  window.addEventListener('hashchange', otevriTiket); otevriTiket();
  window.addEventListener('load', dorovnej);
  window.addEventListener('resize', function () { clearTimeout(dorovnej.t); dorovnej.t = setTimeout(dorovnej, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(dorovnej);

  // ---------- 1b) hlavička: při posunu dolů se schová, při posunu nahoru se vrátí (web-gen-v4.0) ----------
  var hdr = document.querySelector('.hdr'), posl = 0, skryto = false;
  if (hdr) window.addEventListener('scroll', function () {
    if (!mobil()) return;
    var y = window.scrollY, h = hdr.offsetHeight;
    if (y > posl + 6 && y > h && !skryto) { hdr.classList.add('skryta'); skryto = true; }
    else if ((y < posl - 6 || y <= h) && skryto) { hdr.classList.remove('skryta'); skryto = false; }
    posl = y;
  }, { passive: true });

  // ---------- 2) přejetí mezi záložkami ----------
  // web-gen-v4.1: na stránce zápasu se přejíždí mezi zápasy večera, jinak mezi záložkami menu (jen na stránce, která je záložkou)
  var cesta = function (u) { return u.replace(/index\.html$/, '').replace(/[?#].*$/, ''); };
  var zp = document.querySelector('.zap-nav'), odkazy, ted;
  if (zp) {
    var pr = zp.querySelector('a[rel=prev]'), da = zp.querySelector('a[rel=next]');
    odkazy = [pr || null, { href: location.href }, da || null].filter(function (x, i) { return x || i === 1; });
    ted = pr ? 1 : 0;
  } else {
    odkazy = [].slice.call(document.querySelectorAll('.menu a'));
    ted = odkazy.findIndex(function (a) { return cesta(a.href) === cesta(location.href); });
  }
  var main = document.querySelector('main');
  // příchod z přejetí: obsah přijede ze strany
  try {
    var smer = sessionStorage.getItem('banger-prejeti'); sessionStorage.removeItem('banger-prejeti');
    if (smer && main && !klid && mobil()) {
      main.style.transform = 'translateX(' + (smer === 'vpred' ? 40 : -40) + 'px)'; main.style.opacity = '0';
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        main.style.transition = 'transform .22s ease-out, opacity .22s ease-out'; main.style.transform = ''; main.style.opacity = '';
      }); });
    }
  } catch (e) {}
  if (ted < 0 || !main) return;               // přejíždí se jen mezi stránkami z hlavního menu

  // klepnutí na záložku: stejný posun jako při přejetí
  odkazy.forEach(function (a, i) {
    if (!a.addEventListener) return;
    a.addEventListener('click', function (e) {
      if (i === ted) { if (window.scrollY > 0) { e.preventDefault(); window.scrollTo({ top: 0, behavior: klid ? 'auto' : 'smooth' }); } return; }   // aktivní záložka = nahoru
      if (!mobil() || klid || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      try { sessionStorage.setItem('banger-prejeti', i > ted ? 'vpred' : 'zpet'); } catch (er) {}
      main.style.transition = 'transform .15s ease-in, opacity .15s ease-in'; main.style.transform = 'translateX(' + (i > ted ? -60 : 60) + 'px)'; main.style.opacity = '0';
      setTimeout(function () { location.href = a.href; }, 140);
    });
  });

  var x0 = 0, y0 = 0, dx = 0, sledovat = false, rozhodnuto = false;
  function vScrollu(el) {                     // tabulky a jiné posuvné prvky mají přejetí pro sebe
    for (; el && el !== document.body; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(el).overflowX)) return true;
      if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return true;
    }
    return false;
  }
  document.addEventListener('touchstart', function (e) {
    if (!mobil() || e.touches.length !== 1 || vScrollu(e.target)) { sledovat = false; return; }
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; sledovat = true; rozhodnuto = false;
    main.style.transition = '';
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!sledovat) return;
    var mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
    if (!rozhodnuto) {
      if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
      rozhodnuto = true;
      if (Math.abs(mx) < Math.abs(my) * 1.5) { sledovat = false; return; }   // svislý posun = normální scroll
    }
    dx = mx;
    var konec = (dx > 0 && ted === 0) || (dx < 0 && ted === odkazy.length - 1);
    if (!klid) main.style.transform = 'translateX(' + (konec ? dx * 0.15 : dx * 0.5) + 'px)';
  }, { passive: true });
  document.addEventListener('touchend', function () {
    if (!sledovat || !rozhodnuto) return;
    sledovat = false;
    var cil = dx < -70 ? ted + 1 : dx > 70 ? ted - 1 : -1;
    if (cil >= 0 && cil < odkazy.length) {
      try { sessionStorage.setItem('banger-prejeti', cil > ted ? 'vpred' : 'zpet'); } catch (e) {}
      if (!klid) { main.style.transition = 'transform .15s ease-in, opacity .15s ease-in'; main.style.transform = 'translateX(' + (cil > ted ? -60 : 60) + 'px)'; main.style.opacity = '0'; }
      setTimeout(function () { location.href = odkazy[cil].href; }, klid ? 0 : 140);
    } else {
      main.style.transition = 'transform .2s ease-out'; main.style.transform = '';
    }
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) { main.style.transition = ''; main.style.transform = ''; main.style.opacity = ''; } });
})();
