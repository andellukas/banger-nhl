/* zive-v1.2 (pořadník 4a-23, 14. 12. 2026): i tabule stránky zápasu (.tb s data-gid) ukazuje živé skóre, třetinu a čas – stejná výška jako čas začátku.
   zive-v1.1 (Petr + Lukáš 13. 12. 2026 21:51): průběh zápasů naživo – skóre, třetina a čas.
   Čte zive.json vedle sebe (NHL skóre, které každou 1–2 min ukládá workflow BANGER live – prohlížeč NHL přímo číst nesmí) každých 30 s
   a přepíše čas v řádcích zápasů, které se právě hrají. Řádek musí mít data-gid (id zápasu NHL).
   Když NHL neodpoví, nic se nemění – řádek ukazuje „Hraje se“ jako dřív. */
(function () {
  var SRC = (document.currentScript && document.currentScript.src) || location.href;
  var ADR = new URL('zive.json', SRC).href;
  function popis(g) {
    var pd = g.periodDescriptor || {}, c = g.clock || {};
    if (g.gameState === 'FINAL' || g.gameState === 'OFF') return 'Konec';
    if (pd.periodType === 'SO') return 'Nájezdy';
    var tr = pd.periodType === 'OT' ? 'Prodl.' : (pd.number || 1) + '. tř.';
    if (c.inIntermission) return 'Přestávka po ' + (pd.periodType === 'OT' ? 'prodl.' : (pd.number || 1) + '. tř.');
    return tr + (c.timeRemaining ? ' · ' + c.timeRemaining : '');
  }
  function kresli(hry) {
    var rady = document.querySelectorAll('[data-gid]');
    for (var i = 0; i < rady.length; i++) {
      var r = rady[i], g = hry[r.getAttribute('data-gid')];
      if (!g || ['LIVE', 'CRIT', 'FINAL', 'OFF'].indexOf(g.gameState) < 0) continue;
      var zive0 = g.gameState === 'LIVE' || g.gameState === 'CRIT';
      if (r.classList.contains('tb')) {   // zive-v1.2: tabule na stránce zápasu
        var c = r.querySelector('.tb-c'); if (!c) continue;
        if (!zive0 && c.querySelector('.skore:not(.zv)')) continue;   // dohraný zápas už má skóre ze stavby stránky
        var a0 = g.awayTeam && g.awayTeam.score != null ? g.awayTeam.score : 0, h0 = g.homeTeam && g.homeTeam.score != null ? g.homeTeam.score : 0;
        c.innerHTML = '<b class="num skore zv">' + a0 + '<i>:</i>' + h0 + '</b><small class="' + (zive0 ? 'zive' : '') + '">' + popis(g) + '</small>';
        r.classList.toggle('hraje-zive', zive0);
        continue;
      }
      var st = r.querySelector('.st'); if (!st) continue;
      var tip = st.querySelector('small.tipz, small.tipm');
      var skore = (g.awayTeam && g.awayTeam.score != null ? g.awayTeam.score : 0) + ':' + (g.homeTeam && g.homeTeam.score != null ? g.homeTeam.score : 0);
      var zive = g.gameState === 'LIVE' || g.gameState === 'CRIT';
      st.innerHTML = '<b class="num skr' + (zive ? ' zive' : '') + '">' + skore + '</b><small class="m' + (zive ? ' zive' : '') + '">' + popis(g) + '</small>';
      if (tip) st.appendChild(tip);
      r.classList.toggle('hraje-zive', zive);
    }
  }
  function nacti() {
    if (!document.querySelector('[data-gid]')) return;
    fetch(ADR + '?t=' + Date.now(), { cache: 'no-store' }).then(function (o) { return o.ok ? o.json() : null; }).then(function (d) {
      if (!d || !d.games) return;
      var hry = {}; d.games.forEach(function (g) { hry[String(g.id)] = g; });
      kresli(hry);
    }).catch(function () {});
  }
  window.BangerZive = { nacti: nacti };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', nacti); else nacti();
  setInterval(function () { if (!document.hidden) nacti(); }, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) nacti(); });
})();
