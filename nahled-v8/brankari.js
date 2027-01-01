/* brankari-dnes-v1.2 (audit celku 31. 12., bod 5 a 6): placené údaje přímo v řádku zápasu nahoře, žádný druhý seznam pod ním.
   U předplatitele a zkoušejícího se do každého řádku zápasu (a.bz) doplní:
   - u jména brankáře šedé číslo = NAŠE pořadí ze 140 za celou sezónu (z kvality střel, které dostal – gólů chycených navíc),
   - u potvrzeného čas potvrzení („potvrzený 18:15“),
   - u nepotvrzeného řádek s dvojkou „Dvojka P. Kochetkov · šance CAR 74 % · beze změny“ a věta pro tip, jen když dvojka šanci mění.
   Sekce „Když chytá dvojka“ pod seznamem se pro předplatitele změní na krátkou vysvětlivku (dnes = kdo chytá, pořadí = sezóna).
   Nepřihlášený vidí zamčenou ukázku (ve stránce). Data jen ze sady rozbor-RRRR-MM-DD (api/unlock.php), vše přes textContent.
   brankari-dnes-v1.1 (kritik): pod procentem dvojky „šance CAR · místo 26 %“.
   brankari-dnes-v1.0 (Lukáš 31. 12. 2026 18:28): placená část stránky Brankáři. */
