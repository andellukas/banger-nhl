/* bankroll-v4.7 / jak-sazet-v1.7: „zatím žádné“, Zdvojovat „Kdybys po prohře zdvojoval X Kč“ (na 360 jeden řádek), kvíz kratší odpověď.
   bankroll-v4.6 / jak-sazet-v1.6: řádek „Dnešní tipy N · nejvýš X Kč“ místo ukládání, Zdvojovat „Kdybys sázel X Kč a po každé prohře…“.
   bankroll-v4.5 / jak-sazet-v1.5: karta rozpočtu má řádky Na jeden tip / Limit vkladu / Ukládání – podle výšky okna 1–3 (pevné stupně), první obrazovka bez prázdna.
   bankroll-v4.4 / jak-sazet-v1.4 (kritik 3. kolo): první obrazovka končí kartou rozpočtu (pevné stupně podle výšky), popisky kroků srozumitelně,
   Zdvojovat – hlavní číslo zelená stejná částka, zdvojování menší pod ním; kvíz přívětivě; „na každý tip“.
   bankroll-v4.3 / jak-sazet-v1.3 (kritik 2. kolo): kvíz „Chyba –/Správně –“ a × u špatné volby, Zdvojovat „Při zdvojování bys přišel o celý rozpočet“,
   jedno číslování (lišta kroků nahoře se drží pod hlavičkou), popisek startu nad čárou vlevo bez křížení, krok 4 jedna věta.
   bankroll-v4.2 / jak-sazet-v1.2 (kritik 8/10): pod Výsledkem řádek „21 z 36 tipů – minulost, ne slib“, osa grafu (datum/dnes, start), Zdvojovat 20 px „Rozpočet by došel“,
   kvíz bez červené (zelená správně, šedá zvolená), krok 5 bez poznámky.
   bankroll-v4.1 / jak-sazet-v1.1: krok 3 bez propadu na první pohled (propad a série jen v rozkliknutí „Jak velké byly výkyvy“), Zdvojovat bez červené.
   bankroll-v4.0 / jak-sazet-v1.0 (Lukáš 30. 12. 2026 19:23): stránka „Jak sázet“ (adresa bankroll.html) – lekce pro nováčka v 5 krocích.
   Krok 1 rozpočet (pole + rychlá volba), krok 2 kolik na tip (1/2/3 %) a dnešní tipy s částkou, krok 3 simulace na našich tipech
   (HLAVNÍ ČÍSLO = VÝSLEDEK, propad a série proher jen jako menší šedé údaje – Lukáš: „vidím mínus, přitom jsme v plusu“),
   krok 4 kvíz po prohře, krok 5 přepočet za měsíc. Osa kroků nahoře se plní, jak člověk lekcí projde (vzor Duolingo).
   Bez předplatného: výpočet + Tip dne, ostatní tipy zamčené. Rozpočet a profil jen v tomto prohlížeči (localStorage). Neslibujeme výdělek. */
