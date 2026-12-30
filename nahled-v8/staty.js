/* staty-v1.0 (Lukáš a Petr 30. 12. 2026 17:02): pokročilé statistiky týmů jen pro předplatitele (i ve zkoušce).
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
    { k: 'xgp', n: 'Podíl šancí', f: function (v) { return cs(v, 1) + '\u00a0%'; }, up: true, d: 'Kolik ze všech šancí v zápase (xG) měl tým na své straně. Nad 50 % = víc šancí než soupeři.' },
    { k: 'xgf', n: 'Šance na zápas', f: function (v) { return cs(v, 2); }, up: true, d: 'Očekávané góly (xG) za zápas – součet šancí ze všech střel podle místa a typu střely.' },
    { k: 'xga', n: 'Šance proti ↓', f: function (v) { return cs(v, 2); }, up: false, d: 'Kolik šancí (xG) za zápas tým pustí soupeři. Nižší číslo = lepší obrana (proto šipka ↓).' },
    { k: 'hdf', n: 'Velké šance', f: function (v) { return cs(v, 1); }, up: true, d: 'Střely z bezprostřední blízkosti brány (xG aspoň 0,15) za zápas.' },
    { k: 'fin', n: 'Zakončení', f: function (v) { return zn(v, 1); }, up: true, d: 'Góly minus šance za celé období. Hodně v plusu = kvalitní střelci, nebo štěstí, které se může otočit.' },
    { k: 'gk', n: 'Brankáři', f: function (v) { return zn(v, 1); }, up: true, d: 'Kolik gólů brankáři ubránili navíc oproti šancím soupeře. Plus = brankář drží tým.' },
    { k: 'l10', n: 'Forma', f: function (v) { return cs(v, 1) + '\u00a0%'; }, up: true, d: 'Podíl šancí v posledních 10 zápasech. Ukáže, jestli se tým zlepšuje, nebo propadá.' }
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
  function tabulka(box, d) {
    var tymy = d.tymy || [], rk = poradi(tymy), st = { k: 'xgp', smer: -1 };
    box.textContent = '';
    var w = el('div', 'st-wrap'), tb = el('table', 'st-tab'); tb.setAttribute('aria-label', 'Pokročilé statistiky týmů');
    var th = el('thead'), tr = el('tr');
    var h0 = el('th', 'st-t', 'Tým'); h0.scope = 'col'; tr.appendChild(h0);
    COL.forEach(function (c) {
      var h = el('th', 'st-h'); h.scope = 'col'; var b = el('button', '', c.n); b.type = 'button'; b.dataset.k = c.k; h.appendChild(b); tr.appendChild(h);
      b.addEventListener('click', function () { if (st.k === c.k) st.smer = -st.smer; else { st.k = c.k; st.smer = c.up ? -1 : 1; } kresli(); });
    });
    th.appendChild(tr); tb.appendChild(th);
    var tbody = el('tbody'); tb.appendChild(tbody); w.appendChild(tb); box.appendChild(w);
    function kresli() {
      tbody.textContent = '';
      var s = tymy.slice().sort(function (a, b) { return st.smer * (a[st.k] - b[st.k]); });
      s.forEach(function (t, i) {
        var r = el('tr'), c0 = el('th', 'st-t'); c0.scope = 'row';
        c0.appendChild(el('span', 'st-n num', String(i + 1))); c0.appendChild(odz(t.t)); r.appendChild(c0);
        COL.forEach(function (c) {
          var p = rk[t.t][c.k], td = el('td', 'num' + (c.k === st.k ? ' on' : '') + (p <= 5 ? ' top' : ''), c.f(t[c.k]));
          r.appendChild(td);
        });
        tbody.appendChild(r);
      });
      tb.querySelectorAll('thead button').forEach(function (b) {
        var on = b.dataset.k === st.k; b.parentNode.classList.toggle('on', on);
        b.parentNode.setAttribute('aria-sort', on ? (st.smer < 0 ? 'descending' : 'ascending') : 'none');
      });
    }
    kresli();
  }
  function vysvetlivky(box) {
    box.textContent = '';
    COL.forEach(function (c) { var r = el('div', 'st-vy'); r.appendChild(el('b', '', c.n)); r.appendChild(el('span', '', c.d)); box.appendChild(r); });
  }

  /* ---------- stránka zápasu: srovnání dvou týmů ---------- */
  function srovnani(box, d) {
    var tymy = d.tymy || [], rk = poradi(tymy), A = box.dataset.away, H = box.dataset.home;
    var ta = tymy.filter(function (t) { return t.t === A; })[0], th = tymy.filter(function (t) { return t.t === H; })[0];
    if (!ta || !th) { box.hidden = true; return; }
    var k = box.querySelector('.karta'); k.textContent = ''; var hs = box.querySelector('.sek-h span'); 
    var hl = el('div', 'st-z-h'); hl.appendChild(odz(A)); hl.appendChild(el('span', '', 'pořadí v NHL · zelená = lepší')); hl.appendChild(odz(H)); k.appendChild(hl);
    COL.forEach(function (c) {
      var va = ta[c.k], vh = th[c.k], la = c.up ? va > vh : va < vh, lh = c.up ? vh > va : vh < va;
      var r = el('div', 'st-z-r');   // 5 sloupců: hodnota | pořadí | ukazatel | pořadí | hodnota
      r.appendChild(el('span', 'st-z-v num' + (la ? ' lep' : ''), c.f(va))); r.appendChild(el('small', 'st-z-p num', rk[A][c.k] + '.'));
      r.appendChild(el('span', 'st-z-m', c.n));
      r.appendChild(el('small', 'st-z-p num', rk[H][c.k] + '.')); r.appendChild(el('span', 'st-z-v num' + (lh ? ' lep' : ''), c.f(vh)));
      k.appendChild(r);
    });
    var odk = el('a', 'odk', 'Celá tabulka týmů'); odk.href = KOR + 'statistiky.html'; odk.appendChild(el('span', 'chev')); k.appendChild(odk);
    box.hidden = false;
  }

  function zamceno(box) {   // ukázka bez skutečných čísel + jedno tlačítko (data ve stránce nejsou)
    box.classList.add('st-zam'); var b = box.querySelector('.st-cta'); if (b) b.hidden = false;
    var sub = document.getElementById('stSub'); if (sub && box.id === 'stTab') sub.textContent = 'Šance, obrana a brankáři všech 32 týmů.';
  }
  function barvy(box) { try { BARVY = JSON.parse(box.dataset.barvy || '{}'); } catch (e) {} }

  function start() {
    var tab = document.getElementById('stTab'), zap = document.getElementById('stZ'), vy = document.getElementById('stVy');
    if (vy) vysvetlivky(vy);
    if (!tab && !zap) return;
    barvy(tab || zap);
    api('me.php').then(function (ja) {
      var prem = !!(ja.ok && (ja.premium || ja.vip));
      if (!prem) { if (tab) zamceno(tab); if (zap) { zap.hidden = false; zamceno(zap); } return; }
      api('unlock.php', { slug: 'staty' }).then(function (u) {
        var d = u && u.ok && u.pack && u.pack.content;
        if (!d || !d.tymy) { if (tab) { tab.textContent = ''; tab.appendChild(el('p', 'txt', 'Statistiky se právě počítají. Zkus to za chvíli.')); } if (zap) zap.hidden = true; return; }
        var sub = document.getElementById('stSub'); if (sub) sub.textContent = 'Z ' + d.zapasu + ' zápasů od ' + datum(d.od) + ' Zelená = 5 nejlepších. Posuň do strany ›';
        if (tab) { tab.classList.remove('st-zam'); tabulka(tab, d); }
        if (zap) { zap.classList.remove('st-zam'); srovnani(zap, d); }
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