(function () {
  var S = String.fromCharCode(47), API = location.origin + S + 'api' + S;
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function api(c, telo) {
    var o = telo === undefined ? { credentials: 'same-origin', cache: 'no-store' } : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(telo) };
    return fetch(API + c, o).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.ok = r.ok && j.ok !== false; return j; }); }).catch(function () { return { ok: false }; });
  }
  var NB = '\u00a0';
  function zze(n) { var t = String(n); return (t.length === 3 && t[0] === '1') || /^[47]/.test(t) ? 'ze' : 'z'; }
  function pc(p) { return Math.round(p * 100) + '\u00a0%'; }
  function kratke(j) { var p = String(j || '').split(' '); return p.length > 1 ? p[0].charAt(0) + '. ' + p.slice(1).join(' ') : j; }   // jako seznam: „P. Kochetkov“
  function doplnRadek(a, z, zacal) {
    if (a.dataset.bd) return; a.dataset.bd = '1';
    var bg = a.querySelectorAll('.bg');
    z.gk.forEach(function (g, i) {
      var b = bg[i]; if (!b || !g.j) return;
      var bj = b.querySelector('.bj');
      // nove-stranky-v1.4 (kritik 3. kolo): pořadí „48. z 140“ vpravo místo „odhad“ / „potvrzený“ (potvrzení je v hlavičce zápasu)
      var st = b.lastElementChild;
      if (g.rk && st && st !== bj && !st.classList.contains('bj')) {   // nove-stranky-v1.7 (kritik 6. kolo): „48. ze 140 · odhad“ – pořadí i stav, „ze“ jako v Rozboru
        var sv = (st.textContent || '').trim(); st.className = 'bd-rk num'; st.textContent = g.rk + '.' + NB + zze(g.N) + NB + g.N; void sv;   /* kritik-v10 bod 16: vždy „48. ze 140“ (odhad/potvrzený je v hlavičce zápasu) */   /* „ze 140“ je v hlavičce sekce, jméno se musí vejít */ st.title = 'Naše pořadí ' + zze(g.N) + ' ' + g.N + ' brankářů (sezóna)'; }
    });
    // čas potvrzení do hlavičky zápasu (v řádku brankáře by se nevešlo jméno): „· potvrzeno 17:30“
    var cas = z.gk.filter(function (g) { return g.pot && g.cas; }).map(function (g) { return g.cas; }).sort().pop();
    var vsePot = z.gk.length && z.gk.every(function (g) { return g.pot; });
    // nove-stranky-v1.5: hlavička na 1 řádek – u zápasu s tipem v hlavičce a u už hraného zápasu bez „potvrzeno“
    var hl = a.querySelector('.bz-h > span'); if (hl && (cas || vsePot) && !zacal && !a.querySelector('.bz-h em')) hl.appendChild(el('span', 'bd-cas', ' · potvrzeno' + (cas ? ' ' + cas : '')));
    var dv = z.gk.filter(function (g) { return g.alt; });
    if (!dv.length || zacal) return;   // nove-stranky-v1.5: u zápasu, který už začal, jen pořadí (dvojka už nerozhoduje)
    var box = el('span', 'bd-in'), stejne = [];
    dv.forEach(function (g) {
      if (pc(g.alt.pa) === pc(g.alt.pt)) { stejne.push(kratke(g.alt.j)); return; }
      var p = el('span', 'bd-dv'); p.appendChild(el('span', '', 'Když chytá ')); p.appendChild(el('b', '', kratke(g.alt.j)));   // nove-stranky-v1.9 (kritik 8. kolo): srozumitelně
      p.appendChild(el('span', '', ': ')); var nw = el('span', 'bd-nw');   // konec věty vcelku – žádné osamělé „58 %“ na dalším řádku
      nw.appendChild(el('span', '', 'šance ' + g.t + ' ')); nw.appendChild(el('b', 'num', pc(g.alt.pa))); nw.appendChild(el('span', '', ' místo ' + pc(g.alt.pt))); p.appendChild(nw);
      box.appendChild(p);
    });
    if (stejne.length) { var q = el('span', 'bd-dv'); q.appendChild(el('span', '', (stejne.length > 1 ? 'Dvojky šanci nemění:' : 'Dvojka šanci nemění:'))); q.appendChild(el('b', 'bd-dvj', stejne.join(', '))); box.appendChild(q); }   // nove-stranky-v1.4: jména vždy na druhém řádku (CSS .bd-dvj display:block)
    var meni = dv.some(function (g) { return Math.abs(g.alt.pa - g.alt.pt) >= 0.02; });
    if (meni && z.gkVeta) box.appendChild(el('span', 'bd-v', z.gkVeta));
    a.appendChild(box);
  }
  function vysvetlivka(box, n) {   // nove-stranky-v1.0: vysvětlivka jako zavřená karta (nadpis + podnadpis), ne zeď textu
    var k = box.querySelector('.bd-k'); while (k.firstChild) k.removeChild(k.firstChild);
    box.classList.remove('rb-zam'); box.classList.add('rb-ok', 'bd-info');
    var h = box.querySelector('.sek-h h2'); if (h) h.textContent = 'Jak to číst';
    var d = el('details', 'ot bd-ot'), su = el('summary'), t = el('span', 'bd-st');
    t.appendChild(el('b', '', 'Šedé číslo u jména brankáře'));
    t.appendChild(el('small', '', 'Naše pořadí ze 140 brankářů za sezónu'));
    su.appendChild(t); su.appendChild(el('span', 'chev')); d.appendChild(su);
    d.appendChild(el('p', '', 'Počítáme ho z kvality střel, které brankář dostal: kolik gólů chytil navíc oproti průměrnému brankáři. Proto se může lišit od běžné úspěšnosti zákroků.'));
    d.appendChild(el('p', '', n ? 'U nepotvrzeného brankáře vidíš i dvojku: jakou šanci na výhru by tým měl s ní. Seznam brankářů je dnešní, pořadí sezónní.' : 'Dnes jsou všichni brankáři potvrzení, šance už počítá s nimi.'));
    k.appendChild(d);   // nove-stranky-v1.1 (kritik): v kartě jen rozbalení (+), odkaz na úspěšnost zákroků je v Co dál
  }
  function kresli(box, sady) {
    var ted = new Date().toISOString(), podle = {}, n = 0;
    sady.forEach(function (d) { (d.zapasy || []).forEach(function (z) { if (z.gk) podle[String(z.gameId)] = z; }); });
    document.querySelectorAll('main a.bz[data-gid]').forEach(function (a) {
      var z = podle[a.dataset.gid]; if (!z) return;
      doplnRadek(a, z, z.start <= ted); if (z.start > ted && z.gk.some(function (g) { return g.alt; })) n++;
      // nove-stranky-v1.5 (kritik 4. kolo): vpravo je pořadí – popisek v hlavičce sekce, stejně dnes i zítra
      var sh = a.closest('section.sek'), hs = sh && sh.querySelector(':scope > .sek-h > span'); if (hs && a.querySelector('.bd-rk')) hs.textContent = 'pořadí brankáře (' + zze(z.gk[0] && z.gk[0].N || 140) + '\u00a0' + ((z.gk[0] && z.gk[0].N) || 140) + ')';   // nove-stranky-v1.8
    });
    vysvetlivka(box, n);
    try { dispatchEvent(new Event('banger:panel')); } catch (e) { }
  }
  // nove-stranky-v1.6 (kritik 5. kolo): šipka bloku zápasu vždy uprostřed dvou řádků brankářů (i s dvojkou pod nimi)
  function sipky() {
    document.querySelectorAll('main a.bz').forEach(function (a) {
      var bg = a.querySelectorAll('.bg'), ch = a.querySelector('.bz-h > .chev'); if (bg.length < 2 || !ch) return;
      var t = a.getBoundingClientRect().top, y = (bg[0].getBoundingClientRect().top + bg[bg.length - 1].getBoundingClientRect().bottom) / 2 - t;
      a.style.setProperty('--chy', Math.round(y) + 'px');
    });
  }
  sipky(); addEventListener('resize', sipky); addEventListener('banger:panel', function () { setTimeout(sipky, 0); }); addEventListener('load', sipky);
  function start() {
    var box = document.getElementById('bdBox'); if (!box) return;
    api('me.php').then(function (ja) {
      if (!(ja.ok && (ja.premium || ja.vip))) return;   // zámek zůstává (je ve stránce)
      var dny = (box.dataset.dny || box.dataset.den || '').split(' ').filter(Boolean), sady = [], hotovo = 0;
      dny.forEach(function (d, i) {
        api('unlock.php', { slug: 'rozbor-' + d }).then(function (u) {
          sady[i] = (u && u.ok && u.pack && u.pack.content) || {};
          if (++hotovo === dny.length) kresli(box, sady);
        });
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
