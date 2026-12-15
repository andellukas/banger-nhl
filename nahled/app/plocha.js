// BANGER vzhled v8-7.47 – JEDNA PLOCHA (Lukáš 15. 12. 2026 20:19–20:28: „jedna plocha na každé obrazovce, žádné volné místo“).
// Na mobilu končí první obrazovka vždy celým boxem (karta, panel – i se spodními rohy), nikdy načatým boxem,
// a nad spodním okrajem nezůstane díra. Panel se seznamem, ze kterého se vejde jen část, se uzavře za posledním
// celým řádkem (zbytek pokračuje jako další box pod okrajem). Volné místo jde do hlavní karty.
// Nahrazuje dřívější dorovnání jednotlivých stránek (ta se při window.BANGER_PLOCHA vypnou). Hlídá e2e/plocha.py.
(function () {
  window.BANGER_PLOCHA = 1;
  var upr = [], OKRAJ = 12, MEZ = 12;
  function nast(e, p, v) { upr.push([e, p]); e.style.setProperty(p, v, 'important'); }
  function reset() {
    upr.forEach(function (x) { x[0].style.removeProperty(x[1]); }); upr = [];
    [].forEach.call(document.querySelectorAll('.rozdel, .kon, .zac'), function (e) { e.classList.remove('rozdel', 'kon', 'zac'); });
  }
  function vyska() {
    var vh = innerHeight;
    try { var pr = document.createElement('div'); pr.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:100svh;visibility:hidden;pointer-events:none'; document.body.appendChild(pr); vh = Math.min(vh, pr.getBoundingClientRect().height || vh); pr.remove(); } catch (e) {}
    if (window.visualViewport) vh = Math.min(vh, visualViewport.height);
    return vh;
  }
  function vid(e) { var b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.height > 0 && b.width > 0 && s.display !== 'none' && s.visibility !== 'hidden'; }
  function jeBox(e) {
    var s = getComputedStyle(e); if (s.position === 'fixed' || s.position === 'sticky') return false;
    var bg = s.backgroundColor, ma = bg && bg !== 'transparent' && !/rgba\(\d+, \d+, \d+, 0\)/.test(bg);
    return ma && Math.max(parseFloat(s.borderTopLeftRadius), parseFloat(s.borderBottomLeftRadius)) >= 8 && e.getBoundingClientRect().height >= 24;
  }
  function obsahDole(root, dno) {   // nejnižší viditelný obsah nad okrajem
    var dole = 0;
    [].forEach.call(root.querySelectorAll('*'), function (e) {
      if (!vid(e)) return; var b = e.getBoundingClientRect(); if (b.top >= dno - 1 || b.bottom > dno + 1) return;
      var ma = jeBox(e) || e.tagName === 'svg' || e.tagName === 'IMG' || [].some.call(e.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
      if (ma && b.bottom > dole) dole = b.bottom;
    });
    return dole;
  }
  function blokToku(e, root) {   // nejvyšší předek uvnitř toku stránky, kterému jde dát margin (sekce i s nadpisem)
    var x = e;
    while (x.parentElement && x.parentElement !== root && !x.parentElement.matches('[role=tabpanel], .starsi') && x.parentElement.firstElementChild === x) x = x.parentElement;
    if (x.previousElementSibling && vid(x.previousElementSibling) && x.previousElementSibling.matches('.sek-h, .sec-h, h2, h3')) x = x.previousElementSibling;   // nadpis nezůstane dole sám
    return x;
  }
  function posun(e, cil) { for (var k = 0; k < 3; k++) { var d = cil - e.getBoundingClientRect().top; if (d <= 0.5) return; nast(e, 'margin-top', ((parseFloat(getComputedStyle(e).marginTop) || 0) + d) + 'px'); } }
  function hlavni(root, dno) {
    var sel = ['.tip', '.blok', '.hk', '#hero .hero', '.hk8', '.karta'];
    for (var i = 0; i < sel.length; i++) { var k = [].filter.call(root.querySelectorAll(sel[i]), function (e) { return vid(e) && jeBox(e) && e.getBoundingClientRect().bottom <= dno; })[0]; if (k) return k; }
    return null;
  }
  function rozdel(k, extra) {   // volné místo do hlavní karty: nejdřív kolem řádku šancí / nad spodní řádek, zbytek rovnoměrně mezi bloky
    if (!k || Math.abs(extra) <= 0.5) return;
    var tab = k.querySelector(':scope > .tab, :scope > .tab8'), dol = k.querySelector(':scope > .kurz, :scope > .hk-r, :scope > .hk8-r');
    if (tab) { var t = extra > 0 ? Math.min(extra, 120) : Math.max(extra, -(parseFloat(getComputedStyle(tab).marginBottom) || 0) * 2); nast(tab, 'margin-top', (parseFloat(getComputedStyle(tab).marginTop) + t / 2) + 'px'); nast(tab, 'margin-bottom', (parseFloat(getComputedStyle(tab).marginBottom) + t / 2) + 'px'); extra -= t; }
    else if (dol) { var d = extra > 0 ? Math.min(extra, 56) : extra; nast(dol, 'margin-top', (parseFloat(getComputedStyle(dol).marginTop) + d) + 'px'); extra -= d; }
    if (Math.abs(extra) <= 0.5) return;
    var deti = [].filter.call(k.children, vid); if (deti.length < 2) { nast(k, 'padding-top', (parseFloat(getComputedStyle(k).paddingTop) + extra / 2) + 'px'); nast(k, 'padding-bottom', (parseFloat(getComputedStyle(k).paddingBottom) + extra / 2) + 'px'); return; }
    var kus = extra / (deti.length - 1);
    deti.slice(1).forEach(function (c) { nast(c, 'margin-top', (parseFloat(getComputedStyle(c).marginTop) + kus) + 'px'); });
  }
  function fit() {
    reset();
    if (innerWidth >= 720 || scrollY > 40) return;
    var root = [].filter.call(document.querySelectorAll('main'), vid)[0]; if (!root) return;
    var vh = vyska(), lis = document.querySelector('.tabbar'); if (lis && getComputedStyle(lis).display !== 'none') vh = Math.min(vh, lis.getBoundingClientRect().top);   // appka: nad spodní lištou
    var dno = vh - OKRAJ;
    var hotovo = false;
    for (var krok = 0; krok < 8; krok++) {
      var boxy = [].filter.call(root.querySelectorAll('*'), function (e) { return vid(e) && jeBox(e); });
      var cut = boxy.filter(function (e) { var b = e.getBoundingClientRect(); return b.top < vh - 1 && b.bottom > vh + 1; });
      cut = cut.filter(function (e) { return !cut.some(function (o) { return o !== e && o.contains(e); }); })[0];
      var k = hlavni(root, vh);
      if (!cut) {   // nadpis sekce, jejíž box je celý pod okrajem, nesmí zůstat dole sám
        var sir = [].filter.call(root.querySelectorAll('.sek-h, .sec-h'), function (h) { if (!vid(h)) return false; var b = h.getBoundingClientRect(); if (b.top >= vh - 1) return false;
          var n = h.nextElementSibling; return n && vid(n) && n.getBoundingClientRect().top >= vh - 1; })[0];   // i napůl useknutý nadpis
        if (sir) { posun(sir, vh + MEZ); continue; }
      }
      if (!cut) {   // obrazovka končí celým boxem – doplnit díru do hlavní karty
        var dalsi = boxy.some(function (e) { return e.getBoundingClientRect().top >= vh - 1; });
        if (dalsi && k) { var kon = root.querySelector('.rozdel > .kon');
          var cile = boxy.filter(function (e) { var b = e.getBoundingClientRect(); if (!e.matches('.karta, .hero, .hk8, .gar8, .vcera, .offer') || b.height < 80 || b.bottom > vh || boxy.some(function (o) { return o !== e && o.contains(e); })) return false;
            var d = [].filter.call(e.children, vid); return !(d.length >= 3 && d.every(function (r, i) { return i === 0 || Math.abs(r.getBoundingClientRect().top - d[i - 1].getBoundingClientRect().bottom) <= 1; })); });   // karty (ne seznamy řádků)
          if (cile.indexOf(k) < 0) cile.unshift(k);
          for (var j = 0; j < 6; j++) { var dz = dno - (kon ? kon.getBoundingClientRect().bottom : obsahDole(root, vh)); if (Math.abs(dz) <= 0.5) break;
            if (dz > 0) cile.forEach(function (c) { rozdel(c, dz / cile.length); }); else rozdel(k, dz); } }   // volné místo rovnoměrně do všech karet na ploše   // přeměřit a doplnit (okraje se slévají); i ubrat, když to přeteče
        if (hotovo) return; hotovo = true; continue;   // po doplnění ještě jednou zkontrolovat, že se nic nenačalo
      }
      var rady = [].filter.call(cut.children, vid), posl = -1;
      for (var i = 0; i < rady.length; i++) if (rady[i].getBoundingClientRect().bottom <= dno) posl = i;
      var ct = cut.getBoundingClientRect().top, prvni = !boxy.some(function (e) { return e !== cut && !cut.contains(e) && !e.contains(cut) && e.getBoundingClientRect().bottom <= ct + 1; });
      while (prvni && posl > 0 && rady[posl].matches('.sek-h, h2, h3, .tip-k')) posl--;   // hlavní (první) box: rozdělit za posledním celým blokem, nikdy ho celý neposouvat
      if (prvni && (posl < 0 || posl >= rady.length - 1)) return;
      var tesne = rady.every(function (r, i) { return i === 0 || Math.abs(r.getBoundingClientRect().top - rady[i - 1].getBoundingClientRect().bottom) <= 1; });   // dělit jde jen seznam řádků těsně pod sebou (jinak by vznikly pruhy)
      if (tesne && rady.length > 1 && posl >= 0 && posl < rady.length - 1 && !rady[posl].matches('.sek-h, h2, h3') && rady[posl].getBoundingClientRect().top >= cut.getBoundingClientRect().top) {
        cut.classList.add('rozdel'); rady[posl].classList.add('kon'); rady[posl + 1].classList.add('zac');   // panel se uzavře za posledním celým řádkem
        posun(rady[posl + 1], vh + MEZ);
      } else {
        if (k && (cut === k || cut.contains(k) || k.contains(cut))) return;   // hlavní karta se nedělí
        posun(blokToku(cut, root), vh + MEZ);   // celý box (i s nadpisem) pod okraj
      }
    }
  }
  window.BANGER_PLOCHA_FIT = fit;   // pro kontrolu (e2e/plocha.py)
  var t = null;
  function pozdeji() { clearTimeout(t); t = setTimeout(fit, 30); }
  addEventListener('load', fit); addEventListener('resize', pozdeji); addEventListener('banger:panel', pozdeji);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  addEventListener('hashchange', pozdeji); document.addEventListener('click', function () { setTimeout(fit, 60); }, true);
  document.addEventListener('DOMContentLoaded', function () { [].forEach.call(document.querySelectorAll('[role=tab], .seg button'), function (b) { b.addEventListener('click', pozdeji); }); });
})();
