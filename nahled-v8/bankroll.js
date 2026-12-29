/* bankroll-v1.1 (Lukáš 29. 12. 2026 7:50): Bankroll – kolik vsadit na jeden tip, propojené s dnešními zápasy.
   Za 149 Kč (i zkušební 3 dny): částka u všech dnešních tipů. Bez předplatného: výpočet + Tip dne, ostatní tipy zamčené.
   Rozpočet a profil se ukládají jen v tomto prohlížeči (localStorage). Neslibujeme výdělek. */
(function () {
  var S = String.fromCharCode(47), API = location.origin + S + 'api' + S, K = 'banger_bankroll';
  var PROFILY = { opatrne: 0.01, stredne: 0.02, odvazne: 0.03 };
  var $ = function (s) { return document.querySelector(s); };
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function kc(n) { return Math.round(n).toLocaleString('cs-CZ') + '\u00a0Kč'; }
  function kcZn(n) { return (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(Math.round(n)).toLocaleString('cs-CZ') + '\u00a0Kč'; }
  function api(c, telo) {
    var o = telo === undefined ? { credentials: 'same-origin', cache: 'no-store' } : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(telo) };
    return fetch(API + c, o).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.ok = r.ok; return j; }); }).catch(function () { return { ok: false }; });
  }
  var st = { bank: 2000, profil: 'stredne', rezim: 'stejne', data: null, hry: {}, prem: false };
  try { var u = JSON.parse(localStorage.getItem(K) || 'null'); if (u) { st.bank = +u.bank || st.bank; st.profil = PROFILY[u.profil] ? u.profil : st.profil; st.rezim = u.rezim === 'vyhoda' ? 'vyhoda' : 'stejne'; } } catch (e) { }
  function uloz() { try { localStorage.setItem(K, JSON.stringify({ bank: st.bank, profil: st.profil, rezim: st.rezim })); } catch (e) { } }
  function jednotka() { return st.bank > 0 ? Math.max(10, Math.round(st.bank * PROFILY[st.profil] / 10) * 10) : 0; }
  // podle výhody: o kolik je kurz lepší než naše šance (p × kurz − 1) → ½, 1 nebo 1½ částky; nikdy víc
  function nasobek(p, kurz) {
    if (st.rezim !== 'vyhoda' || !p || !kurz) return 1;
    var v = p * kurz - 1; return v >= 0.08 ? 1.5 : v >= 0.03 ? 1 : 0.5;
  }
  function tipy() {
    var d = st.data; if (!d) return [];
    var ted = new Date().toISOString(), out = [];
    (d.zapasy || []).forEach(function (z) {
      if (z.homeScore != null || !(z.start > ted)) return;
      var g = st.hry[String(z.gameId)], tip = z.tip || (g && g.tip) || null;
      var zam = !tip && z.tipZamceny;
      if (!tip && !zam) return;
      var doma = tip === 'home', p = tip ? (doma ? z.pHome : 1 - z.pHome) : null, kurz = tip ? (doma ? z.decHome : z.decAway) : null;
      out.push({ z: z, tip: tip, zam: zam, p: p, kurz: kurz, tym: tip ? (doma ? z.homeShort : z.awayShort) : null });
    });
    out.sort(function (a, b) { return a.z.start < b.z.start ? -1 : 1; });
    return out;
  }
  function cas(z) { return (z.cas || '').replace('v noci ', 'v noci\u00a0'); }
  function kresli() {
    var j = jednotka();
    if (document.activeElement !== $('#brBank')) $('#brBank').value = st.bank.toLocaleString('cs-CZ');
    document.querySelectorAll('.br-pr button').forEach(function (b) { var on = b.dataset.p === st.profil; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.querySelectorAll('.br-rz button').forEach(function (b) { var on = b.dataset.r === st.rezim; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.querySelectorAll('.br-chip').forEach(function (b) { var on = +b.dataset.v === st.bank; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    if (!j) { $('#brJed').textContent = '\u2014\u00a0Kč'; $('#brJed').classList.add('nic'); $('#brJedP').textContent = 'Zadej svůj rozpočet'; $('#brTipy').textContent = ''; $('#brSoucet').hidden = true; $('#brHist').hidden = true; return; }
    $('#brJed').classList.remove('nic');
    $('#brJed').textContent = kc(j);
    var b = (st.data && st.data.bilance) || {}, dny = Math.max(1, (Date.now() - Date.parse('2026-12-06T12:00:00Z')) / 864e5);
    var mes = b.tipu ? Math.round(b.tipu / dny * 30) : 0;
    $('#brJedP').textContent = Math.round(PROFILY[st.profil] * 100) + '\u00a0% z rozpočtu' + (mes ? ' · za měsíc zhruba ' + mes + '\u00a0tipů' : '');
    // dnešní tipy
    var box = $('#brTipy'); box.textContent = ''; var t = tipy(), soucet = 0, zamcenych = 0;
    if (!t.length) box.appendChild(el('p', 'br-nic', 'Dnes zatím žádný tip. Objeví se, jakmile výpočet najde výhodný kurz.'));
    t.forEach(function (x) {
      var r = el(x.zam ? 'div' : 'a', 'br-r' + (x.zam ? ' zam' : ''));
      if (!x.zam) r.href = location.origin + S + 'zapas' + S + x.z.slug + '.html';
      var l = el('span', 'br-l');
      l.appendChild(el('b', '', x.zam ? x.z.awayShort + ' – ' + x.z.homeShort : 'Tip: ' + x.tym));
      l.appendChild(el('small', '', x.zam ? cas(x.z) + ' · tip v předplatném' : x.z.awayShort + ' – ' + x.z.homeShort + ' · ' + cas(x.z) + (x.kurz ? '\u00a0· kurz\u00a0' + String(x.kurz.toFixed(2)).replace('.', ',') : '')));
      r.appendChild(l);
      if (x.zam) {   // kritik: zámek vlevo, vpravo akce
        r.insertBefore(el('span', 'br-zm', ''), l);
        if (st.prem) r.appendChild(el('span', 'br-c br-brzy', 'tip brzy'));
        else { var od = el('a', 'br-od', 'Odemknout'); od.href = location.origin + S + 'ucet.html'; od.appendChild(el('span', 'chev')); r.appendChild(od); }
        zamcenych++; }
      else { var c = Math.round(j * nasobek(x.p, x.kurz) / 10) * 10; soucet += c; r.appendChild(el('b', 'br-c num', kc(c))); }
      box.appendChild(r);
    });
    $('#brSoucet').hidden = !soucet;
    if (soucet) $('#brSoucet').textContent = 'Dnešní tipy celkem ' + kc(soucet) + ', to je ' + Math.round(soucet / st.bank * 100) + '\u00a0% rozpočtu.';
    $('#brZamek').hidden = !zamcenych || st.prem;
    // jak by dopadly živé tipy se stejnou částkou
    if (b.tipu) {
      $('#brHist').hidden = false;
      $('#brHistV').textContent = kcZn((b.kc_na_100 || 0) / 100 * j);
      $('#brHistV').className = 'num ' + ((b.kc_na_100 || 0) >= 0 ? 'ok' : 'ko');
      $('#brHistP').textContent = 'Kdyby sis od 6. 12. dával ' + kc(j) + ' na každý náš tip. Vyšlo ' + b.vyslo + ' z ' + b.tipu + '. Je to minulost, ne slib.';
    }
  }
  document.addEventListener('DOMContentLoaded', function () {
    if (!$('#brBank')) return;
    $('#brBank').addEventListener('blur', function () { kresli(); });
    $('#brBank').addEventListener('input', function (e) {   // jen číslice, mezery po tisících (kritik 29. 12.)
      var c = String(e.target.value).replace(/\D/g, '').slice(0, 7), v = parseInt(c || '0', 10);
      e.target.value = v ? v.toLocaleString('cs-CZ') : '';
      st.bank = v; if (v > 0) uloz(); kresli();
    });
    document.querySelectorAll('.br-chip').forEach(function (b) { b.addEventListener('click', function () { st.bank = +b.dataset.v; uloz(); kresli(); }); });
    document.querySelectorAll('.br-pr button').forEach(function (b) { b.addEventListener('click', function () { st.profil = b.dataset.p; uloz(); kresli(); }); });
    document.querySelectorAll('.br-rz button').forEach(function (b) { b.addEventListener('click', function () { st.rezim = b.dataset.r; uloz(); kresli(); }); });
    var dataUrl = $('#brBank').dataset.json;
    fetch(dataUrl, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) { st.data = d; kresli(); }).catch(function () { kresli(); });
    kresli();
    api('me.php').then(function (ja) {
      if (!ja.ok || !(ja.premium || ja.vip)) return;
      st.prem = true;
      api('packs.php').then(function (p) {
        var baly = ((p && p.packs) || []).filter(function (x) { return /^goly-/.test(x.slug); });
        return Promise.all(baly.map(function (b) { return api('unlock.php', { slug: b.slug }); }));
      }).then(function (vse) {
        (vse || []).forEach(function (u) { if (u && u.ok && u.pack) (u.pack.content || []).forEach(function (g) { st.hry[String(g.gameId)] = g; }); });
        kresli();
      });
    });
  });
})();
