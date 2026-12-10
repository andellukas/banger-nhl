/* BANGER – chování jako aplikace na mobilu (web-gen-v3.8–v4.0, Lukáš 10. 12. 2026)
   1) První obrazovka úvodu končí přesně na spodním okraji displeje (žádný useknutý řádek), další obsah až po posunutí.
   2) Přejetí prstem doleva/doprava přepne na další/předchozí záložku menu, obsah jede s prstem.
   Jen mobil (do 719 px), bez knihoven; respektuje „omezit pohyb“. */
(function () {
  var mobil = function () { return window.matchMedia('(max-width:719px)').matches; };
  var klid = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- 1) první obrazovka ----------
  function dorovnej() {
    var hero = document.querySelector('main .hero'), vcera = document.querySelector('main .vcera.jen-mob');
    [hero, vcera].forEach(function (e) { if (e) e.style.marginTop = ''; });
    var dalsi = document.querySelector('main .legenda');
    if (dalsi) dalsi.style.marginTop = '';
    if (!mobil() || !hero || !vcera || window.scrollY > 40) return;   // jen úvod (má řádek Včera), podstránky nechat přirozeně
    var vh = window.innerHeight, konec = vcera || hero;
    var dole = konec.getBoundingClientRect().bottom + window.scrollY;
    if (vcera && dole > vh - 8) {            // „Včera“ se nevejde celé → celé až pod okraj
      vcera.style.marginTop = Math.max(0, vh - (hero.getBoundingClientRect().bottom + window.scrollY)) + 24 + 'px';
      return;
    }
    var volno = vh - dole - 12;               // místo, které zbývá do spodního okraje
    if (dalsi) dalsi.style.marginTop = Math.max(40, vh - dole + 24) + 'px';   // další obsah vždy až pod okrajem
    if (volno <= 0) return;
    hero.style.marginTop = (parseFloat(getComputedStyle(hero).marginTop) + volno / 2) + 'px';
    if (vcera) vcera.style.marginTop = (parseFloat(getComputedStyle(vcera).marginTop) + volno / 2) + 'px';
    if (dalsi) dalsi.style.marginTop = '40px';
  }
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
      if (./^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return true;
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
