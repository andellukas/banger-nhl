// klub-v1.0 (Lukáš 30. 12. 11:50: „klub, který je lákadlo, nikde nevidím… potřebuje to být propojené a dávat smysl jako celek“)
// Jedno pravidlo: Tipy = dnešek, Klub = lidi (stránka telegram.html), Jak sázet (bankroll.html) = nástroj, Účet = já a moje předplatné.
// Podle stavu (bez účtu / zkouška nebo předplatné bez Telegramu / připojený Telegram) upraví:
//  - stránku telegram.html (prodej → „Připoj Telegram“ → „Otevřít kanál / Otevřít klub“ + soutěž),
//  - menu (zkoušející a předplatitel má „Klub“ místo „Brankáři“),
//  - řádek pod Tipem dne na úvodu (Propojit Telegram → Klub a soutěž) a přivítání po registraci (?vitej=1).
(function () {
  var S = String.fromCharCode(47), KOR = location.origin + S, K = 'banger_tg', H = document.documentElement;
  function api(c, telo) {
    var o = telo === undefined ? { credentials: 'same-origin' } : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(telo) };
    return fetch(KOR + 'api' + S + c, o).then(function (r) { return r.json().catch(function () { return {}; }); }).catch(function () { return {}; });
  }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function stav() {
    try { var c = JSON.parse(sessionStorage.getItem(K) || 'null'); if (c && Date.now() - c.t < 6e4 && !/vitej=1/.test(location.search)) return Promise.resolve(c); } catch (e) { }
    return api('me.php').then(function (me) {
      var s = { t: Date.now(), prem: !!(me && me.email && (me.premium || me.vip)), tg: !!(me && me.telegram), conn: !!(me && me.vip_telegram), url: '', klub: '' };
      if (!s.prem || !s.tg || !s.conn) return s;
      return api('vip-pozvanka.php', {}).then(function (r) { s.url = (r && r.url) || ''; s.klub = (r && r.klub_url) || ''; return s; });
    }).then(function (s) { try { sessionStorage.setItem(K, JSON.stringify(s)); } catch (e) { } return s; });
  }
  function pripojit(btn) {
    var puv = btn.textContent; btn.textContent = 'Chvíli…';
    api('vip-pozvanka.php', {}).then(function (r) { var cil = r && (r.propojit_url || r.url); if (cil) { try { sessionStorage.removeItem(K); sessionStorage.setItem('banger_tg_cekam', '1'); } catch (e) { } location.href = cil; } else btn.textContent = 'Telegram teď neodpovídá, zkus to za minutu'; setTimeout(function () { if (btn.textContent !== puv && !(r && (r.url || r.propojit_url))) btn.textContent = puv; }, 4000); });
  }
  var SOUTEZ = 'V klubu napíšeš jen tým, který podle tebe vyhraje, třeba Boston. Robot tip zapíše a ráno vyhodnotí. Kdo za měsíc tipne aspoň 10× a trefí víc než BANGER, má měsíc předplatného zdarma.';   // klub-novacek-v1.0: bez lomítek

  function menu(s) {   // zkoušející a předplatitel: Klub místo Brankářů (brankáři jsou u každého zápasu)
    if (!s.prem) return;
    document.querySelectorAll('.hl nav.zal a').forEach(function (a) {
      if (!/kdo-chyta-dnes\.html/.test(a.getAttribute('href') || '')) return;
      a.setAttribute('href', (a.getAttribute('href') || '').replace('kdo-chyta-dnes.html', 'telegram.html')); a.textContent = 'Klub';
      if (/telegram\.html$/.test(location.pathname)) a.setAttribute('aria-current', 'page'); else if (/kdo-chyta-dnes/.test(location.pathname)) a.removeAttribute('aria-current');
    });
  }

  function stranka(s) {   // telegram.html = domov klubu
    if (!/telegram\.html$/.test(location.pathname) || !s.prem) return;
    var main = document.querySelector('main'); if (!main || main.querySelector('.v10-klub')) return;
    var h1 = main.querySelector('.tit h1'), pp = main.querySelector('.tit p');
    if (pp) pp.textContent = s.conn ? 'Tipy do mobilu a debata s ostatními.' : 'Máš to v Premium. Stačí se připojit.';
    var k = el('section', 'karta tip hk v10-klub');
    var kk = el('p', 'tip-k'); kk.appendChild(el('span', '', s.conn ? 'Připojeno · součást Premium' : 'Součást Premium')); k.appendChild(kk);
    k.appendChild(el('h2', '', s.conn ? 'Kanál s tipy a klub' : 'Propoj Telegram s účtem'));
    k.appendChild(el('p', 'hk-p', s.conn ? 'Tip přijde do mobilu, jakmile jsou jistí brankáři.' : 'V Telegramu zmáčkni Start. Hotovo.'));
    var ak = el('div', 'akce v10-klub-akce');
    if (s.conn) {
      var a1 = el('a', 'btn-z', 'Otevřít kanál'); a1.href = s.url || '#'; if (!s.url) a1.addEventListener('click', function (e) { e.preventDefault(); pripojit(a1); }); ak.appendChild(a1);
      if (s.klub) { var a2 = el('a', 'btn-s', 'Otevřít klub'); a2.href = s.klub; ak.appendChild(a2); }
    } else if (s.tg) {
      var b = el('button', 'btn-z', 'Propojit Telegram'); b.type = 'button'; b.addEventListener('click', function () { pripojit(b); }); ak.appendChild(b);
    } else ak.appendChild(el('p', 'cena', 'Telegram právě zapínáme. Dáme ti vědět.'));
    k.appendChild(ak);
    if (!s.conn) {   // klub-novacek-v1.3: kdo Telegram nemá
      var nt = el('p', 'v10-tg-nema', 'Nemáš Telegram? Je zdarma: '); var nta = el('a', '', 'telegram.org'); nta.href = 'https://telegram.org'; nta.rel = 'nofollow noopener'; nta.target = '_blank'; nt.appendChild(nta); k.appendChild(nt);
    }
    var tit = main.querySelector('.tit'); (tit || main.firstElementChild).insertAdjacentElement('afterend', k);
    H.classList.add('klub-prem', s.conn ? 'klub-conn' : 'klub-zk');   // klub-novacek-v1.2: první obrazovka podle stavu (v8.css)
    var dlz = main.querySelector('.klub-l');   // klub-premium-v1.1: plochý seznam místo dlaždic (dřív .klub-dl)
    if (dlz) k.insertAdjacentElement('afterend', dlz);
    var soutez = main.querySelector('.v10-soutez'); if (soutez) (dlz || k).insertAdjacentElement('afterend', soutez);
    var k1 = soutez && soutez.querySelector('.kr small');   // klub-novacek-v1.3: krok 1 podle stavu, jen text (tlačítka jsou nahoře)
    if (k1) k1.textContent = s.conn ? 'Jsi připojený – klub otevřeš tlačítkem nahoře.' : (s.tg ? 'Klepni nahoře na „Propojit Telegram“. Robot tě pustí dovnitř.' : 'Telegram právě zapínáme. Dáme ti vědět.');
    // klub-novacek-v1.3: dlaždice Tipy do mobilu a Klub vedou rovnou do kanálu / klubu, nepřipojený je propojí
    [['.dl-tipy', s.url], ['.dl-klub', s.klub]].forEach(function (x) {
      var d = main.querySelector(x[0]); if (!d) return;
      if (s.conn && x[1]) { d.href = x[1]; d.target = '_blank'; d.rel = 'noopener'; }
      else if (s.tg) { d.href = '#'; d.addEventListener('click', function (e) { e.preventDefault(); var bb = k.querySelector('.v10-klub-akce button'); if (bb) pripojit(bb); }); }
    });   // klub-v1.1: soutěž je na stránce pro všechny, přesune se hned pod kartu
    // prodejní části pro toho, kdo už má, pryč
    main.querySelectorAll('.vipz, .tg-kroky').forEach(function (x) { x.style.setProperty('display', 'none', 'important'); });
    main.querySelectorAll('section.sek').forEach(function (x) { var h = x.querySelector('.sek-h h2'); if (h && /Proč nám věřit/.test(h.textContent)) x.style.setProperty('display', 'none', 'important'); });
    if (s.conn) main.querySelectorAll('section.sek').forEach(function (x) { var h = x.querySelector('.sek-h h2'); if (h && /Časté otázky/.test(h.textContent)) x.style.setProperty('display', 'none', 'important'); });   // klub-v1.2: připojenému neprodávat
    main.querySelectorAll('details.ot').forEach(function (d) { if (/Platí se za Telegram|Je to jistá výhra/.test(d.textContent)) d.style.setProperty('display', 'none', 'important'); });
  }

  function uvod(s) {   // řádek pod Tipem dne podle stavu + přivítání po registraci
    if (!s.prem) return;
    document.querySelectorAll('main section.sek').forEach(function (x) { var h = x.querySelector('.sek-h h2'); if (h && h.textContent.trim() === 'Klub' && document.querySelector('.v10-tgk')) x.style.setProperty('display', 'none', 'important'); });   // klub-v1.2: na úvodu jen jedno místo pro Klub
    var nv = document.querySelector('.v10-tgk'); if (!nv) return;
    var a = nv.querySelector('a.odk'); if (!a) return;
    a.setAttribute('href', KOR + 'telegram.html');
    while (a.firstChild) a.removeChild(a.firstChild);
    var t = el('span', 'v10-tgk-t'); t.appendChild(el('b', '', s.conn ? 'Klub a soutěž měsíce' : 'Propojit Telegram a klub'));
    t.appendChild(el('small', '', s.conn ? 'Tipuj s ostatními o měsíc zdarma' : 'Tipy do mobilu, debata s Petrem, soutěž o měsíc zdarma')); a.appendChild(t);
    a.appendChild(el('span', 'chev'));
    if (/vitej=1/.test(location.search) && !nv.querySelector('.v10-vitej')) {
      var v = el('p', 'v10-vitej'); v.appendChild(el('b', '', 'Vítej! 3 dny máš všechno.')); v.appendChild(document.createTextNode(' Začni Telegramem a klubem, ať ti tipy chodí samy.'));
      nv.insertBefore(v, nv.firstChild);
    }
  }

  function vse() { stav().then(function (s) { menu(s); stranka(s); uvod(s); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vse); else vse();
  addEventListener('load', function () { setTimeout(function () { stav().then(function (s) { menu(s); uvod(s); }); }, 150); });   // plocha2 kreslí řádek Telegram až po načtení
  addEventListener('banger:ja', function () { try { sessionStorage.removeItem(K); } catch (e) { } vse(); });
})();

/* klub-v1.3: po návratu z Telegramu (propojení přes robota) jednou obnovit stav */
document.addEventListener('visibilitychange', function () { try { if (document.visibilityState === 'visible' && sessionStorage.getItem('banger_tg_cekam')) { sessionStorage.removeItem('banger_tg_cekam'); sessionStorage.removeItem('banger_tg'); setTimeout(function () { location.reload(); }, 1500); } } catch (e) { } });
