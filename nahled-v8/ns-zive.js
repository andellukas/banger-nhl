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
  function kresli(hry) {
    var els = document.querySelectorAll('[data-nzgid]');
    for (var i = 0; i < els.length; i++) {
      var e = els[i], r = hry[e.getAttribute('data-nzgid')]; if (!r || r.stav === 'pred') continue;
      var vl = e.getAttribute('data-nzl') === 'h', sk = vl ? r.h + ':' + r.a : r.a + ':' + r.h;
      if (e.getAttribute('data-nzv') === 'tab') {
        txt(e.querySelector('b'), sk);
        var s = e.querySelector('small'); if (s) txt(s, r.stav === 'hraje' ? (r.popis || 'hraje se') : konec(r.konecTyp));
        e.classList.toggle('nz-hraje', r.stav === 'hraje');
      } else {
        txt(e, r.stav === 'hraje' ? 'hraje ' + sk : konec(r.konecTyp) + ' ' + sk);
        e.classList.toggle('nz-hraje', r.stav === 'hraje');
        var row = e.closest('[data-nzrow]'); if (row) row.classList.toggle('nz-odeh', r.stav === 'konec');
      }
    }
  }
  function tik() { var z = window.BangerZive; if (z && z.posledni && z.posledni !== posl) { posl = z.posledni; try { kresli(posl); } catch (e) { } try { dispatchEvent(new Event('banger:zive')); } catch (e) { } } }
  window.BangerNsZive = { kresli: function () { if (posl) try { kresli(posl); } catch (e) { } } };   // překreslení bez události (žádná smyčka)
  setInterval(tik, 2000);
  addEventListener('load', function () { setTimeout(function () { var z = window.BangerZive; if (z && z.nacti) z.nacti(true); }, 400); });
})();
