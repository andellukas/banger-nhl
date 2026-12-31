/* debata-detail-v1.3 (kritik 2. kolo): na první pohled 3 věty; zámek bez rozmazaného textu – šedé čáry a „Co se dozvíš“, jediná výzva (řádek Celá debata 249 Kč se při zámku schová).
   debata-detail-v1.1 (kritik 31. 12.): první věta tučně jako závěr, nejvýš 4 věty, zbytek pod „Víc“; zámek: 6 robotů, při otevřeném zámku se schová řádek Celá debata.
   debata-detail-v1.0 (Lukáš 31. 12. 2026 10:00: „hlavním tahákem bude detailní rozbor, PROČ tipujeme právě takhle“).
   U každého robota v Debatě k zápasu řádek „Proč takhle ›“ – po klepnutí se pod zprávou rozbalí detailní úvaha (otevřená vždy jen jedna).
   Úvahy nejsou ve stránce: přijdou ze serveru jako placená sada „uvahy-RRRR-MM-DD“ (api/unlock.php, předplatné a zkouška zdarma).
   Bez předplatného: stejný řádek se zámkem – po klepnutí rozmazaná ukázka (vymyšlený text, žádná skutečná data) a jedno tlačítko.
   Stav debaty hlásí debata.js (k.dataset.deb = 'zamek' | 'plna' + událost banger:debata). Všechno přes textContent. */
