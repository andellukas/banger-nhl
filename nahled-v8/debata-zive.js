/* debata-zive-v1.5 (Lukáš 27. 12. 11:50: další robot začne psát hned, jak předchozí odešle – žádná pauza mezi zprávami; psaní zůstává pomalejší z v1.4); v1.4 (Lukáš 27. 12. 11:34: roboti o kousek pomaleji); v1.3 (roboti čekají v řadě tlumeně, žádná prázdná díra); v1.2 (Lukáš 24. 12. 2026 15:42: „v okénku se musí něco dít, ne statické“): roboti píšou jeden po druhém jako v chatu.
   Text všech hlasů je v HTML od začátku (vyhledávače i bez JavaScriptu); skript ho schová a postupně „napíše“.
   v1.2 (kritik): karta si drží svoji konečnou výšku (nic pod ní neskáče), řádek s cenou je vidět od začátku dole,
   „píše“ s třemi tečkami je skutečný text v řádku. Bez animací (prefers-reduced-motion) je hned vidět všechno. */
(function () {
  var klid = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function prehraj(k) {
    if (klid || k.dataset.hrano) return; k.dataset.hrano = '1';
    var rr = [].slice.call(k.querySelectorAll('.db-r'));
    if (!rr.length) return;
    rr.forEach(function (r) { r.classList.add('db-ceka'); });
    var i = 0;
    function dalsi() {
      if (i >= rr.length) return;
      var r = rr[i++], t = r.querySelector('.db-t'), p = t && t.querySelector('p'), n = p ? p.textContent.length : 40;
      var ps = document.createElement('p'); ps.className = 'db-pt'; ps.textContent = 'píše';
      var tt = document.createElement('span'); tt.className = 'db-tecky'; tt.setAttribute('aria-hidden', 'true');
      for (var j = 0; j < 3; j++) tt.appendChild(document.createElement('i'));
      ps.appendChild(tt);
      r.classList.remove('db-ceka'); r.classList.add('db-pise'); if (t) t.appendChild(ps);
      setTimeout(function () { if (ps.parentNode) ps.parentNode.removeChild(ps); r.classList.remove('db-pise'); r.classList.add('db-ok'); dalsi(); },
                 Math.min(3000, 900 + n * 18));
    }
    dalsi();
  }
  function hlidej(k) {
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (ee) { ee.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); prehraj(k); } }); }, { threshold: 0.35 });
    io.observe(k);
  }
  window.bangerDebata = function (k) { delete k.dataset.hrano; hlidej(k); };
  [].forEach.call(document.querySelectorAll('.deb-live'), hlidej);
})();
