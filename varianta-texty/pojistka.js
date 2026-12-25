// BANGER vzhled v8-5.5 – pojistka první obrazovky (všechny stránky, i zápasy).
// Načítá se až po prejeti.js, takže běží po jeho dorovnání (stejné události, pozdější registrace).
(function () {
  var main = document.querySelector('main'); if (!main) return;
  // v8-5.5 (Lukáš 13. 12.: „první obrazovka elegantně“): pojistka – žádný řádek nesmí být useknutý spodním okrajem.
  // Useknutý řádek se i se svým blokem přesune celý pod okraj (dole zůstane klidná mezera, nikdy půlka textu).
  var poj = [], MAXP = 40;   // v8-5.6 (Lukáš 10:21): posun nejvýš o 40 px – nikdy díra přes půl obrazovky
  function listy() {
    var vh = innerHeight, out = null;
    [].some.call(document.querySelectorAll('main *'), function (e) {
      var b = e.getBoundingClientRect(); if (b.height <= 0 || b.height > 140 || b.bottom <= vh + 1 || b.top >= vh - 1) return false;
      var st = getComputedStyle(e); if (st.visibility === 'hidden' || st.display === 'none') return false;
      var list = e.tagName === 'svg' || e.tagName === 'IMG' || [].some.call(e.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
      if (list) out = e; return list;
    });
    return out;
  }
  function posun(el, cil) {   // posune el tak, aby začínal na „cil“ (okraje se v CSS slévají, proto přeměřit a doplnit)
    if (!el.dataset.mt0) { el.dataset.mt0 = el.style.marginTop || ' '; poj.push(el); }
    for (var k = 0; k < 3; k++) {
      var d = cil - el.getBoundingClientRect().top; if (d <= 0.5) return;
      el.style.marginTop = (parseFloat(getComputedStyle(el).marginTop) || 0) + d + 'px';
    }
  }
  function pojistka() {
    if (window.BANGER_P2) return;   // v8-8.1: dorovnává plocha2.js
    poj.forEach(function (e) { e.style.marginTop = (e.dataset.mt0 || '').trim(); delete e.dataset.mt0; }); poj = [];
    if (innerWidth >= 720 || scrollY > 40) return;
    var vh = innerHeight;
    for (var i = 0; i < 4; i++) {
      var l = listy(); if (!l) break;
      var cil = null, a = l;
      while (a && a !== main) { var g = vh - a.getBoundingClientRect().top; if (g <= MAXP) cil = a; else break; a = a.parentElement; }
      if (!cil) break;   // useknutý kus je moc vysoký – nic nepřesouvat
      var pred = cil.previousElementSibling;   // nadpis nesmí zůstat sám nad mezerou
      if (pred && pred.matches('h2, h3, .sek-h') && vh - pred.getBoundingClientRect().top <= MAXP) cil = pred;
      posun(cil, vh + 2);
    }
    // karta (panel s pozadím), ze které nad okrajem kouká jen kousek, jde celá pod okraj – žádný useknutý panel
    for (var j = 0; j < 3; j++) {
      var karta = null;
      [].some.call(document.querySelectorAll('main *'), function (e) {
        var b = e.getBoundingClientRect(); if (b.top >= vh - 1 || b.bottom <= vh + 1 || b.height < 40) return false;
        var st = getComputedStyle(e); if (st.backgroundColor === 'rgba(0, 0, 0, 0)' || st.backgroundColor === 'transparent' || parseFloat(st.borderTopLeftRadius) < 4) return false;
        if (vh - b.top > MAXP) return false;   // velká karta, ze které je vidět hodně: pokračuje dál (řádky jsou celé)
        karta = e; return true;
      });
      if (!karta) break;
      var pk = karta.previousElementSibling, sek = karta.parentElement;
      if (pk && pk.matches('.sek-h, h2') && vh - pk.getBoundingClientRect().top <= MAXP) karta = pk;
      else if (!pk && sek && sek.matches('section') && sek.firstElementChild === karta) karta = sek;
      posun(karta, vh + 2);
    }
    // nadpis sekce nesmí zůstat dole sám, když pod ním z obsahu není nic vidět
    [].forEach.call(document.querySelectorAll('main .sek-h, main > h2, main > section > h2'), function (blok) {
      var b = blok.getBoundingClientRect(), dal = blok.nextElementSibling;
      if (!dal || b.top >= vh || b.bottom > vh) return;
      if (dal.getBoundingClientRect().top + 32 <= vh) return;
      if (vh - b.top > MAXP) return;
      posun(blok, vh + 2);
    });
  }
  addEventListener('load', pojistka); addEventListener('resize', pojistka); addEventListener('banger:panel', pojistka);
  if (document.fonts) document.fonts.ready.then(function () { setTimeout(pojistka, 0); });
})();
