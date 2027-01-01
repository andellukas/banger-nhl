/* nove-stranky-v1.4 (kritik 3. kolo, Lukáš 31. 12. 23:05 „ať to ukazuje živě, že se to dohrálo“): živý stav na nových stránkách
   (Brankáři, Češi, Střelci, Hráči – Dnes hrají). Data bere z živé vrstvy zive.js (window.BangerZive.posledni, stejný zdroj jako úvod
   a stránka zápasu), takže karta a seznam nikdy neříkají něco jiného. Nic nestahuje samo, jen přepisuje text v prvcích s data-nzgid:
   - data-nzv="tab": hlavní karta (velké číslo + malý stav) – „2:1 / 2. tř. · 12:34“, po konci „2:1 / konec“;
   - jinak řádek seznamu – „hraje 2:1“ / „konec 2:1“; data-nzl = strana týmu řádku (a = hosté, h = domácí), skóre z jeho pohledu.
   Odehrané zápasy dostanou na řádku (data-nzrow) třídu nz-odeh (šedě); Střelci je sami řadí dolů (rozbor.js). */
(function () {
  var posl = null;
  function konec(k) { k = String(k || '').toUpperCase(); return k === 'PP' || k === 'OT' ? 'po prodl.' : k === 'SN' || k === 'SO' ? 'po nájezdech' : 'konec'; }
  function txt(e, t) { if (e && e.textContent !== t) e.textContent = t; }
  // nove-stranky-v1.6 (kritik 5. kolo): skóre s mezerami „1 : 0“ jako tabule zápasu; karta „živě · 2. tř.“; řádek „živě 1 : 0“ / „konec 3 : 2“
  var NB = '\u00a0';
  function kresli(hry) {
    var els = document.querySelectorAll('[data-nzgid]');
    for (var i = 0; i < els.length; i++) {
      var e = els[i], r = hry[e.getAttribute('data-nzgid')]; if (!r || r.stav === 'pred') continue;
      var vl = e.getAttribute('data-nzl') === 'h', sk = (vl ? r.h + NB + ':' + NB + r.a : r.a + NB + ':' + NB + r.h), zv = r.stav === 'hraje';
      if (e.getAttribute('data-nzv') === 'tab') {
        txt(e.querySelector('b'), sk);
        var s = e.querySelector('small'), tr = String(r.popis || '').split(' · ')[0];
        if (s) txt(s, zv ? 'živě' + (tr ? ' · ' + (/^Přestávka/.test(tr) ? 'přestávka' : tr) : '') : konec(r.konecTyp));
        e.classList.toggle('nz-hraje', zv);
      } else {
        txt(e, (zv ? 'živě' : konec(r.konecTyp)) + ' ' + sk);
        e.classList.toggle('nz-hraje', zv);
        var row = e.closest('[data-nzrow]'); if (row) row.classList.toggle('nz-odeh', r.stav === 'konec');
      }
    }
    // nove-stranky-v1.7 (kritik 6. kolo): Češi – „nastoupí“ → „hrají“, jakmile některý zápas večera začal
    [].forEach.call(document.querySelectorAll('[data-nzpod]'), function (p) {
      var g = p.getAttribute('data-nzpod').split(' '), zac = g.some(function (x) { return hry[x] && hry[x].stav !== 'pred'; });
      if (zac && / nastoupí /.test(p.textContent)) txt(p, p.textContent.replace(' nastoupí ', ' ' + (p.getAttribute('data-nzsl') || 'hrají') + ' '));
    });
  }
  function podleCasu() {   // bez živých dat (stará stránka, výpadek): zápas, který podle času běží, aspoň „živě“ – nikdy starý čas začátku
    var n = Date.now(), els = document.querySelectorAll('[data-nzgid][data-start]');
    for (var i = 0; i < els.length; i++) {
      var e = els[i], st = Date.parse(e.getAttribute('data-start')); if (isNaN(st) || n < st || n > st + 3 * 36e5) continue;
      if (posl && posl[e.getAttribute('data-nzgid')] && posl[e.getAttribute('data-nzgid')].stav !== 'pred') continue;
      if (e.getAttribute('data-nzv') === 'tab') { var b = e.querySelector('b'); if (b && /^\d+:\d\d$/.test(b.textContent)) { var s0 = e.querySelector('small'); txt(b, 'živě'); if (s0) txt(s0, 'právě teď'); } }
      /* nove-stranky-v1.8: řádek bez živých dat nechá čas začátku – „živě“ jen se skóre */
    }
  }
  function tik() { var z = window.BangerZive; if (z && z.posledni && z.posledni !== posl) { posl = z.posledni; try { kresli(posl); } catch (e) { } try { dispatchEvent(new Event('banger:zive')); } catch (e) { } } }
  window.BangerNsZive = { kresli: function () { if (posl) try { kresli(posl); } catch (e) { } } };   // překreslení bez události (žádná smyčka)
  setInterval(function () { tik(); podleCasu(); }, 2000);
  addEventListener('load', function () { setTimeout(function () { var z = window.BangerZive; if (z && z.nacti) z.nacti(true); }, 400); });
})();
