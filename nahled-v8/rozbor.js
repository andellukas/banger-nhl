/* nove-stranky-v1.0 (31. 12.): Střelci dne – nejpravděpodobnější střelec v hlavní kartě #sdHk nahoře.
   rozbor-v1.7 (unava-v1.0, 31. 12.): karta Únava a odpočinek – tabulka jako Šance a obrana (bez pořadí), věty pod ní.
   rozbor-v1.6 (premium-v1.0, Lukáš 31. 12. 11:07 „musí to být opravdu prémiový“, kritik): zavřená karta = název + krátká hodnota na prvním řádku,
   nadpis na celou šířku na 1 řádek; Brankáři pod jménem jen tým · potvrzený; Střelci dne nahoře „Nejvyšší šance: Jméno 48 %“, vysvětlivka „od 2,10 = …“.
   rozbor-v1.4 (kritik 4. kolo): v Rozboru 5 střelců, vysvětlivka na Střelcích dne nad seznamem, popisky řádků lidsky.
   rozbor-v1.3 (kritik 3. kolo): Góly – věta o šanci hned pod číslem; Brankáři pořadí + lidsky „chytá víc, než by měl“; Šance a obrana jen tabulka,
   „méně je lépe“ a vysvětlivky pod „Co to znamená“; Střelci dne pro nepřihlášeného veřejné shrnutí bez jmen (#sdSouhrn je ve stránce).
   rozbor-v1.2 (kritik 2. kolo): bez pruhů pod řádky (zelené % jen TOP 3), vybraný hráč bíle, lepší hodnota tučně bíle, Šance a obrana 3 řádky s pořadím pod číslem,
   klíčové číslo vpravo u zavřené karty, Střelci dne nahoře shrnutí večera (neopakuje 1. řádek).
   rozbor-v1.1 (kritik 30. 12.): jedno zaokrouhlení, šedé pruhy (zelené jen TOP 3), „v noci 1:30“, vysvětlivky místo odborných slov.
   rozbor-v1.0 (Lukáš 30. 12. 2026 19:56): Rozbor zápasu ve větách (stránka zápasu, #rozbor) a Střelci dne (strelci-dne.html, #sdBox).
   Jen pro předplatitele a zkoušející. Věty a čísla nejsou ve stránce – přijdou ze serveru jako placená sada „rozbor-RRRR-MM-DD“
   (api/unlock.php, předplatné zdarma). Bez předplatného zůstane rozmazaná ukázka se zámkem a jedním tlačítkem.
   Všechno se vkládá přes textContent (žádné HTML z dat). Neslibujeme výdělek – jen šance a od jakého kurzu se sázka vyplatí. */