(function () {
  var k = document.querySelector('#debata .deb-k'); if (!k) return;
  var S = String.fromCharCode(47);
  var KOUC = ['Ko', 'Kouč', 'hlídá sestavy a brankáře'];
  var UKAZKA = ['Podle našeho výpočtu má jeden z týmů o několik procent vyšší šanci, než ukazují kurzy sázkovek, a právě v tom je celá výhoda.',
    'Kurz se vyplatí jen do určité hranice, pod ní už výhoda mizí a sázka nedává smysl.',
    'Rozhodnout může i brankář, únava nebo forma posledních zápasů – každá z těch věcí posune šanci o pár procent.'];
  var hotovo = false;
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function zamek() {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg');
    s.setAttribute('class', 'ico zamek'); s.setAttribute('width', '16'); s.setAttribute('height', '16'); s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('fill', 'none'); s.setAttribute('aria-hidden', 'true');
    var r = document.createElementNS(ns, 'rect'); r.setAttribute('x', '3'); r.setAttribute('y', '7'); r.setAttribute('width', '10'); r.setAttribute('height', '7'); r.setAttribute('rx', '1.5'); r.setAttribute('stroke', 'currentColor'); r.setAttribute('stroke-width', '1.5');
    var p = document.createElementNS(ns, 'path'); p.setAttribute('d', 'M5.5 7V5a2.5 2.5 0 015 0v2'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '1.5');
    s.appendChild(r); s.appendChild(p); return s;
  }
  function kdo(r) {
    if (r.classList.contains('db-v')) return 'verdikt';
    var a = r.querySelector('.db-a'), m = a && /db-a-(\w+)/.exec(a.className); return m ? m[1] : null;
  }
  function zavriVse(krome) {
    k.querySelectorAll('.db-pr[aria-expanded="true"]').forEach(function (b) { if (b !== krome) { b.setAttribute('aria-expanded', 'false'); var p = document.getElementById(b.getAttribute('aria-controls')); if (p) p.hidden = true; } });
  }
  var cit = 0;
  function tlacitko(t, panelFn, zam) {
    var b = el('button', 'db-pr' + (zam ? ' db-pr-z' : '')); b.type = 'button'; b.setAttribute('aria-expanded', 'false');
    if (zam) b.appendChild(zamek());
    b.appendChild(el('span', 'db-prt', 'Proč takhle'));
    if (zam) b.appendChild(el('small', 'db-prv', 'v předplatném'));
    b.appendChild(el('span', 'db-chev')).setAttribute('aria-hidden', 'true');
    var p = null;
    b.addEventListener('click', function () {
      if (!p) { p = panelFn(); p.id = 'db-uv-' + (++cit); p.hidden = true; b.setAttribute('aria-controls', p.id); b.parentNode.insertBefore(p, b.nextSibling); }
      var otevrit = p.hidden; zavriVse(b);
      p.hidden = !otevrit; b.setAttribute('aria-expanded', otevrit ? 'true' : 'false');
      k.classList.toggle('db-zo', zam && otevrit);   // v1.1: Celá debata 249 Kč nesoupeří se zeleným tlačítkem
      try { dispatchEvent(new Event('banger:panel')); } catch (e) { }
    });
    t.appendChild(b);
  }
  function panelUvaha(u) {
    var d = el('div', 'db-uv');
    if (u.c && u.c.length) {
      var s = el('ul', 'db-uvc');
      u.c.forEach(function (c) { var x = el('li', 'db-uvs'); x.appendChild(el('small', '', c[0])); x.appendChild(el('b', 'num', c[1])); s.appendChild(x); });
      d.appendChild(s);
    }
    var pp = u.p || [];
    pp.slice(0, 3).forEach(function (t, i) { d.appendChild(el('p', i === 0 ? 'db-uv1' : '', t)); });
    if (pp.length > 3) {
      var dal = el('div', 'db-uvd'); dal.hidden = true; pp.slice(3).forEach(function (t) { dal.appendChild(el('p', '', t)); });
      var v = el('button', 'db-vic'); v.type = 'button'; v.setAttribute('aria-expanded', 'false'); v.appendChild(el('span', '', 'Víc')); v.appendChild(el('span', 'db-chev')).setAttribute('aria-hidden', 'true');
      v.addEventListener('click', function () { var on = dal.hidden; dal.hidden = !on; v.setAttribute('aria-expanded', on ? 'true' : 'false'); v.firstChild.textContent = on ? 'Méně' : 'Víc'; });
      d.appendChild(dal); d.appendChild(v);
    }
    return d;
  }
  function panelZamek() {
    var d = el('div', 'db-uv db-uv-z');
    var rb = el('div', 'db-uvr');   // debata-detail-v1.1 (kritik): 6 robotů, 6 pohledů na zápas
    var av = el('span', 'db-uva'); av.setAttribute('aria-hidden', 'true');
    [['Šé', 'verdikt'], ['Pr', 'model'], ['Ku', 'trh'], ['Br', 'skeptik'], ['Gó', 'goly'], ['Ko', 'kouc']].forEach(function (x) { av.appendChild(el('span', 'db-a db-a-' + x[1], x[0])); });
    rb.appendChild(av); var rt = el('span', 'db-uvrt'); rt.appendChild(el('b', '', '6 robotů, 6 pohledů na zápas')); rt.appendChild(el('small', '', 'Šéftipér, Profesor, Kurzař, Brzdař, Gólomat a Kouč'));
    rb.appendChild(rt); d.appendChild(rb);
    var sk = el('div', 'db-uvsk'); sk.setAttribute('aria-hidden', 'true');
    [92, 78, 60].forEach(function (w) { var i = el('i'); i.style.width = w + '%'; sk.appendChild(i); }); d.appendChild(sk);
    var c = el('div', 'db-uvcta');
    c.appendChild(el('p', 'db-uvct', 'Co se dozvíš'));
    var ul = el('ul', 'db-uvl');
    ['Proč tip padl právě takhle – u každého ze 6 robotů', 'Od jakého kurzu se sázka vyplatí a co ji může pokazit', 'Brankáři, forma, góly a střelci k zápasu']
      .forEach(function (t) { ul.appendChild(el('li', '', t)); });
    c.appendChild(ul);
    var z = k.querySelector('a.db-z'), a = el('a', 'btn-z', 'Vyzkoušet 3 dny zdarma');
    a.href = z ? z.getAttribute('href') : '..' + S + 'ucet.html';
    c.appendChild(a); d.appendChild(c); return d;
  }
  function koucRadek(text) {
    var r = el('div', 'db-r'); var a = el('span', 'db-a db-a-kouc', KOUC[0]); a.setAttribute('aria-hidden', 'true'); r.appendChild(a);
    var t = el('div', 'db-t'); var n = el('b', '', KOUC[1]); n.appendChild(el('span', 'db-bot', 'bot')); n.appendChild(el('small', '', ' · ' + KOUC[2]));
    t.appendChild(n); t.appendChild(el('p', '', text)); r.appendChild(t); return r;
  }
  function plna() {
    var den = k.dataset.den, gid = k.dataset.gid;
    fetch(location.origin + S + 'api' + S + 'unlock.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: 'uvahy-' + den }) })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (j) {
        var zz = (((j && j.pack) || {}).content || {}).zapasy || [];
        var z = zz.filter(function (x) { return String(x.gameId) === gid; })[0]; if (!z || !z.uvahy) return;
        var u = z.uvahy;
        if (u.kouc && z.kouc && !k.querySelector('.db-a-kouc')) {
          var rr = k.querySelectorAll('.db-r'), posl = rr[rr.length - 1];
          var kr = koucRadek(z.kouc); if (posl) posl.parentNode.insertBefore(kr, posl.nextSibling); else k.appendChild(kr);
        }
        k.querySelectorAll('.db-r').forEach(function (r) {
          var x = kdo(r), t = r.querySelector('.db-t'); if (!x || !u[x] || !t || t.querySelector('.db-pr')) return;
          tlacitko(t, function () { return panelUvaha(u[x]); }, false);
        });
        k.classList.add('db-det');
      });
  }
  function zamceno() {
    var v = k.querySelector('.db-r.db-v .db-t'); if (!v || v.querySelector('.db-pr')) return;
    tlacitko(v, panelZamek, true); k.classList.add('db-det', 'db-zam');
  }
  function spust() {
    if (hotovo || !k.dataset.deb) return; hotovo = true;
    if (k.dataset.deb === 'plna') plna(); else zamceno();
  }
  document.addEventListener('banger:debata', spust);
  spust();
})();
