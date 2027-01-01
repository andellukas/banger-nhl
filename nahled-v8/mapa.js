/* nove-stranky-v1.0 (31. 12.): celé názvy týmů (Washington místo WSH), „šance 5,0 : 3,0“ místo „očekávané góly“.
   strely-v1.0 (Lukáš 31. 12. 2026 18:28): Mapa střel u odehraného zápasu (stránka zápasu, #mapa).
   Zavřená karta (po načtení vždy zavřená): název, kdo měl víc šancí, náš xG obou týmů. Po otevření čisté kluziště (šedé čáry),
   střely jako šedé kroužky (větší = nebezpečnější), góly zeleně; hosté útočí doleva, domácí doprava; souhrn šancí, střel a gólů.
   Jen pro předplatitele a zkoušející – data přijdou jako placená sada „strely-RRRR-MM-DD“ (api/unlock.php). Žádné barvy týmů. */
(function () {
  var S = String.fromCharCode(47), API = location.origin + S + 'api' + S, NS = 'http://www.w3.org/2000/svg';
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function sv(t, a) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function api(c, telo) {
    var o = telo === undefined ? { credentials: 'same-origin', cache: 'no-store' } : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(telo) };
    return fetch(API + c, o).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.ok = r.ok && j.ok !== false; return j; }); }).catch(function () { return { ok: false }; });
  }
  function ds(x, d) { return Number(x).toLocaleString('cs-CZ', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  var TR = ['1. třetina', '2. třetina', '3. třetina', 'prodloužení'];

  function kluziste(m, A, H) {
    var s = sv('svg', { viewBox: '-101 -43.5 202 87', class: 'mp-svg', role: 'img', 'aria-label': 'Mapa střel: ' + A + ' útočí doleva, ' + H + ' doprava, zeleně góly' });
    var c = 'mp-c';
    s.appendChild(sv('rect', { x: -100, y: -42.5, width: 200, height: 85, rx: 28, class: c }));
    [[-25, 'mp-c'], [25, 'mp-c'], [0, 'mp-c mp-st']].forEach(function (x) { s.appendChild(sv('line', { x1: x[0], y1: -42.5, x2: x[0], y2: 42.5, class: x[1] })); });
    [-89, 89].forEach(function (x) { s.appendChild(sv('line', { x1: x, y1: -38.5, x2: x, y2: 38.5, class: 'mp-c mp-t' })); s.appendChild(sv('path', { d: x > 0 ? 'M89 -4 A4 4 0 0 0 89 4' : 'M-89 -4 A4 4 0 0 1 -89 4', class: 'mp-c mp-t' })); });
    s.appendChild(sv('circle', { cx: 0, cy: 0, r: 15, class: 'mp-c mp-t' }));
    [[-69, -22], [-69, 22], [69, -22], [69, 22]].forEach(function (p) { s.appendChild(sv('circle', { cx: p[0], cy: p[1], r: 15, class: 'mp-c mp-t' })); });
    var gol = [];
    (m.s || []).forEach(function (x) {   // [x, y, domácí, gól, xG, třetina]; tým útočí na bránu vpravo → hosté zrcadlově doleva
      var dom = x[2] === 1, px = Math.max(-98, Math.min(98, dom ? x[0] : -x[0])), py = Math.max(-41, Math.min(41, dom ? x[1] : -x[1]));
      var r = 1.1 + 5 * Math.sqrt(Math.max(0, x[4]));
      var k = sv('circle', { cx: px, cy: py, r: r.toFixed(2), class: x[3] ? 'mp-g' : 'mp-s' });
      if (x[3]) gol.push(k); else s.appendChild(k);
    });
    gol.forEach(function (k) { s.appendChild(k); });   // góly navrch
    return s;
  }

  function telo(m, A, H) {
    var b = el('div', 'rb-b mp-b');
    var sm = el('div', 'mp-sm'); sm.appendChild(el('span', '', '\u2190 ' + A + ' útočí')); sm.appendChild(el('span', '', H + ' útočí \u2192')); b.appendChild(sm);
    b.appendChild(kluziste(m, A, H));
    var leg = el('p', 'mp-leg'); var i1 = el('i', 'mp-li mp-lg'); var i2 = el('i', 'mp-li mp-ls');
    leg.appendChild(i1); leg.appendChild(document.createTextNode('gól')); leg.appendChild(i2); leg.appendChild(document.createTextNode('střela · větší = nebezpečnější'));
    b.appendChild(leg);
    var t = el('div', 'mp-t3');
    var hl = el('div', 'mp-tr mp-th'); hl.appendChild(el('b', '', A)); hl.appendChild(el('span', '', '')); hl.appendChild(el('b', '', H)); t.appendChild(hl);
    [['Šance na gól', ds(m.xg.a || 0, 1), ds(m.xg.h || 0, 1), (m.xg.a || 0) - (m.xg.h || 0)], ['Střely', m.n.a, m.n.h, m.n.a - m.n.h], ['Góly', m.g.a, m.g.h, m.g.a - m.g.h]].forEach(function (r) {
      var d = el('div', 'mp-tr'); d.appendChild(el('b', 'num' + (r[3] > 0 ? ' lep' : ''), String(r[1]))); d.appendChild(el('span', '', r[0])); d.appendChild(el('b', 'num' + (r[3] < 0 ? ' lep' : ''), String(r[2]))); t.appendChild(d);
    });
    b.appendChild(t);
    if (m.goly && m.goly.length && !document.getElementById('golyS')) {   // brankari-dnes-v1.2 (audit 7): góly jsou zdarma nad mapou
      var g = el('div', 'mp-gl');
      m.goly.forEach(function (x) { var r = el('div', 'mp-gr'); var pr = Math.max(1, x[0] || 1), sk = x[3]; if (sk && sk >= (pr - 1) * 1200) sk -= (pr - 1) * 1200;   // nove-stranky-v1.8: čas v rámci třetiny
      r.appendChild(el('small', '', TR[Math.min(3, pr - 1)] + (sk ? ' ' + Math.floor(sk / 60) + ':' + ('0' + sk % 60).slice(-2) : ''))); r.appendChild(el('span', '', (x[2] || 'gól') + ' (' + (x[1] ? H : A) + ')')); g.appendChild(r); });
      b.appendChild(g);
    }
    b.appendChild(el('p', 'mp-p', 'Šance = kolik gólů by tým podle svých střel měl dát (místo a typ střely, náš výpočet). Střely = na branku i vedle, bez zblokovaných a bez nájezdů.'));
    return b;
  }

  function start() {
    var box = document.getElementById('mapa'); if (!box) return;
    var A = box.dataset.awayN || box.dataset.away, H = box.dataset.homeN || box.dataset.home, den = box.dataset.den, gid = box.dataset.gid;   // nove-stranky-v1.0: celé názvy týmů místo zkratek
    api('me.php').then(function (ja) {
      if (!(ja.ok && (ja.premium || ja.vip))) return;   // bez předplatného zůstane zámek
      api('unlock.php', { slug: 'strely-' + den }).then(function (u) {
        var zz = u && u.ok && u.pack && u.pack.content && u.pack.content.zapasy, m = zz && zz[gid];
        var k = box.querySelector('.karta'); k.textContent = '';
        box.classList.remove('rb-zam');
        if (!m) { var vc = new Date(Date.now() - 36e5 * 30).toISOString().slice(0, 10); if (den < vc) { box.hidden = true; return; } var r0 = el('div', 'rb-r'); var t0 = el('span', 'rb-t'); t0.appendChild(el('small', '', 'Kde se střílelo')); t0.appendChild(el('span', 'rb-h', 'Hotová do 2 hodin po zápase')); r0.appendChild(t0); k.appendChild(r0); return; }
        var dt = el('details', 'rb-d mp-d'), su = el('summary'), tt = el('span', 'rb-t');
        var rozdil = (m.xg.h || 0) - (m.xg.a || 0);
        tt.appendChild(el('small', '', 'Kde se střílelo · šance na gól'));   /* nove-stranky-v1.3 (kritik 2. kolo): číslo vpravo u hlavního řádku, kontext ve štítku */
        tt.appendChild(el('span', 'rb-h', Math.abs(rozdil) < 0.4 ? 'Šance byly vyrovnané' : 'Víc šancí měl ' + (rozdil > 0 ? H : A)));
        su.appendChild(tt); su.appendChild(el('span', 'rb-c num mp-hc', ds(m.xg.a || 0, 1) + '\u00a0:\u00a0' + ds(m.xg.h || 0, 1)));   /* kritik: menším šedým, ať se neplete se skóre */ su.appendChild(el('span', 'rb-plus'));
        su.querySelector('.rb-plus').setAttribute('aria-hidden', 'true');
        dt.appendChild(su); dt.appendChild(telo(m, A, H)); dt.open = true; k.appendChild(dt);   // nove-stranky-v1.4 (kritik 3. kolo): předplatitel vidí mapu rovnou (nikdy méně než nepřihlášený s náhledem)
        dt.addEventListener('toggle', function () { try { dispatchEvent(new Event('banger:panel')); } catch (e) { } });
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
