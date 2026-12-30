/* bankroll-v4.0 / jak-sazet-v1.0 (Lukáš 30. 12. 2026 19:23): stránka „Jak sázet“ (adresa bankroll.html) – lekce pro nováčka v 5 krocích.
   Krok 1 rozpočet (pole + rychlá volba), krok 2 kolik na tip (1/2/3 %) a dnešní tipy s částkou, krok 3 simulace na našich tipech
   (HLAVNÍ ČÍSLO = VÝSLEDEK, propad a série proher jen jako menší šedé údaje – Lukáš: „vidím mínus, přitom jsme v plusu“),
   krok 4 kvíz po prohře, krok 5 přepočet za měsíc. Osa kroků nahoře se plní, jak člověk lekcí projde (vzor Duolingo).
   Bez předplatného: výpočet + Tip dne, ostatní tipy zamčené. Rozpočet a profil jen v tomto prohlížeči (localStorage). Neslibujeme výdělek. */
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
  var st = { bank: 2000, profil: 'stredne', data: null, hry: {}, prem: false, sim: 'stejne', hist: null, hotovo: {} };
  try { var u = JSON.parse(localStorage.getItem(K) || 'null'); if (u) { st.bank = +u.bank || st.bank; st.profil = PROFILY[u.profil] ? u.profil : st.profil; } } catch (e) { }
  function uloz() { try { localStorage.setItem(K, JSON.stringify({ bank: st.bank, profil: st.profil })); } catch (e) { } }
  var MIN = 500, MAX = 1000000;   // nejmenší sázka u sázkovek je 10 Kč → rozpočet aspoň 500 Kč
  function jednotkaZ(bank) { return bank >= MIN ? Math.round(bank * PROFILY[st.profil] / 10) * 10 : 0; }
  function jednotka() { return jednotkaZ(st.bank); }
  function tipy() {
    var d = st.data; if (!d) return [];
    var ted = new Date().toISOString(), out = [];
    var den = ((d.zapasy || []).filter(function (z) { return z.homeScore == null && z.start > ted; })[0] || {}).gameDate;   // jen nejbližší večer
    (d.zapasy || []).forEach(function (z) {
      if (z.homeScore != null || !(z.start > ted) || (den && z.gameDate !== den)) return;
      var g = st.hry[String(z.gameId)], tip = z.tip || (g && g.tip) || null;
      if (!tip && String(z.gameId) === String(d.tipDne || '') && d.tipDneTym) tip = d.tipDneTym === z.homeShort || d.tipDneTym === z.home ? 'home' : 'away';   // Tip dne je veřejný
      var zam = !tip && z.tipZamceny;
      if (!tip && !zam) return;
      var doma = tip === 'home', kurz = tip ? (doma ? z.decHome : z.decAway) : null;
      out.push({ z: z, tip: tip, zam: zam, kurz: kurz, tym: tip ? (doma ? z.homeShort : z.awayShort) : null });
    });
    var td = String(d.tipDne || '');   // Tip dne vždy první
    out.sort(function (a, b) { var A = String(a.z.gameId) === td, B = String(b.z.gameId) === td; if (A !== B) return A ? -1 : 1; return a.z.start < b.z.start ? -1 : 1; });
    return out;
  }
  function cas(z) { return (z.cas || '').replace(/^v noci /, ''); }
  function kurzT(k) { return k ? 'kurz\u00a0' + String(k.toFixed(2)).replace('.', ',') : ''; }
  function radek(x, j) {
    var r = el(x.zam ? 'div' : 'a', 'jz-r' + (x.zam ? ' zam' : ''));
    if (!x.zam) r.href = location.origin + S + 'zapas' + S + x.z.slug + '.html';
    var l = el('span', 'jz-rl'), doma = x.tip === 'home';
    if (x.zam) {
      l.appendChild(el('b', '', x.z.awayShort + ' – ' + x.z.homeShort));
      l.appendChild(el('small', '', cas(x.z) + (st.prem ? ' · tip doplníme před zápasem' : ' · tip v předplatném')));
      r.appendChild(l);
      if (!st.prem) { var od = el('a', 'jz-od'); od.setAttribute('aria-label', 'Odemknout tip ' + x.z.awayShort + ' – ' + x.z.homeShort); od.href = location.origin + S + 'ucet.html'; r.appendChild(od); }
      return [r, 0];
    }
    l.appendChild(el('b', '', x.tym));
    l.appendChild(el('small', '', 'vs ' + (doma ? x.z.awayShort : x.z.homeShort) + ' · ' + cas(x.z) + (x.kurz ? '\u00a0· ' + kurzT(x.kurz) : '')));
    r.appendChild(l);
    r.appendChild(el('b', 'jz-rc num' + (j ? '' : ' nic'), j ? kc(j) : '\u2014'));
    return [r, j];
  }
  function prubeh(honit, j) {   // body vývoje, výsledek, propad, série; honit = po prohře dvojnásobek, po výhře zpět na základ
    var ht = st.hist || [], bank = st.bank, cum = 0, max = 0, dd = 0, ser = 0, s2 = 0, sazka = j, body = [0], ok = 0, kraj = false;
    ht.forEach(function (x) {
      if (kraj) { body.push(cum); return; }
      var s = honit ? Math.min(sazka, bank + cum) : j; if (s <= 0) { kraj = true; body.push(cum); return; }
      var v = x.profit > 0 ? s * x.profit : -s; cum += v; if (cum > max) max = cum; if (cum - max < dd) dd = cum - max; body.push(cum);
      if (x.profit > 0) { ok++; s2 = 0; sazka = j; } else { s2++; if (s2 > ser) ser = s2; sazka = sazka * 2; }
      if (bank + cum <= 0) kraj = true;
    });
    return { body: body, cum: cum, dd: dd, ser: ser, ok: ok, kraj: kraj };
  }
  function datum(g) { return g ? (+g.slice(8, 10)) + '.\u00a0' + (+g.slice(5, 7)) + '.' : ''; }
  function kresliHist(j) {
    var ht = st.hist, pod = !j;
    document.querySelectorAll('.jz-sim button').forEach(function (x) { var on = x.dataset.s === st.sim; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    var V = $('#brHistV'), R = $('#brHistR'), D = $('#brHistD'), SE = $('#brHistSer'), P = $('#brHistP'), G = $('#brGraf');
    if (!ht) { return; }
    if (!ht.length) { V.textContent = '–'; R.textContent = 'Zatím žádné vyhodnocené tipy.'; return; }
    $('#brHistK').textContent = 'Výsledek od ' + datum(ht[0].gameDate) + ' · ' + ht.length + '\u00a0tipů';   // detail sázky je v R
    if (pod) { V.textContent = '–'; V.className = 'num'; R.textContent = 'Zadej v kroku 1 rozpočet aspoň 500 Kč.'; D.textContent = '–'; SE.textContent = '–'; P.textContent = ''; G.textContent = ''; return; }
    var A = prubeh(false, j), B = prubeh(true, j), X = st.sim === 'honit' ? B : A;
    V.textContent = kcZn(X.cum); V.className = 'num ' + (X.cum > 0 ? 'ok' : X.cum < 0 ? 'ko' : '');
    R.textContent = 'Rozpočet ' + kc(st.bank) + ' → ' + kc(Math.max(0, st.bank + X.cum)) + (st.sim === 'honit' ? ' · po prohře 2×' : ' · ' + kc(j) + ' na tip');
    D.textContent = X.dd < 0 ? kcZn(X.dd) : '0\u00a0Kč';
    SE.textContent = A.ser + '\u00a0' + (A.ser === 1 ? 'prohra' : A.ser > 1 && A.ser < 5 ? 'prohry' : 'proher') + ' za sebou';
    P.textContent = st.sim === 'honit'
      ? (B.kraj ? 'Zdvojování by celý rozpočet vyčerpalo. Se stejnou částkou by ti zůstal.'
        : B.cum > A.cum ? 'Tentokrát by to vyšlo, ale propad by byl ' + kcZn(B.dd) + ' místo ' + kcZn(A.dd) + '. Jedna delší série proher a rozpočet je pryč.'
          : 'Zdvojováním bys dopadl hůř a riskoval celý rozpočet. Stejná částka je bezpečnější.') + ' Šedá čára = stejná částka.'
      : 'Vyšlo ' + A.ok + '\u00a0z\u00a0' + ht.length + ' tipů. Je to minulost, ne slib – na posouzení je to krátká doba.';
    G.textContent = '';
    if (A.body.length > 2) {   // vývoj: zelená stejná částka, při zdvojování šedá stejná + červená zdvojování, nula přerušovaně
      var W = 300, Hh = 64, all = A.body.concat(st.sim === 'honit' ? B.body : []), mn = Math.min.apply(null, all.concat([0])), mx = Math.max.apply(null, all.concat([0])), rg = (mx - mn) || 1;
      var Y = function (v) { return (Hh - 4 - (v - mn) / rg * (Hh - 8)).toFixed(1); };
      var cara = function (body, barva, sila) { return '<polyline points="' + body.map(function (v, i) { return (i / (body.length - 1) * W).toFixed(1) + ',' + Y(v); }).join(' ') + '" fill="none" stroke="' + barva + '" stroke-width="' + sila + '" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>'; };
      G.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + Hh + '" preserveAspectRatio="none"><line x1="0" x2="' + W + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="rgba(255,255,255,.16)" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>'
        + (st.sim === 'honit' ? cara(A.body, 'rgba(255,255,255,.28)', 1.5) + cara(B.body, '#ff6b72', 2) : cara(A.body, '#32d17a', 2)) + '</svg>';
    }
    var ser = $('#brSerT'); if (ser && A.ser >= 2) ser.textContent = 'Série proher je normální. I u našich tipů přišlo ' + A.ser + ' proher za sebou – a stejná částka je ustála. Výhoda se ukáže až na desítkách tipů.';
  }
  function kresliMes() {   // krok 5: tři řádky – teď, rozpočet vyrostl, rozpočet klesl
    var box = $('#brMes'); if (!box) return; box.textContent = '';
    var b = st.bank >= MIN ? st.bank : 2000, pct = Math.round(PROFILY[st.profil] * 100);
    [['Teď', b, ''], ['Za měsíc vyroste', Math.round(b * 1.2 / 100) * 100, 'ok'], ['Za měsíc klesne', Math.round(b * 0.8 / 100) * 100, '']].forEach(function (x) {
      var r = el('div', 'jz-mr'), l = el('span', 'jz-rl');
      l.appendChild(el('b', '', x[0])); l.appendChild(el('small', 'num', 'rozpočet ' + kc(x[1])));
      r.appendChild(l); r.appendChild(el('b', 'jz-rc num', kc(jednotkaZ(x[1])) + ' na tip'));
      box.appendChild(r);
    });
    box.appendChild(el('p', 'jz-pozn', 'Pořád ' + pct + '\u00a0% z toho, co v rozpočtu zrovna máš.'));
  }
  function kresli() {
    var j = jednotka(), inp = $('#brBank'), pct = Math.round(PROFILY[st.profil] * 100);
    if (document.activeElement !== inp) inp.value = st.bank ? st.bank.toLocaleString('cs-CZ') : '';
    document.querySelectorAll('.jz-chips button').forEach(function (b) { var on = +b.dataset.b === st.bank; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.querySelectorAll('.jz-prof button').forEach(function (b) { var on = b.dataset.p === st.profil; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $('#brJed').textContent = j ? kc(j) : '–';
    $('#brJed').classList.toggle('nic', !j);
    $('#brJedP').textContent = j ? pct + '\u00a0% z rozpočtu ' + kc(st.bank) : (st.bank ? 'Rozpočet aspoň 500 Kč – jinak by to bylo pod 10 Kč, to sázkovka nevezme.' : 'Zadej rozpočet v kroku 1.');
    var box = $('#brTipy'); box.textContent = '';
    var t = tipy(), soucet = 0, zam = 0, n = 0;
    if (!t.length) box.appendChild(el('p', 'jz-nic', st.data ? 'Dnes zatím žádný tip. Objeví se, jakmile výpočet najde výhodný kurz.' : 'Načítám dnešní tipy…'));
    t.forEach(function (x) { var v = radek(x, j); soucet += v[1]; if (x.zam) zam++; else n++; box.appendChild(v[0]); });
    if (t.length) { var dd = t[0].z.gameDate, dn = (st.data && st.data.zapasy || []).filter(function (z) { return z.homeScore == null; }).map(function (z) { return z.gameDate; }).sort()[0]; $('#brDenH').textContent = (dd && dn && dd > dn ? 'Zítřejší' : 'Dnešní') + ' tipy s touto částkou'; }
    var so = $('#brSoucet'); so.hidden = n < 2 || !j; so.textContent = '';
    so.appendChild(el('span', '', 'Celkem ' + n + '\u00a0' + (n < 5 ? 'tipy' : 'tipů'))); so.appendChild(el('b', 'num', kc(soucet) + ' · ' + Math.round(soucet / (st.bank || 1) * 100) + '\u00a0%'));
    $('#brZamek').hidden = !zam || st.prem;
    kresliHist(j); kresliMes();
  }
  // osa kroků: krok je „hotový“, když ho člověk přečte (projede pod horní třetinu obrazovky) nebo v něm něco zkusí
  function osa() {
    var kroky = [].slice.call(document.querySelectorAll('.jz-krok')), lim = innerHeight * 0.45, akt = 1;
    kroky.forEach(function (k) { var r = k.getBoundingClientRect(); if (r.top < lim) akt = +k.dataset.k; if (r.bottom < lim) st.hotovo[k.dataset.k] = 1; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) kroky.forEach(function (k) { st.hotovo[k.dataset.k] = 1; });
    var hot = 0;
    kroky.forEach(function (k) { var i = k.dataset.k, h = !!st.hotovo[i]; if (h) hot++; k.classList.toggle('hot', h);
      var a = document.querySelector('.jz-osa a[data-k="' + i + '"]'); if (a) { a.classList.toggle('hot', h); a.classList.toggle('ted', !h && +i === akt); if (+i === akt) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); } });
    var p = $('#jzOsP'); if (p) p.style.transform = 'scaleX(' + Math.min(1, Math.max(0, (Math.max(hot, akt) - 1) / 4)) + ')';
  }
  function hotovo(i) { st.hotovo[i] = 1; osa(); }
  document.addEventListener('DOMContentLoaded', function () {
    if (!$('#brBank')) return;
    var inp = $('#brBank');
    inp.addEventListener('blur', function () { kresli(); });
    inp.addEventListener('input', function (e) {   // jen číslice, mezery po tisících
      var c = String(e.target.value).replace(/\D/g, '').slice(0, 7), v = Math.min(MAX, parseInt(c || '0', 10));
      e.target.value = v ? v.toLocaleString('cs-CZ') : '';
      st.bank = v; if (v > 0) uloz(); kresli();
    });
    inp.addEventListener('change', function () { hotovo('1'); });
    document.querySelectorAll('.jz-chips button').forEach(function (b) { b.addEventListener('click', function () { st.bank = +b.dataset.b; uloz(); kresli(); hotovo('1'); }); });
    document.querySelectorAll('.jz-prof button').forEach(function (b) { b.addEventListener('click', function () { st.profil = b.dataset.p; uloz(); kresli(); hotovo('2'); }); });
    document.querySelectorAll('.jz-sim button').forEach(function (b) { b.addEventListener('click', function () { st.sim = b.dataset.s; kresli(); hotovo('3'); }); });
    document.querySelectorAll('.jz-kv button').forEach(function (b) { b.addEventListener('click', function () {   // kvíz
      var o = $('#brKvO'), ok = b.dataset.ok === '1';
      b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('ok', x.dataset.ok === '1'); x.classList.toggle('ko', x === b && !ok); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      o.hidden = false; o.className = 'jz-ko ' + (ok ? 'ok' : 'ko');
      o.textContent = ok ? 'Správně. Stejná částka je celý trik – série proher je normální a výhoda se ukáže až na desítkách tipů.' : 'Tohle je honění ztráty. Při sérii proher rozpočet zmizí rychleji, než přijde výhra. Správně je stejná částka jako vždycky.';
      hotovo('4');
    }); });
    var dataUrl = inp.dataset.json;
    fetch(dataUrl, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) { st.data = d; kresli(); }).catch(function () { st.data = {}; kresli(); });
    fetch(dataUrl.replace('dnes.json', 'tipy.json'), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {   // skutečné tipy od 6. 12.
      st.hist = ((d && d.tipy) || []).filter(function (x) { return x.tip && x.profit != null && x.gameDate >= '2026-12-06'; }).sort(function (a, c) { return a.start < c.start ? -1 : 1; }); kresli(); }).catch(function () { st.hist = []; kresli(); });
    kresli(); osa();
    addEventListener('scroll', function () { if (st.ro) return; st.ro = requestAnimationFrame(function () { st.ro = 0; osa(); }); }, { passive: true });
    addEventListener('resize', function () { clearTimeout(st.rt); st.rt = setTimeout(function () { kresli(); osa(); }, 150); });
    api('me.php').then(function (ja) {
      if (!ja.ok || !(ja.premium || ja.vip)) return;
      st.prem = true;
      var k = $('#brKonec'); if (k) { k.textContent = 'Na dnešní tipy'; k.href = location.origin + S; }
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
