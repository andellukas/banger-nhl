/* bankroll-v2.0 (Lukáš 29. 12. 13:36: „amatéřina“): nahoře rovnou dnešní tipy s částkou, jediná volba Opatrně/Středně/Odvážněji.
   bankroll-v1.1 (Lukáš 29. 12. 2026 7:50): Bankroll – kolik vsadit na jeden tip, propojené s dnešními zápasy.
   Za 249 Kč (i zkušební 3 dny): částka u všech dnešních tipů. Bez předplatného: výpočet + Tip dne, ostatní tipy zamčené.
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
  var st = { bank: 2000, profil: 'stredne', rezim: 'stejne', data: null, hry: {}, prem: false, sim: 'stejne' };
  try { var u = JSON.parse(localStorage.getItem(K) || 'null'); if (u) { st.bank = +u.bank || st.bank; st.profil = PROFILY[u.profil] ? u.profil : st.profil;  } } catch (e) { }
  function uloz() { try { localStorage.setItem(K, JSON.stringify({ bank: st.bank, profil: st.profil, rezim: st.rezim })); } catch (e) { } }
  var MIN = 500, MAX = 1000000;   // v8-29.0 (kritik): nejmenší sázka u sázkovek je 10 Kč → rozpočet aspoň 500 Kč
  function jednotka() { return st.bank >= MIN ? Math.round(st.bank * PROFILY[st.profil] / 10) * 10 : 0; }
  // podle výhody: o kolik je kurz lepší než naše šance (p × kurz − 1) → ½, 1 nebo 1½ částky; nikdy víc
  function nasobek(p, kurz) {
    if (st.rezim !== 'vyhoda' || !p || !kurz) return 1;
    var v = p * kurz - 1; return v >= 0.08 ? 1.5 : v >= 0.03 ? 1 : 0.5;
  }
  function tipy() {
    var d = st.data; if (!d) return [];
    var ted = new Date().toISOString(), out = [];
    var den = ((d.zapasy || []).filter(function (z) { return z.homeScore == null && z.start > ted; })[0] || {}).gameDate;   // bankroll-v2.3 (kritik): jen dnešní večer, zítřek ne
    (d.zapasy || []).forEach(function (z) {
      if (z.homeScore != null || !(z.start > ted) || (den && z.gameDate !== den)) return;
      var g = st.hry[String(z.gameId)], tip = z.tip || (g && g.tip) || null;
      if (!tip && String(z.gameId) === String(d.tipDne || '') && d.tipDneTym) tip = d.tipDneTym === z.homeShort || d.tipDneTym === z.home ? 'home' : 'away';   // bankroll-v3.1: Tip dne je veřejný – nikdy „tip doplníme“
      var zam = !tip && z.tipZamceny;
      if (!tip && !zam) return;
      var doma = tip === 'home', p = tip ? (doma ? z.pHome : 1 - z.pHome) : null, kurz = tip ? (doma ? z.decHome : z.decAway) : null;
      out.push({ z: z, tip: tip, zam: zam, p: p, kurz: kurz, tym: tip ? (doma ? z.homeShort : z.awayShort) : null });
    });
    var td = String(d.tipDne || '');   // bankroll-v2.2 (kritik): Tip dne vždy první
    out.sort(function (a, b) { var A = String(a.z.gameId) === td, B = String(b.z.gameId) === td; if (A !== B) return A ? -1 : 1; return a.z.start < b.z.start ? -1 : 1; });
    return out;
  }
  function cas(z) { return (z.cas || '').replace(/^v noci /, ''); }
  function kurzT(k) { return k ? 'kurz\u00a0' + String(k.toFixed(2)).replace('.', ',') : ''; }
  function radek(x, j) {
    var r = el(x.zam ? 'div' : 'a', 'br-r' + (x.zam ? ' zam' : ''));
    if (!x.zam) r.href = location.origin + S + 'zapas' + S + x.z.slug + '.html';
    var l = el('span', 'br-l'), doma = x.tip === 'home';
    if (x.zam) { if (!st.prem) r.appendChild(el('span', 'br-zm', '')); l.appendChild(el('b', '', x.z.awayShort + ' – ' + x.z.homeShort)); l.appendChild(el('small', '', cas(x.z) + (st.prem ? ' · tip doplníme před zápasem' : ' · tip v předplatném'))); }
    else { l.appendChild(el('b', '', x.tym)); l.appendChild(el('small', '', 'vs ' + (doma ? x.z.awayShort : x.z.homeShort) + ' · ' + cas(x.z) + (x.kurz ? '\u00a0· ' + kurzT(x.kurz) : ''))); }
    r.appendChild(l);
    if (x.zam) {
      if (!st.prem) { var od = el('a', 'br-od', ''); od.setAttribute('aria-label', 'Odemknout tip'); od.href = location.origin + S + 'ucet.html'; od.appendChild(el('span', 'chev')); r.appendChild(od); }   // bankroll-v2.7: předplatitel bez zdvojeného popisku
      return [r, 0];
    }
    var c = Math.round(j * nasobek(x.p, x.kurz) / 10) * 10; r.appendChild(el('b', 'br-c num' + (j ? '' : ' nic'), j ? kc(c) : '\u2014\u00a0Kč')); return [r, c];
  }
  // v8-29.0: řádky tipů dorovnají první obrazovku (každý nejvýš +16 px), aby karta končila u spodního okraje bez díry
  function dorovnej() { if (document.documentElement.classList.contains('v9')) return;
    var k = $('.br-k'), rr = document.querySelectorAll('#brTipy .br-r'); if (!k) return;
    rr.forEach(function (r) { r.style.minHeight = ''; });
    if (!rr.length || innerWidth > 700) return;
    var vol = innerHeight - k.getBoundingClientRect().bottom - window.scrollY - 16;
    if (vol <= 0 || vol > rr.length * 16 + 24) return;
    var add = Math.min(16, vol / rr.length);
    rr.forEach(function (r) { r.style.minHeight = (r.getBoundingClientRect().height + add) + 'px'; });
  }
  function kresli() {
    var j = jednotka(), inp = $('#brBank');
    if (document.activeElement !== inp) inp.value = st.bank ? st.bank.toLocaleString('cs-CZ') : '';
    document.querySelectorAll('.br-pr button[data-p]').forEach(function (b) { var on = b.dataset.p === st.profil; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    var box = $('#brTipy'), box2 = $('#brTipy2'); box.textContent = ''; box2.textContent = '';
    var t = tipy(), soucet = 0, zamcenych = 0;
    $('#brJedP').textContent = j ? (st.bank >= MAX ? 'nejvýš 1 000 000 Kč · ' : '') + kc(j) + ' na tip · ' + Math.round(PROFILY[st.profil] * 100) + '\u00a0%' : (st.bank ? 'rozpočet aspoň 500 Kč' : 'zadej rozpočet');
    $('#brJedP').classList.toggle('pozor', !j);
    if (!t.length) box.appendChild(el('p', 'br-nic', st.data ? 'Dnes zatím žádný tip. Objeví se, jakmile výpočet najde výhodný kurz.' : 'Načítám dnešní tipy…'));
    t.forEach(function (x) { var v = radek(x, j); soucet += v[1]; if (x.zam) zamcenych++; box.appendChild(v[0]); });
    var n = t.filter(function (x) { return !x.zam; }).length;
    var dh = $('#brDenH'); if (dh && t.length) { var dd = t[0].z.gameDate, dn = (st.data && st.data.zapasy || []).filter(function (z) { return z.homeScore == null; }).map(function (z) { return z.gameDate; }).sort()[0]; dh.textContent = dd && dn && dd > dn ? 'Zítra nejvýš' : 'Dnes nejvýš'; }   // bankroll-v2.8 (kritik 18. kolo): nadpis podle dne tipů   // bankroll-v2.2: součet jen za tipy s částkou
    $('#brSoucet').hidden = n < 2 || !t.some(function (x) { return !x.zam; });
    $('#brSoucet').textContent = '';
    $('#brSoucet').appendChild(el('span', '', n > 1 ? 'Celkem ' + n + '\u00a0' + (n < 5 ? 'tipy' : 'tipů') : 'Celkem dnes'));   // bankroll-v2.4 (kritik 4. kolo): na jeden řádek
    $('#brSoucet').appendChild(el('b', 'num', j ? kc(soucet) + ' · ' + Math.round(soucet / st.bank * 100) + '\u00a0%' : '\u2014\u00a0Kč'));
    $('#brZamek').hidden = !zamcenych || st.prem;
    // přesunout tipy, které se do první obrazovky nevejdou, pod kartu (Další dnešní tipy)
    var k = $('.br-k'), rr = [].slice.call(box.querySelectorAll('.br-r'));
    rr.forEach(function (r) { r.style.minHeight = ''; });
    while (rr.length > 5) box2.insertBefore(rr.pop(), box2.firstChild);   // v9: v kartě nejvýš 5 tipů, další pod ní
    var dal = box2.children.length;
    $('#brDalsi').hidden = !dal;
    var so = $('#brSoucet'), dk = $('#brDalsi');   // bankroll-v2.5 (kritik 6. kolo): součet až pod všemi tipy
    if (dal && so && dk && so.parentNode !== dk) dk.appendChild(so); else if (!dal && so && k && so.parentNode !== k) k.appendChild(so); $('#brDalsiN').textContent = dal ? dal + '\u00a0' + (dal === 1 ? 'tip' : dal < 5 ? 'tipy' : 'tipů') : '';
    var sl = $('#brSoucet span');    // bankroll-v2.3 (kritik 3. kolo)
    // bankroll-v3.3 (Lukáš 30. 12. 16:28: má to být vzdělávací systém – kritik učitel/žák): hlavní je propad a série proher, ne zisk;
    // přepínač „Po prohře dvakrát víc“ ukáže na stejných tipech, co udělá honění ztrát; pod 500 Kč žádný výsledek (dřív ukázal +486 Kč za sázku celé stovky).
    // Petr 30. 12. 16:10: výsledky s doporučenou částkou, ne vždy po 100 Kč. Minulost, ne slib.
    var ht = st.hist || [];
    if (ht.length) {
      $('#brHist').hidden = false;
      var pod = !j, pct = Math.round(PROFILY[st.profil] * 100);
      document.querySelectorAll('.br-sim button').forEach(function (x) { var on = x.dataset.s === st.sim; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      function prubeh(honit) {   // vrací body vývoje, výsledek, propad, sérii; honit = po prohře dvojnásobek, po výhře zpět na základ
        var bank = st.bank, cum = 0, max = 0, dd = 0, ser = 0, s2 = 0, sazka = j, body = [0], ok = 0, kraj = false;
        ht.forEach(function (x) {
          if (kraj) { body.push(cum); return; }
          var s = honit ? Math.min(sazka, bank + cum) : j; if (s <= 0) { kraj = true; body.push(cum); return; }
          var v = x.profit > 0 ? s * x.profit : -s; cum += v; if (cum > max) max = cum; if (cum - max < dd) dd = cum - max; body.push(cum);
          if (x.profit > 0) { ok++; s2 = 0; sazka = j; } else { s2++; if (s2 > ser) ser = s2; sazka = sazka * 2; }
          if (bank + cum <= 0) kraj = true;
        });
        return { body: body, cum: cum, dd: dd, ser: ser, ok: ok, kraj: kraj };
      }
      var A = pod ? null : prubeh(false), B = pod ? null : prubeh(true), P = st.sim === 'honit' ? B : A;
      $('#brHistK').textContent = pod ? 'Zadej rozpočet aspoň 500 Kč' : st.sim === 'honit' ? 'Začneš na ' + kc(j) + ' a po každé prohře zdvojíš' : 'Kdybys sázel ' + kc(j) + ' na každý náš tip (' + pct + '\u00a0% rozpočtu)';
      $('#brHistD').textContent = pod ? '—' : (P.dd < 0 ? kcZn(P.dd) + ' · ' + Math.min(100, Math.round(-P.dd / st.bank * 100)) + '\u00a0%' : '0 Kč');   // bankroll-v3.4: nikdy přes 100 %
      $('#brHistSer').textContent = pod ? '—' : String(A.ser);
      $('#brHistV').textContent = pod ? '—' : kcZn(P.cum); $('#brHistV').className = 'num ' + (pod ? '' : P.cum >= 0 ? 'ok' : 'ko');
      $('#brHistR').textContent = pod ? '—' : kc(st.bank) + ' → ' + kc(Math.max(0, st.bank + P.cum));
      var mes = {}; if (!pod && st.sim !== 'honit') ht.forEach(function (x) { var m = x.gameDate.slice(0, 7); mes[m] = (mes[m] || 0) + (x.profit > 0 ? j * x.profit : -j); });
      var bm = $('#brMes'); bm.textContent = '';
      var MN = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
      if (Object.keys(mes).length > 1) Object.keys(mes).sort().reverse().forEach(function (m) { var r = el('div', 'br-h-r'); var nm = MN[+m.slice(5, 7) - 1]; r.appendChild(el('span', '', nm.charAt(0).toUpperCase() + nm.slice(1) + ' ' + m.slice(0, 4)));
        r.appendChild(el('b', 'num ' + (mes[m] >= 0 ? 'ok' : 'ko'), kcZn(mes[m]))); bm.appendChild(r); });
      var vyd = Math.floor(0.5 / PROFILY[st.profil]);
      $('#brHistP').textContent = pod ? 'Při 2 % by to bylo pod 10 Kč na tip – to sázkovka nevezme. Do té doby sleduj Tip dne zdarma.'
        : st.sim === 'honit'
          ? (B.kraj ? 'Zdvojování po prohře by rozpočet úplně vyčerpalo. Stejná částka by ho udržela.' : 'Zdvojování po prohře: propad ' + kcZn(B.dd) + ' místo ' + kcZn(A.dd) + '. Jedna delší série proher a rozpočet je pryč. Proto pravidlo 3.')
          : 'Polovinu rozpočtu bys se stylem „' + ({ opatrne: 'Opatrně', stredne: 'Středně', odvazne: 'Odvážněji' })[st.profil] + '“ ztratil až po ' + vyd + ' prohrách za sebou. Vyšlo ' + A.ok + '\u00a0z\u00a0' + ht.length + ' tipů za necelý měsíc – na posouzení málo. Minulost, ne slib.';
      var g = $('#brGraf'); g.textContent = ''; g.hidden = pod;
      if (!pod && A.body.length > 2) {   // vývoj rozpočtu: zelená stejná částka, červená zdvojování (jen když je zapnuté), nula přerušovaně
        var W = 300, Hh = 72, all = A.body.concat(st.sim === 'honit' ? B.body : []), mn = Math.min.apply(null, all.concat([0])), mx = Math.max.apply(null, all.concat([0])), rg = (mx - mn) || 1;
        var Y = function (v) { return (Hh - 4 - (v - mn) / rg * (Hh - 8)).toFixed(1); };
        var cara = function (body, barva, sila) { return '<polyline points="' + body.map(function (v, i) { return (i / (body.length - 1) * W).toFixed(1) + ',' + Y(v); }).join(' ') + '" fill="none" stroke="' + barva + '" stroke-width="' + sila + '" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>'; };
        g.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + Hh + '" preserveAspectRatio="none"><line x1="0" x2="' + W + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="rgba(255,255,255,.18)" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>' + (st.sim === 'honit' ? cara(B.body, '#ff6b72', 2) + cara(A.body, 'rgba(50,209,122,.55)', 1.5) : cara(A.body, '#32d17a', 2)) + '</svg>';
      }
    }
    dorovnej();
  }
  document.addEventListener('DOMContentLoaded', function () {
    if (!$('#brBank')) return;
    $('#brBank').addEventListener('blur', function () { kresli(); });
    $('#brBank').addEventListener('input', function (e) {   // jen číslice, mezery po tisících (kritik 29. 12.)
      var c = String(e.target.value).replace(/\D/g, '').slice(0, 7), v = Math.min(MAX, parseInt(c || '0', 10));
      e.target.value = v ? v.toLocaleString('cs-CZ') : '';
      st.bank = v; if (v > 0) uloz(); kresli();
    });
    document.querySelectorAll('.br-pr button[data-p]').forEach(function (b) { b.addEventListener('click', function () { st.profil = b.dataset.p; uloz(); kresli(); }); });
    document.querySelectorAll('.br-sim button').forEach(function (b) { b.addEventListener('click', function () { st.sim = b.dataset.s; kresli(); }); });
    document.querySelectorAll('.br-kv button').forEach(function (b) { b.addEventListener('click', function () {   // bankroll-v3.3: mini-kvíz
      var o = b.closest('.br-kviz').querySelector('.br-kv-o'), ok = b.dataset.ok === '1';
      b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('ok', x.dataset.ok === '1'); x.classList.toggle('ko', x === b && !ok); });
      o.hidden = false; o.textContent = ok ? 'Správně. Stejná částka je celý trik – série proher je normální a výhoda se ukáže až na desítkách tipů.' : 'Tohle je honění ztráty. Při sérii proher rozpočet zmizí rychleji, než přijde výhra. Správně: stejná částka jako vždycky.';
    }); });
    var dataUrl = $('#brBank').dataset.json;
    fetch(dataUrl, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) { st.data = d; kresli(); }).catch(function () { kresli(); });
    fetch(dataUrl.replace('dnes.json', 'tipy.json'), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {   // bankroll-v3.2: skutečné tipy od 6. 12.
      st.hist = ((d && d.tipy) || []).filter(function (x) { return x.tip && x.profit != null && x.gameDate >= '2026-12-06'; }).sort(function (a, c) { return a.start < c.start ? -1 : 1; }); kresli(); }).catch(function () { });
    kresli(); addEventListener('resize', function () { clearTimeout(st.rt); st.rt = setTimeout(kresli, 150); });
    api('me.php').then(function (ja) {
      if (!ja.ok || !(ja.premium || ja.vip)) return;
      st.prem = true;
      if (ja.premium_until && $('#brPod')) $('#brPod').textContent = 'Kolik nejvýš vsadit na dnešní tip.';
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