/* bankroll-v4.8 / obsah-v1.0 (1. 1. 2027, kritik): simulace – prázdný stav a chyba načtení = jedna šedá zalomená věta v kartě (Výsledek, Rozpočet,
   graf a výkyvy schované, nic nepřetéká); dřív „–“ + dlouhý text v poli Rozpočet přetékal přes okraj. Kritik viděl prázdno kvůli místní stavbě
   bez nahled/data (postav_mistne.sh to už kopíruje). Dnešní tipy z hokejového dne dnes.json `den` (jako úvod, noc do 10:00), i rozehraný Tip dne. */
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
    var zs = d.zapasy || [], hd = d.den && zs.some(function (z) { return z.gameDate === d.den && z.homeScore == null; }) ? d.den : null;   // obsah-v1.0: hokejový den jako úvod
    var den = hd || (zs.filter(function (z) { return z.homeScore == null && z.start > ted; })[0] || {}).gameDate;   // jinak nejbližší večer
    zs.forEach(function (z) {
      if (z.homeScore != null || (!hd && !(z.start > ted)) || (den && z.gameDate !== den)) return;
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
  function cas(z) { return z.cas || ''; }   // obsah-v1.0: čas celý („v noci 0:00“), kdy-v1.0 ho v prohlížeči zpřesní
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
    l.appendChild(el('small', '', 'vs\u00a0' + (doma ? x.z.awayShort : x.z.homeShort) + ' · ' + cas(x.z).replace(/ /g, '\u00a0') + (x.kurz ? ' · ' + kurzT(x.kurz) : '')));   // obsah-v1.1: zalomí se jen mezi celky
    r.appendChild(l);
    r.appendChild(el('b', 'jz-rc num' + (j ? '' : ' nic'), j ? kc(j) : '\u2014'));
    r.appendChild(el('span', 'chev'));   // obsah-v1.1 (kritik kolo 3): celý řádek klikací se šipkou, bez podtržení
    return [r, j];
  }
  function prubeh(honit, j) {   // body vývoje, výsledek, propad (od vrcholu), dno propadu, série, největší sázka; honit = po prohře dvojnásobek, po výhře zpět na základ
    var ht = st.hist || [], bank = st.bank, cum = 0, max = 0, dd = 0, dno = 0, ser = 0, s2 = 0, sazka = j, body = [0], ok = 0, kraj = false, maxS = j;
    ht.forEach(function (x) {
      if (kraj) { body.push(cum); return; }
      var s = honit ? Math.min(sazka, bank + cum) : j; if (s <= 0) { kraj = true; body.push(cum); return; }
      if (s > maxS) maxS = s;
      var v = x.profit > 0 ? s * x.profit : -s; cum += v; if (cum > max) max = cum; if (cum - max < dd) { dd = cum - max; dno = cum; } body.push(cum);
      if (x.profit > 0) { ok++; s2 = 0; sazka = j; } else { s2++; if (s2 > ser) ser = s2; sazka = sazka * 2; }
      if (bank + cum <= 0) kraj = true;
    });
    return { body: body, cum: cum, dd: dd, dno: dno, ser: ser, ok: ok, kraj: kraj, maxS: maxS };
  }
  function datum(g) { return g ? (+g.slice(8, 10)) + '.\u00a0' + (+g.slice(5, 7)) + '.' : ''; }
  // jak-sazet-v1.1 (Lukáš 30. 12. 19:52): vidět jen věta, graf, VÝSLEDEK a Rozpočet. Propad a série proher jen v rozkliknutí, šedě, s vysvětlením.
  // Červená jen u celkového výsledku v mínusu (režim Stejná částka); Zdvojovat je výuka – neutrální bílá/šedá, srovnání se stejnou částkou.
  function kresliHist(j) {
    var ht = st.hist, pod = !j, honit = st.sim === 'honit';
    document.querySelectorAll('.jz-sim button').forEach(function (x) { var on = x.dataset.s === st.sim; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    var K = $('#brHistK'), V = $('#brHistV'), R = $('#brHistR'), D = $('#brHistD'), SE = $('#brHistSer'), G = $('#brGraf'), L = $('#brLeg'), VY = $('#brVyk'), VP = $('#brVysP');
    if (!ht) { return; }
    L.hidden = !honit || pod;
    var prazdno = !ht.length;   // obsah-v1.0: jedna šedá věta, nic dalšího
    K.classList.toggle('jz-pr', prazdno); V.parentNode.hidden = prazdno; G.hidden = prazdno;
    if (prazdno) { K.textContent = st.histChyba ? 'Naše tipy se teď nepodařilo načíst. Zkus stránku za chvíli obnovit.' : 'Zatím tu nejsou vyhodnocené tipy. Simulace se ukáže po prvních dohraných zápasech.';
      VY.hidden = true; $('#brRoz').hidden = true; $('#brZdv').hidden = true; G.textContent = ''; $('#brOsy').hidden = true; return; }
    $('#brZdv').hidden = true; $('#brRoz').hidden = false; VP.textContent = ''; $('#brVysK').textContent = 'Výsledek'; V.classList.remove('mal'); $('#brOsy').hidden = true;
    if (pod) { K.textContent = 'Zadej v kroku 1 rozpočet aspoň 500\u00a0Kč'; V.textContent = '–'; V.className = 'num'; R.textContent = '–'; VY.hidden = true; G.textContent = ''; return; }
    VY.hidden = false;
    var A = prubeh(false, j), B = prubeh(true, j), X = honit ? B : A, konec = Math.max(0, st.bank + X.cum);
    K.textContent = honit ? 'Kdybys po prohře zdvojoval ' + kc(j) : 'Kdybys sázel ' + kc(j) + ' na každý tip';
    V.textContent = kcZn(honit ? A.cum : X.cum);   // jak-sazet-v1.4: i u Zdvojovat je hlavní velké číslo stejná částka (zeleně), zdvojování menší pod ním
    $('#brVysK').textContent = honit ? 'Se stejnou částkou' : 'Výsledek';
    VP.textContent = honit ? '' : A.ok + '\u00a0z\u00a0' + ht.length + ' tipů od ' + datum(ht[0].gameDate) + ' \u2013 minulost, ne slib.';
    $('#brZdv').hidden = !honit; $('#brRoz').hidden = honit;
    $('#brZdvK').textContent = B.kraj ? 'Při zdvojování bys přišel o celý rozpočet' : 'Se zdvojováním';
    $('#brZdvV').textContent = kcZn(B.cum);
    $('#brZdvP').textContent = B.kraj ? 'Stačilo pár proher za sebou a zdvojované sázky ho vyčerpaly.' : B.cum > A.cum ? 'Tentokrát by to vyšlo, ale s mnohem větším rizikem. Jedna delší série proher a rozpočet je pryč.' : 'Dopadl bys hůř a riskoval celý rozpočet.';
    var Vh = honit ? A.cum : X.cum; V.className = 'num ' + (Vh > 0 ? 'ok' : Vh < 0 ? 'ko' : '');
    R.textContent = kc(st.bank).replace('\u00a0Kč', '') + ' \u2192 ' + kc(konec);
    // rozkliknutí: co je propad, jak to dopadlo, série; při zdvojování největší sázka najednou
    var pd = -X.dd, pct = Math.round(pd / st.bank * 100);
    D.innerHTML = '';
    if (pd <= 0) D.appendChild(document.createTextNode('Rozpočet během období ani jednou neklesl pod svůj předchozí vrchol.'));
    else {
      D.appendChild(document.createTextNode('Největší dočasný pokles během období: ')); D.appendChild(el('b', 'num', kcZn(X.dd)));
      D.appendChild(document.createTextNode(' (' + pct + '\u00a0% rozpočtu). '
        + (X.kraj ? 'Z toho se už rozpočet nevzpamatoval – došel.' : X.cum > X.dno ? 'Pak se rozpočet zase vrátil a skončil na ' + kcZn(X.cum) + '.' : 'Na konci období byl výsledek ' + kcZn(X.cum) + '.')));
    }
    SE.innerHTML = ''; SE.appendChild(document.createTextNode('Nejvíc proher za sebou: ')); SE.appendChild(el('b', 'num', String(A.ser)));
    if (honit && B.maxS > j) SE.appendChild(document.createTextNode('. Při zdvojování bys v nejhorší chvíli musel vsadit ' + kc(B.maxS) + ' najednou místo ' + kc(j) + '.'));
    // vývoj: zelená = stejná částka; při zdvojování k ní bílá čára zdvojování (bez červené), nula přerušovaně
    G.textContent = '';
    if (A.body.length > 2) {
      var W = 300, Hh = 96, all = A.body.concat(honit ? B.body : []), mn = Math.min.apply(null, all.concat([0])), mx = Math.max.apply(null, all.concat([0])), rg = (mx - mn) || 1;
      var pad = rg * 0.12; mn -= pad; mx += pad; rg = mx - mn;   // vzduch nahoře i dole, měřítko lineární (data se nezkreslují)
      var Y = function (v) { return (Hh - (v - mn) / rg * Hh).toFixed(1); };
      var cara = function (body, barva, sila) { return '<polyline points="' + body.map(function (v, i) { return (i / (body.length - 1) * W).toFixed(1) + ',' + Y(v); }).join(' ') + '" fill="none" stroke="' + barva + '" stroke-width="' + sila + '" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>'; };
      G.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + Hh + '" preserveAspectRatio="none"><line x1="0" x2="' + W + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="rgba(255,255,255,.16)" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>'
        + (honit ? cara(B.body, 'rgba(255,255,255,.55)', 2) : '') + cara(A.body, '#32d17a', 2) + '</svg>';
      // popisek „start X Kč“ u přerušované čáry: vybere roh (vpravo/vlevo, pod/nad čarou), kde se nekříží s žádnou čarou grafu
      var st0 = el('span', 'jz-start', 'start ' + kc(st.bank)), y0 = +Y(0), Gw = G.clientWidth || 300; G.appendChild(st0);
      var lw = st0.offsetWidth + 8, lh = 16, cary = honit ? [A.body, B.body] : [A.body], volby = [['l', y0 - 4 - lh], ['r', y0 - 4 - lh], ['l', y0 + 4], ['r', y0 + 4]], vyb = volby[0];
      for (var q = 0; q < volby.length; q++) {
        var v0 = volby[q], top = v0[1], x1 = v0[0] === 'l' ? 0 : Gw - lw, x2 = x1 + lw, ok2 = top >= 0 && top + lh <= Hh;
        cary.forEach(function (body) { for (var i = 0; i < body.length - 1; i++) for (var t = 0; t <= 1; t += 0.125) {   // i body mezi vrcholy, ať se popisek nekříží s úsečkou
          var x = (i + t) / (body.length - 1) * Gw, y = +Y(body[i] + (body[i + 1] - body[i]) * t); if (x >= x1 - 4 && x <= x2 + 4 && y >= top - 3 && y <= top + lh + 3) ok2 = false; } });
        if (ok2) { vyb = v0; break; }
      }
      st0.style.top = vyb[1] + 'px'; st0.style.left = vyb[0] === 'l' ? '0' : 'auto'; st0.style.right = vyb[0] === 'r' ? '0' : 'auto';
      $('#brOsOd').textContent = datum(ht[0].gameDate); $('#brOsy').hidden = false;
    }
  }
  function kresliMes() {   // krok 5: tři řádky – teď, rozpočet vyrostl, rozpočet klesl
    var box = $('#brMes'); if (!box) return; box.textContent = '';
    var b = st.bank >= MIN ? st.bank : 2000;
    [['Teď', b, ''], ['Za měsíc vyroste', Math.round(b * 1.2 / 100) * 100, 'ok'], ['Za měsíc klesne', Math.round(b * 0.8 / 100) * 100, '']].forEach(function (x) {
      var r = el('div', 'jz-mr'), l = el('span', 'jz-rl');
      l.appendChild(el('b', '', x[0])); l.appendChild(el('small', 'num', 'rozpočet ' + kc(x[1])));
      r.appendChild(l); r.appendChild(el('b', 'jz-rc num', kc(jednotkaZ(x[1])) + ' na tip'));
      box.appendChild(r);
    });
  }
  function kresli() {
    var j = jednotka(), inp = $('#brBank'), pct = Math.round(PROFILY[st.profil] * 100);
    if (document.activeElement !== inp) inp.value = st.bank ? st.bank.toLocaleString('cs-CZ') : '';
    document.querySelectorAll('.jz-chips button').forEach(function (b) { var on = +b.dataset.b === st.bank; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.querySelectorAll('.jz-prof button').forEach(function (b) { var on = b.dataset.p === st.profil; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $('#brJed').textContent = j ? kc(j) : '–';
    $('#brR1').textContent = j ? kc(j) + ' · ' + pct + '\u00a0%' : '–'; $('#brR2').textContent = st.bank ? kc(st.bank) : '–';   // jak-sazet-v1.5: shrnutí v kartě rozpočtu
    $('#brJed').classList.toggle('nic', !j);
    $('#brJedP').textContent = j ? pct + '\u00a0% z rozpočtu ' + kc(st.bank) : (st.bank ? 'Rozpočet aspoň 500 Kč – jinak by to bylo pod 10 Kč, to sázkovka nevezme.' : 'Zadej rozpočet v kroku 1.');
    var box = $('#brTipy'); box.textContent = '';
    var t = tipy(), soucet = 0, zam = 0, n = 0;
    if (!t.length) box.appendChild(el('p', 'jz-nic', st.dataChyba ? 'Dnešní tipy se teď nepodařilo načíst. Zkus stránku za chvíli obnovit.' : st.data ? 'Dnes zatím žádný tip. Objeví se, jakmile výpočet najde výhodný kurz.' : 'Načítám dnešní tipy…'));
    t.forEach(function (x) { var v = radek(x, j); soucet += v[1]; if (x.zam) zam++; else n++; box.appendChild(v[0]); });
    if (t.length) { var dd = t[0].z.gameDate, dn = (st.data && st.data.zapasy || []).filter(function (z) { return z.homeScore == null; }).map(function (z) { return z.gameDate; }).sort()[0]; $('#brDenH').textContent = (dd && dn && dd > dn ? 'Zítřejší' : 'Dnešní') + ' tipy s touto částkou'; }
    var so = $('#brSoucet'); so.hidden = n < 2 || !j; so.textContent = '';
    so.appendChild(el('span', '', 'Celkem ' + n + '\u00a0' + (n < 5 ? 'tipy' : 'tipů'))); so.appendChild(el('b', 'num', kc(soucet) + ' · ' + Math.round(soucet / (st.bank || 1) * 100) + '\u00a0%'));
    $('#brZamek').hidden = !zam || st.prem;
    // jak-sazet-v1.6: řádek v kartě rozpočtu – tipy nejbližšího večera a kolik nejvýš vsadíš (počet tipů × částka na tip)
    var r3 = $('#brR3'), n3 = t.length;
    $('#brR3K').textContent = $('#brDenH').textContent.indexOf('Zítřejší') === 0 ? 'Zítřejší tipy' : 'Dnešní tipy';
    r3.textContent = !st.data ? '–' : !n3 ? 'zatím žádné' : n3 + '\u00a0' + (n3 === 1 ? 'tip' : n3 < 5 ? 'tipy' : 'tipů') + (j ? ' · nejvýš ' + kc(n3 * j) : '');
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
    var p = $('#jzOsP'), L = document.querySelector('.jz-osl'), kr = document.querySelectorAll('.jz-osa .jz-oc');
    if (p && L && kr.length) {   // jak-sazet-v1.4: čára od středu 1. do středu 5. kolečka, výplň do středu aktuálního (sloupce nejsou stejně široké)
      var o = document.querySelector('.jz-osa').getBoundingClientRect(), st1 = kr[0].getBoundingClientRect(), st5 = kr[kr.length - 1].getBoundingClientRect();
      var x1 = st1.left + st1.width / 2 - o.left, x5 = st5.left + st5.width / 2 - o.left, n = Math.max(hot, akt), cil = kr[Math.min(kr.length, Math.max(1, n)) - 1].getBoundingClientRect();
      L.style.left = x1 + 'px'; L.style.right = (o.width - x5) + 'px';
      p.style.transform = 'scaleX(' + Math.min(1, Math.max(0, (cil.left + cil.width / 2 - o.left - x1) / ((x5 - x1) || 1))) + ')';
    }
  }
  function hotovo(i) { st.hotovo[i] = 1; osa(); }
  function lepOsu() { var o = document.querySelector('.jz-osa'), h = document.querySelector('.hl'); if (o) o.style.top = (h ? h.offsetHeight : 0) + 'px'; }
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
      b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('ok', x.dataset.ok === '1'); x.classList.toggle('zv', x === b && !ok); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      o.hidden = false; o.className = 'jz-ko' + (ok ? ' ok' : '');
      o.textContent = ok ? 'Správně! Stejná částka ustojí i sérii proher a výhoda se ukáže až na desítkách tipů.' : 'Tohle je honění ztráty. Správně: vsadit stejnou částku jako vždycky.';
      hotovo('4');
    }); });
    var dataUrl = inp.dataset.json;
    fetch(dataUrl, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) { st.data = d; kresli(); }).catch(function () { st.data = {}; st.dataChyba = true; kresli(); });
    fetch(dataUrl.replace('dnes.json', 'tipy.json'), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {   // skutečné tipy od 6. 12.
      st.hist = ((d && d.tipy) || []).filter(function (x) { return x.tip && x.profit != null && x.gameDate >= '2026-12-06'; }).sort(function (a, c) { return a.start < c.start ? -1 : 1; }); kresli(); }).catch(function () { st.hist = []; st.histChyba = true; kresli(); });
    kresli(); osa(); lepOsu();
    addEventListener('scroll', function () { if (st.ro) return; st.ro = requestAnimationFrame(function () { st.ro = 0; osa(); }); }, { passive: true });
    addEventListener('resize', function () { clearTimeout(st.rt); st.rt = setTimeout(function () { kresli(); osa(); lepOsu(); }, 150); });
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
/* obsah-v1.1 (kritik kolo 3): nepřihlášený má nad nadpisem „‹ Jak to funguje“ (o 64 px níž než zkoušející), takže stupně řádků kalkulačky
   podle výšky okna (v8.css jak-sazet-v1.5) u něj končily useknutým řádkem. Na mobilu po načtení schová od spodu řádky .jz-ri, které protnou spodní okraj
   první obrazovky (jen první obrazovka, nic se neroztahuje). */
(function () {
  function fit() {
    var rr = [].slice.call(document.querySelectorAll('#krok-1 .jz-ri')); if (!rr.length) return;
    rr.forEach(function (r) { r.style.removeProperty('display'); });
    if (innerWidth >= 720 || scrollY > 40) return;
    var vh = innerHeight; if (window.visualViewport) vh = Math.min(vh, visualViewport.height);
    for (var i = rr.length - 1; i >= 0; i--) { var b = rr[i].getBoundingClientRect(); if (!b.height) continue; if (b.bottom > vh + 0.5) rr[i].style.setProperty('display', 'none', 'important'); else break; }
  }
  addEventListener('load', fit); addEventListener('resize', fit); addEventListener('banger:ja', function () { setTimeout(fit, 50); });
  if (document.fonts) document.fonts.ready.then(fit); setTimeout(fit, 300); setTimeout(fit, 1200);
})();