(function () {
  var S = String.fromCharCode(47), API = location.origin + S + 'api' + S, KOR = location.origin + S;
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function api(c, telo) {
    var o = telo === undefined ? { credentials: 'same-origin', cache: 'no-store' } : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(telo) };
    return fetch(API + c, o).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.ok = r.ok && j.ok !== false; return j; }); }).catch(function () { return { ok: false }; });
  }
  function pc(p) { return Math.round(p * 100); }
  function vycisti(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function panel() { try { dispatchEvent(new Event('banger:panel')); } catch (e) { } }

  /* hráč: řádek (pořadí, jméno, tým · vyplatí se od, šance) – klepnutí rozbalí jeho větu; otevřený je vždy jen jeden */
  var ZELENA = 35;   // nove-stranky-v1.1 (kritik: zelená jen jako signál): zeleně šance 35 % a víc (dřív 30) – Rozbor i Střelci dne
  var BARVY = null;   // Střelci dne: barvy odznaků týmů (data-barvy na #sdHk) – řádek jako na ostatních stránkách
  function hracR(h, i, zap, seznam) {
    var b = el('button', 'sd-r' + (pc(h.p) >= ZELENA ? ' top' : ''));   // premium-v1.3 (kritik): zeleně podle pevné hranice, stejné číslo vždy stejně
    b.type = 'button'; b.setAttribute('aria-expanded', 'false');   // nove-stranky-v1.7: řádek byl omylem v komentáři
    b.appendChild(el('span', 'sd-n num', String(i + 1)));
    if (BARVY) { var oz = el('span', 'v10-odz sd-odz', h.t); oz.style.setProperty('--tc', BARVY[h.t] || '#8a8f98'); b.appendChild(oz); }
    var j = el('span', 'sd-j'); j.appendChild(el('b', '', h.j));
    j.appendChild(el('small', '', (BARVY ? '' : h.t + (zap ? ' · ' : '')) + (zap || '')));
    b.appendChild(j);
    var p = el('span', 'sd-p'); var pb = el('b', 'num', pc(h.p) + '\u00a0%'); p.appendChild(pb);   // nove-stranky-v1.1: číslo i % stejně velké
    p.appendChild(el('small', 'num', 'od ' + h.od)); b.appendChild(p);
    var v = el('p', 'sd-v', h.v); v.hidden = true;
    b.addEventListener('click', function () {
      var on = v.hidden;
      seznam.querySelectorAll('.sd-v').forEach(function (x) { x.hidden = true; });
      seznam.querySelectorAll('.sd-r').forEach(function (x) { x.setAttribute('aria-expanded', 'false'); });
      v.hidden = !on; b.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
    return [b, v];
  }

  /* ---------- stránka zápasu ---------- */
  function telo(k, z, box) {
    var t = el('div', 'rb-b');
    if (k.k === 'goly' && k.c) {   // velké číslo nahoře, pod ním oba týmy
      var c = el('div', 'rb-g');
      var g1 = el('div', 'rb-g1'); g1.appendChild(el('small', '', 'Čekáme v zápase')); var gb = el('b', 'num', k.c.xg); gb.appendChild(el('span', 'rb-gj', ' gólu')); g1.appendChild(gb); c.appendChild(g1);
      [[z.away, k.c.a], [z.home, k.c.h]].forEach(function (x) { var d = el('div', 'rb-g2'); d.appendChild(el('small', '', x[0])); d.appendChild(el('b', 'num', x[1])); c.appendChild(d); });
      t.appendChild(c);
      if (k.p && k.p[0]) t.appendChild(el('p', 'rb-gp', k.p[0]));
    }
    if (k.k === 'brankari' && k.r) {
      var l = el('div', 'rb-br');
      k.r.forEach(function (r) {
        var d = el('div', 'rb-brr'); var a = el('span', 'rb-brj'); a.appendChild(el('b', '', r.j)); a.appendChild(el('small', '', r.t + ' · ' + r.s)); d.appendChild(a);
        var v = el('span', 'rb-brv'); v.appendChild(el('b', 'num', r.rk ? r.rk + '.' : '–')); v.appendChild(el('small', '', r.rk ? 'místo ' + ((/^(1\d\d|4|7)/.test(String(k.N)) ? 'ze ' : 'z ') + k.N) : 'málo dat')); d.appendChild(v);
        l.appendChild(d);
      });
      t.appendChild(l);
    }
    if ((k.k === 'sance' || k.k === 'unava') && k.s) {   // unava-v1.0: stejná tabulka (dny volna, zápasy za 6 dní, cesta), bez pořadí v NHL
      var s = el('div', 'rb-s'); var hl = el('div', 'rb-sh'); hl.appendChild(el('b', '', z.away)); hl.appendChild(el('span', '', '')); hl.appendChild(el('b', '', z.home)); s.appendChild(hl);
      k.s.forEach(function (r) {
        var d = el('div', 'rb-sr');
        var sh = r.a === r.h, va = el('span', 'rb-sv' + (r.la && !sh ? ' lep' : '')); va.appendChild(el('b', 'num', r.a)); if (r.ra) va.appendChild(el('small', 'num', r.ra + '.\u00a0v\u00a0NHL')); d.appendChild(va);
        var sn = el('span', 'rb-sn', r.n); if (/soupeře$/.test(r.n) || r.m) sn.appendChild(el('small', '', 'méně je lépe')); d.appendChild(sn);
        var vh = el('span', 'rb-sv' + (r.lh && !sh ? ' lep' : '')); vh.appendChild(el('b', 'num', r.h)); if (r.rh) vh.appendChild(el('small', 'num', r.rh + '.\u00a0v\u00a0NHL')); d.appendChild(vh);
        s.appendChild(d);
      });
      t.appendChild(s);
    }
    if (k.k === 'sance') {   // na laika jen tabulka – vysvětlivky a poznámky až pod „Co to znamená“
      var inf = el('details', 'rb-info'); inf.appendChild(el('summary', '', 'Co to znamená'));
      (k.p || []).forEach(function (x) { inf.appendChild(el('p', 'rb-leg', x)); }); t.appendChild(inf);
    } else (k.p || []).forEach(function (x, i) { if (k.k === 'goly' && i === 0 && k.c) return; if ((k.k === 'brankari' || (k.k === 'strelci' && z.hraci && z.hraci.length)) && i === k.p.length - 1) { t.appendChild(el('p', 'rb-leg', x)); return; } t.appendChild(el('p', 'rb-p', x)); });
    if (k.k === 'strelci' && z.hraci && z.hraci.length) {
      var sez = el('div', 'sd-list rb-hr');
      z.hraci.slice(0, 5).forEach(function (h, i) { var r = hracR(h, i, null, sez); sez.appendChild(r[0]); sez.appendChild(r[1]); });   // rozbor-v1.4: 5 nejpravděpodobnějších, zbytek na Střelcích dne
      t.appendChild(sez);
      var o = el('a', 'odk', 'Všichni střelci dne'); o.href = KOR + 'strelci-dne.html'; o.appendChild(el('span', 'chev')); t.appendChild(o);
    }
    if (k.k === 'brankari') { var o3 = el('a', 'odk', 'Brankáři všech dnešních zápasů'); o3.href = KOR + 'kdo-chyta-dnes.html'; o3.appendChild(el('span', 'chev')); t.appendChild(o3); }   // brankari-dnes-v1.0
    if (k.k === 'sance') { var o2 = el('a', 'odk', 'Celá tabulka týmů'); o2.href = KOR + 'statistiky.html'; o2.appendChild(el('span', 'chev')); t.appendChild(o2); }
    return t;
  }
  function zapas(box, z) {
    var k = box.querySelector('.rb-k'); vycisti(k);
    z.karty.forEach(function (c) {
      var d = el('details', 'rb-d' + (c.k === 'goly' && /^Čekáme/.test(c.h || '') ? ' rb-opak' : '')); d.dataset.k = c.k;   // premium-v1.4: otevřené Góly neopakují „Čekáme 6,2 gólu“ nad velkým číslem
      var s = el('summary'); var tt = el('span', 'rb-t'); tt.appendChild(el('small', '', c.k === 'sance' ? 'Šance v tomto zápase' : c.n));   /* nove-stranky-v1.9: i starší sady */ tt.appendChild(el('span', 'rb-h', String(c.h || '').replace(/\.$/, ''))); s.appendChild(tt);
      var kc = c.kc || (typeof c.c === 'string' ? c.c : null);
      if (kc && c.k === 'brankari' && c.N && /^(pořadí )?\d+\.( a \d+\.)?$/.test(kc)) kc = kc.replace(/^pořadí /, '') + (/^(1\d\d|[47]\d*)$/.test(String(c.N)) ? '\u00a0ze\u00a0' : '\u00a0z\u00a0') + c.N;   // nove-stranky-v1.5 (kritik 4. kolo): „4. a 63. ze 140“ (i starší sady)
      if (kc && c.k === 'unava') kc = String(kc).replace(/^(?:volno |dny volna )?(\d+)[\s\u00a0]*:[\s\u00a0]*(\d+)$/, function (m, x, y) { var n = +y; return x + '\u00a0a\u00a0' + y + '\u00a0' + (n === 1 ? 'den' : n >= 2 && n <= 4 ? 'dny' : 'dní') + '\u00a0volna'; });   // nove-stranky-v1.7 (kritik 6. kolo): „1 a 2 dny volna“ (i starší sady)
      s.appendChild(el('b', 'num rb-c' + (c.k === 'strelci' ? ' sx' : ''), kc || ''));
      s.appendChild(el('span', 'rb-plus')); d.appendChild(s);
      var hot = false;
      d.addEventListener('toggle', function () { if (d.open && !hot) { d.appendChild(telo(c, z, box)); hot = true; } panel(); });
      k.appendChild(d);
    });
    box.classList.remove('rb-zam'); box.classList.add('rb-ok');
    // nove-stranky-v1.8 (kritik 7. kolo): Kdo chytá a Češi v zápase zůstávají i u předplatitele – stejná skladba stránky pro všechny
    panel();
  }
  function zatim(box, txt) {
    var k = box.querySelector('.rb-k'); vycisti(k);
    var p = el('p', 'rb-p rb-zat', txt); k.appendChild(p);
    box.classList.remove('rb-zam'); box.classList.add('rb-ok');
  }

  /* ---------- Střelci dne ---------- */
  function hokejovyDen() { var d = new Date(Date.now() - 10 * 3600e3);   /* den-noci-v1.0: do 10:00 ještě noc (jako server) */ return d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Prague' }); }
  function cas(iso) { try { var t = new Date(iso).toLocaleTimeString('cs-CZ', { hour: 'numeric', minute: '2-digit', timeZone: 'Europe/Prague' }); return (parseInt(t, 10) < 6 ? 'v\u00a0noci\u00a0' : 've\u00a0') + t;   /* nove-stranky-v1.7: nezlomitelné mezery */ } catch (e) { return ''; } }
  function strelciDne(box, d) {
    var zz = (d.zapasy || []).filter(function (z) { return z.hraci && z.hraci.length; });
    var vsichni = [];
    zz.forEach(function (z) { z.hraci.forEach(function (h) { vsichni.push({ h: h, z: z }); }); });
    vsichni.sort(function (a, b) { return b.h.p - a.h.p; });
    vycisti(box); box.classList.remove('rb-zam'); box.classList.add('rb-ok');
    var sub = document.getElementById('sdSub');
    if (!vsichni.length) { box.appendChild(el('p', 'rb-p rb-zat', 'Střelce doplníme, až budou známé sestavy.')); return; }
    var p = d.den.split('-'); if (sub) sub.textContent = 'Zápasy ' + (+p[2]) + '. ' + (+p[1]) + '. · ' + vsichni.length + ' hráčů podle šance na gól.';
    // nahoře nejpravděpodobnější střelec dne (jedno velké číslo), pod tím filtr a seznam
    var top = vsichni[0], hk = document.getElementById('sdHk');
    if (hk && hk.dataset.barvy) { try { BARVY = JSON.parse(hk.dataset.barvy); } catch (e) { } }
    if (hk) {   // nove-stranky-v1.0: nejpravděpodobnější střelec v hlavní kartě nahoře (jako ostatní stránky), ne řádek v seznamu
      var M = {}; try { M = JSON.parse(hk.dataset.mesta || '{}'); } catch (e) { }
      var D = {}; try { D = JSON.parse(hk.dataset.dat || '{}'); } catch (e) { }   // nove-stranky-v1.7: „proti Philadelphii“ (3. pád z uvahy.py)
      var sp = top.h.t === top.z.home ? top.z.away : top.z.home;
      vycisti(hk);
      var k = el('p', 'tip-k'); k.appendChild(el('span', '', 'Nejvyšší šance na gól · ' + (+p[2]) + '.\u00a0' + (+p[1]) + '.')); hk.appendChild(k);
      hk.appendChild(el('p', 'hk-v num', pc(top.h.p) + '\u00a0%'));
      hk.appendChild(el('p', 'hk-p', top.h.j + ' · ' + (M[top.h.t] || top.h.t) + ' proti ' + (D[sp] || M[sp] || sp) + '\u00a0· ' + cas(top.z.start)));
      var r = el('div', 'hk-r'), s0 = el('span', '', 'Sázka na jeho gól se vyplatí od kurzu '); s0.appendChild(el('b', 'num', top.h.od)); r.appendChild(s0); hk.appendChild(r);
    }
    var fl = el('div', 'sd-f'); fl.setAttribute('role', 'group'); fl.setAttribute('aria-label', 'Zápas');
    var vyber = null;
    function chip(txt, gid) { var b = el('button', 'sd-c', txt); b.type = 'button'; b.setAttribute('aria-pressed', gid === vyber ? 'true' : 'false');
      b.addEventListener('click', function () { vyber = gid; fl.querySelectorAll('.sd-c').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', 'true'); kresli(); }); return b; }
    // nove-stranky-v1.1 (kritik: jeden přepínač): výběr zápasu jako „Seřadit podle“ na Statistikách, celé názvy, nic useknutého
    var M2 = {}; try { M2 = JSON.parse((hk && hk.dataset.mesta) || '{}'); } catch (e) { }
    var D2 = {}; try { D2 = JSON.parse((hk && hk.dataset.dat) || '{}'); } catch (e) { }
    // nove-stranky-v1.4 (koordinátor: jeden typ přepínače): výběr zápasu jako segment v jednom posuvném řádku (jako záložky FotMob)
    var seg = el('div', 'seg ns-seg ns-posun sd-seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Zápas');
    (function (s) { function k() { s.classList.toggle('na-konci', s.scrollLeft + s.clientWidth >= s.scrollWidth - 2); } s.addEventListener('scroll', k, { passive: true }); addEventListener('resize', k); setTimeout(k, 0); })(seg);   // obsah-v1.0: bez zeslabení na konci řady
    function tl(txt, gid) { var b = el('button', '', txt); b.type = 'button'; b.dataset.k = gid == null ? '' : String(gid); b.setAttribute('aria-pressed', gid == null ? 'true' : 'false');
      b.addEventListener('click', function () { vyber = gid; seg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        try { b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { } kresli(); }); b.title = gid == null ? '' : ((M2[(zz.filter(function (q) { return q.gameId === gid; })[0] || {}).away] || '') + ' – ' + (M2[(zz.filter(function (q) { return q.gameId === gid; })[0] || {}).home] || '')); seg.appendChild(b); }
    tl('Všechny zápasy', null);
    zz.forEach(function (z) { var b0 = tl(z.away + '\u2013' + z.home, z.gameId); });   // nove-stranky-v2.0 (kritik celku 20): zkratky „FLA–NSH“, nic useknutého
    // nove-stranky-v1.5 (kritik 4. kolo): přepínač nad kartou (bez vnořeného podkladu), jako Body/Góly
    var sg0 = box.parentNode && box.parentNode.querySelector(':scope > .sd-seg'); if (sg0) sg0.parentNode.removeChild(sg0);
    if (box.parentNode) box.parentNode.insertBefore(seg, box); else box.appendChild(seg);
    box.appendChild(el('p', 'rb-leg sd-leg', 'Zeleně od ' + ZELENA + '\u00a0% · „od“ = vyplatí se od kurzu'));
    var sez = el('div', 'sd-list'); box.appendChild(sez);
    var vic = el('button', 'sd-vic'); vic.type = 'button'; box.appendChild(vic);
    var kolik = 20;
    vic.addEventListener('click', function () { kolik = 1e3; kresli();
      // zavri-v1.0: „Zobrazit dalších“ se samo sbalí, když dalších hráče uživatel odscrolluje celé mimo obraz
      if (window.BangerZavri) window.BangerZavri.pridej({ klic: vic, prvky: function () { return [].slice.call(sez.children, 40); }, otevreno: function () { return kolik > 20; }, zavri: function () { kolik = 20; kresli(); } }); });
    function kresli() {
      vycisti(sez);
      // nove-stranky-v1.4: dohrané zápasy šedě a dolů – podle živé vrstvy (zive.js), bez ní podle času (začátek + 4 h)
      var ZV = (window.BangerZive && window.BangerZive.posledni) || {}, ted = Date.now();
      function stav(x) { var q = ZV[String(x.z.gameId)]; if (q && q.stav !== 'pred') return q.stav; var t = Date.parse(x.z.start); return isNaN(t) || t > ted ? 'pred' : t + 4 * 36e5 < ted ? 'konec' : 'hraje'; }
      var r = vsichni.filter(function (x) { return vyber == null || x.z.gameId === vyber; });
      r = r.filter(function (x) { return stav(x) !== 'konec'; }).concat(r.filter(function (x) { return stav(x) === 'konec'; }));
      r.slice(0, vyber == null ? kolik : 1e3).forEach(function (x, i) {
        var sp2 = x.h.t === x.z.home ? x.z.away : x.z.home, q = hracR(x.h, i, 'proti\u00a0' + (BARVY && (D2[sp2] || M2[sp2]) ? (D2[sp2] || M2[sp2]) : sp2) + '\u00a0· ', sez), sv = stav(x);
        var sm = q[0].querySelector('.sd-j small'), tc = el('span', 'nz-t', sv === 'konec' ? 'konec' : (BARVY ? cas(x.z.start).replace(/^(v\u00a0noci|ve)\u00a0/, '') : cas(x.z.start)));
        tc.dataset.nzgid = x.z.gameId; tc.dataset.start = x.z.start; tc.dataset.nzl = 'a';   /* nove-stranky-v1.7: skóre vždy hosté : domácí */ if (sm) sm.appendChild(tc);
        q[0].dataset.nzrow = ''; q[0].dataset.zap = x.z.gameId; if (sv === 'konec') q[0].classList.add('nz-odeh');
        sez.appendChild(q[0]); sez.appendChild(q[1]);   // bez data-gid – řádek nepřepisuje zive.js
      });
      if (window.BangerNsZive) window.BangerNsZive.kresli();
      // nove-stranky-v1.5: dlouhé jméno se nezalomí – „Jonathan Huberdeau“ → „J. Huberdeau“, jen když se nevejde (bez „…“)
      sez.querySelectorAll('.sd-j b').forEach(function (b) { if (b.scrollWidth > b.clientWidth + 1) { var p = b.textContent.trim().split(' '); if (p.length > 1) b.textContent = p[0].charAt(0) + '. ' + p.slice(1).join(' '); } });
      var zb = vyber == null ? r.length - kolik : 0;
      vic.hidden = zb <= 0; vic.textContent = 'Zobrazit dalších ' + zb;
      panel();
    }
    kresli();
    addEventListener('banger:zive', function () { kresli(); });   // nove-stranky-v1.4: nový živý stav = nové pořadí (dohrané dolů)
  }
  function vyberSadu(packs) {
    var r = (packs || []).filter(function (x) { return /^rozbor-\d{4}-\d{2}-\d{2}$/.test(x.slug); }).sort(function (a, b) { return a.slug < b.slug ? -1 : 1; });
    var den = hokejovyDen();
    return r.filter(function (x) { return x.slug.slice(7) >= den; });
  }
  function nactiDen(sady, i, box) {
    if (i >= sady.length) { zatim(box, 'Střelce dne právě počítáme. Zkus to za chvíli.'); return; }
    api('unlock.php', { slug: sady[i].slug }).then(function (u) {
      var d = u && u.ok && u.pack && u.pack.content;
      if (!d || !d.zapasy) { nactiDen(sady, i + 1, box); return; }
      var ted = new Date().toISOString();
      var zbyva = d.zapasy.some(function (z) { return z.start > ted; });
      if (!zbyva && i + 1 < sady.length) { nactiDen(sady, i + 1, box); return; }   // všechny zápasy dne už začaly → další večer
      strelciDne(box, d);
    });
  }

  function start() {
    var box = document.getElementById('rozbor'), sd = document.getElementById('sdBox');
    if (!box && !sd) return;
    api('me.php').then(function (ja) {
      var prem = !!(ja.ok && (ja.premium || ja.vip));
      if (!prem) return;   // zámek zůstává (je už ve stránce)
      if (box) {
        api('unlock.php', { slug: 'rozbor-' + box.dataset.den }).then(function (u) {
          var d = u && u.ok && u.pack && u.pack.content;
          var z = d && (d.zapasy || []).filter(function (x) { return String(x.gameId) === box.dataset.gid; })[0];
          if (!z || !z.karty || !z.karty.length) { zatim(box, 'Rozbor připravujeme. Objeví se tady, jakmile se nahrají data dne.'); return; }
          zapas(box, z);
        });
      }
      var hc = document.querySelector('#sdHk .sd-cta'); if (hc) hc.remove(); var hz = document.querySelector('#sdHk .tip-k .zamek'); if (hz) hz.remove();   // nove-stranky-v1.0: předplatitel nevidí výzvu ani zámek
      if (sd) api('packs.php').then(function (p) { nactiDen(vyberSadu(p && p.packs), 0, sd); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
