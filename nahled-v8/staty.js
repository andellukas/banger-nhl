/* nove-stranky-v1.0 (31. 12.): hlavní karta #stHk nahoře (odpověď stránky), tabulka pod ní.
   premium-v1.1 (31. 12.): ve sloupci Tým zkratka + celý název (dlouhý se zkrátí …), bez „xG“ a „Góly minus šance“ ve vysvětlivkách.
   premium-v1.0 (31. 12.): tabulka se štítky sloupců, na mobilu 3 sloupce, věta z dat nahoře; bez předplatného ostrá struktura se zámky.
   staty-v1.0 (Lukáš a Petr 30. 12. 2026 17:02): pokročilé statistiky týmů jen pro předplatitele (i ve zkoušce).
   Data nejsou ve stránce – přijdou ze serveru jako placená sada „staty“ (unlock.php), stejně jako střelci.
   statistiky.html: tabulka 32 týmů (řazení klepnutím na sloupec, tým připnutý vlevo, pořadí v lize).
   stránka zápasu (#stZ): oba týmy proti sobě (jako srovnání ve FotMobu) s pořadím v lize.
   Bez předplatného: rozmazaná ukázka se zámkem a jedním tlačítkem. Neslibujeme výdělek. */
(function () {
  var S = String.fromCharCode(47), API = location.origin + S + 'api' + S, KOR = location.origin + S;
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function api(c, telo) {
    var o = telo === undefined ? { credentials: 'same-origin', cache: 'no-store' } : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(telo) };
    return fetch(API + c, o).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.ok = r.ok && j.ok !== false; return j; }); }).catch(function () { return { ok: false }; });
  }
  function cs(n, d) { return Number(n).toLocaleString('cs-CZ', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function zn(n, d) { return (n > 0 ? '+' : n < 0 ? '\u2212' : '') + cs(Math.abs(n), d); }
  // sloupce: klíč, nadpis, krátký nadpis, formát, vyšší = lepší?
  var COL = [
    { k: 'xgp', n: 'Podíl šancí', f: function (v) { return cs(v, 1) + '\u00a0%'; }, up: true, d: 'Kolik ze všech šancí v zápase měl tým na své straně. Nad 50 % = víc šancí než soupeři.' },
    { k: 'xgf', n: 'Šance na zápas', f: function (v) { return cs(v, 2); }, up: true, d: 'Kolik gólů by tým měl dát za zápas podle toho, odkud a jak střílí.' },
    { k: 'xga', n: 'Šance proti ↓', f: function (v) { return cs(v, 2); }, up: false, d: 'Kolik šancí za zápas tým pustí soupeři. Nižší číslo = lepší obrana (proto šipka ↓).' },
    { k: 'hdf', n: 'Velké šance', f: function (v) { return cs(v, 1); }, up: true, d: 'Střely z bezprostřední blízkosti brány za zápas.' },
    { k: 'fin', n: 'Zakončení', f: function (v) { return zn(v, 1); }, up: true, d: 'Dává tým víc gólů, než by podle šancí měl? Plus = víc gólů (kvalitní střelci, nebo štěstí, které se může otočit).' },
    { k: 'gk', n: 'Brankáři', f: function (v) { return zn(v, 1); }, up: true, d: 'Kolik gólů brankáři ubránili navíc oproti šancím soupeře. Plus = brankář drží tým.' },
    { k: 'l5', n: 'Forma', f: function (v) { return cs(v, 1) + '\u00a0%'; }, up: true, d: 'Podíl šancí v posledních 5 zápasech. Ukáže, jestli se tým zlepšuje, nebo propadá.' }
  ];
  function poradi(tymy) {   // pořadí v lize pro každý sloupec
    var r = {};
    COL.forEach(function (c) {
      var s = tymy.slice().sort(function (a, b) { return c.up ? b[c.k] - a[c.k] : a[c.k] - b[c.k]; });
      s.forEach(function (t, i) { (r[t.t] = r[t.t] || {})[c.k] = i + 1; });
    });
    return r;
  }
  var BARVY = {};
  function odz(t) { var b = el('span', 'v10-odz st-odz', t); b.style.setProperty('--tc', BARVY[t] || '#8a8f98'); return b; }
  function datum(s) { if (!s) return ''; var p = s.split('-'); return +p[2] + '.\u00a0' + +p[1] + '.'; }

  /* ---------- statistiky.html: tabulka ---------- */
  // premium-v1.0 (Lukáš 31. 12. 11:07, kritik): nahoře jedna věta z dat, štítky nad tabulkou vyberou sloupec (44 px),
  // na mobilu jen 3 sloupce (Tým | vybraný | Forma) bez vodorovného posouvání, zeleně jen 5 nejlepších ve vybraném sloupci.
  var MESTA = {};
  var KRATKE = { NYI: 'Islanders', NYR: 'Rangers' };   // premium-v1.2 (kritik): na 360 nic useknutého – dlouhé názvy krátce
  function odpoved(tymy) {
    var s = tymy.slice().sort(function (a, b) { return b.xgp - a.xgp; });
    if (s.length < 2) return '';
    return 'Nejvíc šancí si teď tvoří ' + (MESTA[s[0].t] || s[0].t) + ' a ' + (MESTA[s[1].t] || s[1].t) + '.';
  }
  function hlavni(tymy, d) {   // nove-stranky-v1.0: hlavní karta – tým s největším podílem šancí, pod ním nejlepší forma
    var hk = document.getElementById('stHk'); if (!hk || tymy.length < 2) return;
    var s = tymy.slice().sort(function (a, b) { return b.xgp - a.xgp; }), f = tymy.slice().sort(function (a, b) { return b.l5 - a.l5; });
    var t0 = s[0], jm = function (t) { return MESTA[t] || t; };
    hk.textContent = '';
    var k = el('p', 'tip-k'); k.appendChild(el('span', '', 'Nejvíc šancí v NHL' + (d.od ? ' · od ' + datum(d.od) : ''))); hk.appendChild(k);
    hk.appendChild(el('p', 'hk-v num', COL[0].f(t0.xgp)));
    hk.appendChild(el('p', 'hk-p', jm(t0.t) + ' má ze všech týmů největší podíl šancí ve svých zápasech.'));   // nove-stranky-v1.5 (kritik 4. kolo): číslo se ve větě neopakuje
    var r = el('div', 'hk-r'), sp = el('span', '', 'Nejlepší forma za 5 zápasů: '); sp.appendChild(el('b', '', jm(f[0].t) + ' ' + COL[6].f(f[0].l5))); r.appendChild(sp); hk.appendChild(r);   // obsah-v1.1: forma = posledních 5 zápasů (dřív 10 = skoro celé období od 2. 12., stejné číslo jako Podíl šancí)
  }
  function tabulka(box, d) {
    var tymy = d.tymy || []; tymy.forEach(function (t) { if (t.l5 == null) t.l5 = t.l10; });   // obsah-v1.1: starší sada bez l5
    var rk = poradi(tymy), st = { k: 'xgp', smer: -1 };
    box.textContent = '';
    hlavni(tymy, d);   // nove-stranky-v1.0: odpověď stránky v hlavní kartě nahoře (jako ostatní stránky), ne věta v tabulce
    // nove-stranky-v1.3 (kritik 2. kolo: jeden typ přepínače na webu): segmentový přepínač jako Body/Góly/Brankáři, na mobilu ve dvou řadách, nic useknutého
    var KR = {};
    var seg = el('div', 'seg ns-seg ns-posun st-seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Seřadit podle');   // nove-stranky-v1.4: jeden posuvný řádek
    (function (s) { function k() { s.classList.toggle('na-konci', s.scrollLeft + s.clientWidth >= s.scrollWidth - 2); } s.addEventListener('scroll', k, { passive: true }); addEventListener('resize', k); setTimeout(k, 0); })(seg);   // obsah-v1.0: bez zeslabení na konci řady
    ['xgp', 'xgf', 'xga', 'l5', 'hdf', 'fin', 'gk'].map(function (k) { return COL.filter(function (c) { return c.k === k; })[0]; }).forEach(function (c) {   // 1. řada 4 hlavní, 2. řada 3
      var b = el('button', '', KR[c.k] || c.n.replace(' ↓', '')); b.type = 'button'; b.dataset.k = c.k; b.title = c.n.replace(' ↓', '');
      b.addEventListener('click', function () { st.k = c.k; st.smer = c.up ? -1 : 1; kresli(); try { b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { } });
      seg.appendChild(b);
    });
    // nove-stranky-v1.5 (kritik 4. kolo): přepínač nad kartou jako Body/Góly a Východ/Západ (bez vnořeného podkladu)
    var st0 = box.parentNode && box.parentNode.querySelector('.st-seg'); if (st0) st0.parentNode.removeChild(st0);
    if (box.parentNode) box.parentNode.insertBefore(seg, box); else box.appendChild(seg);
    var w = el('div', 'st-wrap'), tb = el('table', 'st-tab st-tab3'); tb.setAttribute('aria-label', 'Pokročilé statistiky týmů');
    var th = el('thead'), tr = el('tr');
    var h0 = el('th', 'st-t', 'Tým'); h0.scope = 'col'; tr.appendChild(h0);
    COL.forEach(function (c) {
      var h = el('th', 'st-h'); h.scope = 'col'; h.dataset.k = c.k; var b = el('button', '', c.n); b.type = 'button'; b.dataset.k = c.k; h.appendChild(b); tr.appendChild(h);
      b.addEventListener('click', function () { if (st.k === c.k) st.smer = -st.smer; else { st.k = c.k; st.smer = c.up ? -1 : 1; } kresli(); });
    });
    th.appendChild(tr); tb.appendChild(th);
    var tbody = el('tbody'); tb.appendChild(tbody); w.appendChild(tb); box.appendChild(w);
    box.insertBefore(el('p', 'st-leg', 'Zeleně 5 nejlepších v seřazeném sloupci.'), w);   // premium-v1.3 (kritik); nove-stranky-v1.1: vysvětlivka nad tabulkou
    function kresli() {
      var druhy = st.k === 'l5' ? 'xgp' : 'l5';
      tbody.textContent = '';
      var s = tymy.slice().sort(function (a, b) { return st.smer * (a[st.k] - b[st.k]); });
      s.forEach(function (t, i) {
        var r = el('tr'), c0 = el('th', 'st-t'); c0.scope = 'row';
        c0.appendChild(el('span', 'st-n num', String(i + 1))); c0.appendChild(odz(t.t)); c0.appendChild(el('span', 'st-m', KRATKE[t.t] || MESTA[t.t] || t.t)); r.appendChild(c0);   // premium-v1.1 (kritik): zkratka + celý název jako bez předplatného
        COL.forEach(function (c) {
          var p = rk[t.t][c.k], on = c.k === st.k;
          var td = el('td', 'num' + (on ? ' on vis' : '') + (c.k === druhy ? ' vis' : '') + (on && p <= 5 ? ' top' : ''), c.f(t[c.k]));
          r.appendChild(td);
        });
        tbody.appendChild(r);
      });
      tb.querySelectorAll('thead th.st-h').forEach(function (h) {
        var on = h.dataset.k === st.k; h.classList.toggle('on', on); h.classList.toggle('vis', on || h.dataset.k === druhy);
        h.setAttribute('aria-sort', on ? (st.smer < 0 ? 'descending' : 'ascending') : 'none');
      });
      seg.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.k === st.k ? 'true' : 'false'); });
    }
    kresli();
  }
  function vysvetlivky(box) {
    box.textContent = '';
    COL.forEach(function (c) { var r = el('div', 'st-vy'); r.appendChild(el('b', '', c.n)); r.appendChild(el('span', '', c.d)); box.appendChild(r); });
  }

  /* ---------- stránka zápasu: srovnání dvou týmů ---------- */
  function srovnani(box, d) {
    var tymy = d.tymy || []; tymy.forEach(function (t) { if (t.l5 == null) t.l5 = t.l10; });   // obsah-v1.1: starší sada bez l5
    var rk = poradi(tymy), A = box.dataset.away, H = box.dataset.home;
    var ta = tymy.filter(function (t) { return t.t === A; })[0], th = tymy.filter(function (t) { return t.t === H; })[0];
    if (!ta || !th) { box.hidden = true; return; }
    var k = box.querySelector('.karta'); k.textContent = ''; var hs = box.querySelector('.sek-h span'); 
    var hl = el('div', 'st-z-h'); hl.appendChild(odz(A)); hl.appendChild(el('span', '', 'celá sezóna · zelená = lepší')); hl.appendChild(odz(H)); k.appendChild(hl);
    COL.forEach(function (c) {
      var va = ta[c.k], vh = th[c.k], la = c.up ? va > vh : va < vh, lh = c.up ? vh > va : vh < va;
      var r = el('div', 'st-z-r');   // 5 sloupců: hodnota | pořadí | ukazatel | pořadí | hodnota
      r.appendChild(el('span', 'st-z-v num' + (la ? ' lep' : ''), c.f(va))); r.appendChild(el('small', 'st-z-p num', rk[A][c.k] + '.'));
      var mm = el('span', 'st-z-m', c.n.replace(' ↓', '')); r.appendChild(mm);   // obsah-v1.0 (kritik): popisek na 1 řádek, vysvětlení v „Co znamenají řádky?“ pod řádky
      r.appendChild(el('small', 'st-z-p num', rk[H][c.k] + '.')); r.appendChild(el('span', 'st-z-v num' + (lh ? ' lep' : ''), c.f(vh)));
      k.appendChild(r);
    });
    var ot = el('details', 'ot st-z-ot'), su = el('summary', '', 'Co znamenají řádky?'); su.appendChild(el('span', 'chev')); ot.appendChild(su);   // obsah-v1.0: vysvětlení zavřené
    var vy = el('div', 'st-vys'); vysvetlivky(vy); ot.appendChild(vy); k.appendChild(ot);
    var odk = el('a', 'odk', 'Celá tabulka týmů'); odk.href = KOR + 'statistiky.html'; odk.appendChild(el('span', 'chev')); k.appendChild(odk);
    box.hidden = false;
  }

  function zamceno(box) {   // ukázka bez skutečných čísel + jedno tlačítko (data ve stránce nejsou)
    box.classList.add('st-zam'); var b = box.querySelector('.st-cta'); if (b) b.hidden = !!document.getElementById('stHk');   // nove-stranky-v1.0: na statistiky.html je tlačítko v hlavní kartě nahoře
    
  }
  function barvy(box) { try { BARVY = JSON.parse(box.dataset.barvy || '{}'); } catch (e) {} try { MESTA = JSON.parse(box.dataset.mesta || '{}'); } catch (e) {} }

  function start() {
    var tab = document.getElementById('stTab'), zap = document.getElementById('stZ'), vy = document.getElementById('stVy');
    if (vy) vysvetlivky(vy);
    if (!tab && !zap) return;
    barvy(tab || zap);
    api('me.php').then(function (ja) {
      var prem = !!(ja.ok && (ja.premium || ja.vip));
      if (prem) { var hc = document.querySelector('#stHk .st-hcta'); if (hc) hc.remove(); var hz = document.querySelector('#stHk .tip-k .zamek'); if (hz) hz.remove(); }
      if (!prem) { if (tab) zamceno(tab); if (zap) { zap.hidden = false; zamceno(zap); } return; }
      api('unlock.php', { slug: 'staty' }).then(function (u) {
        var d = u && u.ok && u.pack && u.pack.content;
        if (!d || !d.tymy) { if (tab) { tab.textContent = ''; tab.appendChild(el('p', 'txt', 'Statistiky se právě počítají. Zkus to za chvíli.')); } if (zap) zap.hidden = true; return; }
        var sub = document.getElementById('stSub'); if (sub && tab) sub.textContent = d.zapasu + ' zápasů od ' + datum(d.od);   // premium-v1.0 (kritik): podnadpis jen z dat
        if (tab) { tab.classList.remove('st-zam'); tabulka(tab, d); }
        if (zap) { zap.classList.remove('st-zam', 'rb-zam'); var zh = zap.querySelector('.st-zh'); if (zh) zh.remove(); srovnani(zap, d); }
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
