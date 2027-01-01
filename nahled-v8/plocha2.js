// stavy-v1.0 (noc 1. 1. 2027): jeden společný dotaz na stav účtu – plocha2, klub, debata, rozbor, predplatne… volají /api/me.php každý sám
// (3–6× na stránku). Prvních 10 s dostanou všichni kopii jedné odpovědi; každé POST na /api/ (přihlášení, odhlášení, nákup…) ji zahodí.
(function () {
  if (!window.fetch || window.BANGER_ME_SDILENY) return; window.BANGER_ME_SDILENY = true;
  var puv = window.fetch.bind(window), drz = null, kdy = 0;
  window.fetch = function (u, o) {
    var url = typeof u === 'string' ? u : (u && u.url) || '', m = ((o && o.method) || (u && u.method) || 'GET').toUpperCase();
    if (/\/api\//.test(url) && m !== 'GET') { drz = null; return puv(u, o); }
    if (!/\/api\/me\.php(\?|$)/.test(url) || m !== 'GET') return puv(u, o);
    if (!drz || Date.now() - kdy > 1e4) { kdy = Date.now(); drz = puv(u, o); drz.catch(function () { drz = null; }); }
    return drz.then(function (r) { return r.clone(); });
  };
})();
// BANGER plocha2 v8-28.0 (data-p2-bez-dopln, Bankroll v menu) / v8-25.0 (předplatitel bez prodejních bloků) / v8-24.0 (stránka uvnitř aplikace bez hlavičky webu) / v8-23.0 (dlaždice metodiky s nadpisem jeden celek) / v8-21.0 (Výsledky: graf menší, Vyzkoušej celé na první obrazovce; graf roste nejvýš na 120 px) / v8-19.4 (volné místo dostane graf na první obrazovce) / v8-19.3 (bez odebírání výplně při posunu a bez přepočtu při schování lišty prohlížeče) / v8-15.3 (appka: doplnění i do jednoho obalu, uvnitř okrajů) / v8-15.2 (patička celá nebo pod okrajem, doplnění i před patičku) / v8-15.1 (kritik: sloučit s Co dál, žádný osamělý řádek, nenafukovat kartu) / v8-15.0 (Lukáš 24. 12. 0:33: „žádné obří mezery, místo vyplnit něčím užitečným“) – volné místo na první obrazovce
// nejdřív vyplní řádky „Další na BANGERu“ (šablona #p2-dopln, jen celé řádky, nic na aktuální stránku ani dvakrát), teprve zbytek jde do mezer.
// v8-11.1 (dřív v8-8.1) / app-v1.67 – jednoplochová první obrazovka (Lukáš 15. 12. 18:17 a 16. 12. 14:51).
// Na mobilu první obrazovka končí celým prvkem (řádkem nebo celou krabicí), nikdy useknutým, a bez díry.
// Volné místo se nedává do jedné natažené karty (kritik 13. kolo: „díry“), ale rozdělí se po pár px
// do všech mezer nad okrajem. Když je to výhodnější, mezery se naopak o pár px zmenší a další řádek se vejde celý.
// Nahrazuje staré dorovnávací skripty (prejeti.js fit, pojistka.js, úvod, zápas, Výsledky, appka) – ty se při BANGER_P2 nespustí.
// v8-24.0 (Lukáš 27. 12. 19:13: „buď jsem v aplikaci, nebo na stránkách“): stránka otevřená uvnitř aplikace (detail zápasu ve vrstvě)
// je bez hlavičky a patičky webu; odkaz na účet nebo nákup přepne aplikaci na její Účet, nic neskáče na web.
(function () {
  var vApp = false; try { vApp = window.top !== window && window.top.BANGER_APP === true; } catch (e) { }
  if (!vApp) return;
  document.documentElement.classList.add('v-app');
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var h = a.getAttribute('href') || '';
    var cesta = ''; try { cesta = new URL(a.href).pathname; } catch (x) { }
    if (cesta === String.fromCharCode(47) || /index\.html$/.test(cesta)) { e.preventDefault(); try { window.top.postMessage({ banger: 'zpet' }, location.origin); } catch (x) { } return; }   // „Zápasy“ = zpět do aplikace
    if (/ucet\.html|nahled\/app|\/app\/|#ucet/.test(h)) { e.preventDefault(); try { window.top.postMessage({ banger: 'ucet', href: a.href }, location.origin); } catch (x) { } }
    else if (a.target === '_blank') a.removeAttribute('target');
  }, true);
})();
// predplatne-v1.0: řádky seznamu předplatného (.pp-r) nejsou odkaz na Tip dne – v Ceníku se tlačítko nemění na „Celý rozbor tipu“.
// v8-25.0 (Lukáš 27. 12. 20:04): kdo má předplatné nebo zkušební 3 večery, nevidí na webu „Vyzkoušet zdarma“ ani nabídky na 249\u00a0Kč.
// Stav účtu z api/me.php (na 10 min v sessionStorage, ať se stránka neprokresluje); prodejní bloky se schovají, první obrazovka se přepočítá.
(function () {
  if (location.pathname.indexOf('nahled') >= 0 && location.pathname.indexOf('app') >= 0) return;   // aplikace má vlastní účet
  var K = 'banger_ja', S = String.fromCharCode(47), H = document.documentElement;
  function nastav(p, z) { H.classList.toggle('ja-prem', !!p); H.classList.toggle('ja-zkus', !!p && !z); }   // ja-zkus = zkušební 3 večery (ještě nezaplatil)
  var DO = '', DU = '', PL = false, NE = false, EM = true;   // EM = e-maily na serveru zapnuté (jeden-seznam-v1.0, hláška Platby spouštíme brzy)   // DU = přesný konec zkoušky (konec-zkousky-v1.0)
  // konec-zkousky-v1.0: posledních 24 h zkoušky místo data přesný čas („Zkouška končí dnes v 18:00.“)   // NE = neomezené členství (ucet-neomezene-v1.0)   // v8-28.2 (kritik 2. kolo): do kdy běží zkušební dny – zkoušející to vidí u nabídky předplatného
  function posl() { var d = utcD(DU); if (!d) return ''; var t = new Date(), zb = d - t; if (!(zb > 0 && zb < 864e5)) return ''; var pd = praha(d), pt = praha(t); return 'Zkouška končí ' + (pd.d === pt.d ? 'dnes' : 'zítra') + ' v\u00a0' + pd.h + ':' + ('0' + pd.mi).slice(-2) + '.'; }
  // stavy-v1.0 (noc 1. 1. 2027): premium_until je ve světovém čase (databáze +00:00) – číst jako UTC, ukazovat v českém čase
  function utcD(x) { var m = /^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)(?::(\d\d))?/.exec(String(x || '')); return m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0))) : null; }
  function praha(d) { try { var o = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).forEach(function (x) { o[x.type] = x.value; }); return { y: +o.year, m: +o.month, d: +o.day, h: (+o.hour) % 24, mi: +o.minute }; } catch (e) { return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), h: d.getHours(), mi: d.getMinutes() }; } }
  function dat(x) { var d = utcD(x); if (!d) return ''; var p = praha(d); return p.d + '.\u00a0' + p.m + '.\u00a0' + p.y; }
  // jeden-seznam-v1.0 (kritik celku): vlastní výsledek zkoušky – kolik našich tipů vyšlo od začátku zkoušky (3 dny před koncem) do teď / do konce.
  // Vrátí „4\u00a0z\u00a05“ jen když vyšla aspoň polovina (na prodejních místech nic negativního), jinak ''. Stejný výpočet jako Účet (ucet.js).
  function vysledekZk(pu) {
    var d = utcD(pu); if (!d) return Promise.resolve('');
    var od = praha(new Date(d - 3 * 864e5)), dok = praha(new Date(Math.min(d, Date.now())));
    var p2 = function (x) { return ('0' + x).slice(-2); }, odS = od.y + '-' + p2(od.m) + '-' + p2(od.d), doS = dok.y + '-' + p2(dok.m) + '-' + p2(dok.d);
    return fetch(location.origin + S + 'nahled' + S + 'data' + S + 'tipy.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var hr = ((j && j.tipy) || []).filter(function (x) { return x.tip && x.profit != null && x.gameDate >= odS && x.gameDate <= doS; });
      var v = hr.filter(function (x) { return x.profit > 0; }).length, n = hr.length; if (!n || v * 2 < n) return '';
      var ze = (n === 12 || n === 13 || n === 14 || n === 17 || /^[2347]/.test(String(n)) || (n >= 100 && n < 200)) ? 'ze' : 'z';
      return v + '\u00a0' + ze + '\u00a0' + n;
    }).catch(function () { return ''; });
  }
  // (F) zkoušející na úvodu: pod kartou Tip dne jeden řádek „Během tvé zkoušky zatím vyšlo 2 ze 2 tipů.“ (jen když aspoň polovina)
  function zkRadek() {
    if (!H.classList.contains('ja-zkus') || document.getElementById('zkUvDk') || !/^\/(index\.html)?$/.test(location.pathname)) return;
    var m = document.querySelector('main'), hero = m && m.querySelector('.hk, .karta.tip'); if (!hero) return;
    vysledekZk(DU).then(function (r) {
      if (!r || document.getElementById('zkUvDk')) return;
      var p = document.createElement('p'); p.id = 'zkUvDk'; p.className = 'zk-uv-dk'; p.appendChild(document.createTextNode('Během tvé zkoušky zatím vyšlo '));
      var b = document.createElement('b'); b.textContent = r; p.appendChild(b); p.appendChild(document.createTextNode(' tipů.'));
      hero.insertAdjacentElement('afterend', p);
    });
  }
  try { var c = JSON.parse(sessionStorage.getItem(K) || 'null'); if (c && Date.now() - c.t < 6e5) { nastav(c.p, c.z || c.n); DO = c.d || ''; DU = c.u || ''; PL = !!c.pl; NE = !!c.n; } } catch (e) { }
  function prodejni(a) { var h = a.getAttribute('href') || ''; return /ucet\.html/.test(h) && !/koupit=vip/.test(h) || /cenik\.html/.test(h) && a.closest('.akce,.nab,.gar-k'); }
  function uklid() {
    if (!H.classList.contains('ja-prem')) return;
    document.querySelectorAll('main .db-v .db-t p').forEach(function (p) { if (/Odemkni na 3 dny zdarma\./.test(p.textContent)) p.textContent = p.textContent.replace(/Odemkni na 3 dny zdarma\./, H.classList.contains('ja-zkus') ? 'Ve zkoušce to máš odemčené.' : 'Máš to v předplatném.'); });
    document.querySelectorAll('main a[href]').forEach(function (a) {
      if (!prodejni(a)) return;
      if (a.closest('.tip-k') && a.closest('section.karta.blok')) return;   // zámek u doporučení odemyká debata.js
      if (a.closest('.vipz')) {   // v8-28.1 (kritik): na stránce Telegram má předplatitel i zkoušející rovnou Připojit
        a.textContent = 'Propojit Telegram'; a.setAttribute('href', location.origin + S + 'ucet.html');
        var cp = a.parentNode.querySelector('.cena'); if (cp) cp.textContent = 'Klepni a robot tě pustí do kanálu i do klubu.';
        return;
      }
      if (a.classList.contains('db-z')) {   // Lukáš 20:09: kdo má předplatné nebo zkušební dny, má z ukázky rovnou otevřít debatu
        if (a.closest('[data-gid]')) return;   // u zápasu ji celou doplní debata.js
        var tipA = document.querySelector('.hk a[href*="zapas"], .karta.tip a[href*="zapas"]');
        if (!tipA) { a.style.display = 'none'; return; }
        a.setAttribute('href', tipA.getAttribute('href').split('#')[0] + '#debata');
        var zm = a.querySelector('.zamek'); if (zm) zm.remove();
        var zt = a.querySelector('.db-zt'); if (zt) zt.textContent = 'Debata k dnešnímu Tipu dne';
        var go = a.querySelector('.db-go'); if (go) go.textContent = 'Otevřít';
        return;
      }
      var akce = a.closest('.akce'), hero = a.closest('.hk, .karta.tip, .plan-h');
      // v10-0.21 (kritik 3. kolo – příčina: celá sekce se schovala kvůli prodejnímu odkazu): u Kdo dá gól schovat jen odkaz, sekci nechat – odemkne ji debata.js
      var gs = a.closest('section.sek'); if (gs && gs.querySelector('.karta.gt')) { (akce || a).style.display = 'none'; return; }
      if (a.closest('#stZ, #stTab')) return;
      if (a.closest('#rozbor, #sdBox')) return;   // rozbor-v1.0: zámek Rozboru a Střelců dne odemkne rozbor.js (sekce se nesmí schovat)   // staty-v1.0: zámek Pokročilých statistik schová/odemkne staty.js (dřív se kvůli odkazu schovala celá sekce)
      if (H.classList.contains('ja-zkus') && /^(ucet\.html|\.\.\/ucet\.html)/.test(a.getAttribute('href') || '') && a.classList.contains('btn-z') && !a.closest('section.karta.blok')) {
        // Lukáš 20:06: zkoušející ještě nezaplatil – předplatné nabídnout můžeme, „zdarma“ už ne
        var sz = a.closest('section.sek'), nh = sz && sz.querySelector('.sek-h');
        if (sz && nh && /zdarma/i.test(nh.textContent)) { sz.style.display = 'none'; return; }
        // predplatne-v1.6 (Lukáš 31. 12. 11:41): tlačítka nákupu vidět vždy stejně jako při zapnutém placení; bez placení klepnutí jen ukáže „Platby spouštíme brzy“ (klepnutí řeší posluchač níž)
        a.textContent = 'Pokračovat za 249\u00a0Kč měsíčně'; a.setAttribute('href', location.origin + S + 'ucet.html?koupit=premium_month');   // stejná cesta jako tlačítko Koupit v Účtu (ucet.js → pay.php → GoPay)
        if (a.closest('.plan-h') && !a.parentNode.querySelector('.pp-dalsi')) { var dl = document.createElement('a'); dl.className = 'btn-s pp-dalsi'; dl.href = location.origin + S; dl.textContent = 'Ukázat dnešní tipy'; a.parentNode.insertBefore(dl, a.nextSibling); }   // predplatne-v1.2: v Ceníku hlavní Předplatit + vedlejší tipy
        var bl = a.closest('.akce, .nab, .gar-k') || a.parentNode;
        var prv = true, zt0 = hero && hero.querySelector('a[href*="zapas"]:not(.pp-r)');
        bl.querySelectorAll('.cena, .gar, .cen-o').forEach(function (x) { var y = x.closest('.cena, .gar') || x; if (prv && DO && y.matches('.cena, .gar')) { y.textContent = posl() ? posl() + (zt0 ? '' : ' Pak 249\u00a0Kč měsíčně, nic se samo nezaplatí.') : zt0 ? 'Do ' + DO + ' máš odemčené všechno.' : 'Zkušební dny do ' + DO + '. Pak 249\u00a0Kč měsíčně, nic se samo nezaplatí.'; prv = false; } else y.style.display = 'none'; });
        if (zt0 && DO && !document.querySelector('.v10-tgk')) { var hk = bl.closest('.karta'); if (hk) { var nv = document.createElement('nav'); nv.className = 'karta v10-tgk'; var tgl = document.createElement('a'); tgl.className = 'odk'; tgl.href = location.origin + S + 'ucet.html#telegram'; tgl.textContent = 'Propojit Telegram'; var tch = document.createElement('span'); tch.className = 'chev'; tgl.appendChild(tch); nv.appendChild(tgl); hk.insertAdjacentElement('afterend', nv); } }   // v10-0.37 (kritik 10. kolo): Telegram pod hlavní kartou, v kartě jen jedna výzva
        return;
      }
      if (akce && a.closest('.plan-h') && !H.classList.contains('ja-zkus')) {   // predplatne-v1.2: předplatitel v Ceníku vidí stav, žádné tlačítko k nákupu
        akce.textContent = ''; var pa = document.createElement('p'); pa.className = 'pp-aktivni'; pa.textContent = NE ? 'Máš neomezené členství.' : DO ? 'Předplatné máš aktivní do ' + DO + '.' : 'Předplatné máš aktivní.'; akce.appendChild(pa);
        var sp = document.createElement('a'); sp.className = 'btn-s pp-dalsi'; sp.href = location.origin + S + 'ucet.html'; sp.textContent = NE ? 'Můj účet' : 'Spravovat předplatné'; akce.appendChild(sp); return;   // predplatne-v1.4: správa (zrušení) je v Účtu
      }
      if (hero && akce) { akce.style.display = 'none'; return; }
      if (a.closest('.plan')) { a.style.display = 'none'; return; }   // kritik 4. kolo: v Ceníku zůstane karta Zdarma, jen bez odkazu
      var sek = a.closest('section.sek, section.karta');
      if (sek && !sek.classList.contains('hk') && !sek.querySelector('.tip-k .zamek')) sek.style.display = 'none';
      else if (akce) akce.style.display = 'none';
    });
    // v8-28.0 (Lukáš 29. 12.): kdo zkouší nebo platí, má v menu Bankroll místo „Jak to funguje“ (to je v patičce)
    document.querySelectorAll('.hl nav.zal a').forEach(function (a) {
      if (!/jak-to-funguje\.html/.test(a.getAttribute('href') || '')) return;
      // kritik-v10 (1. 1. 2027): zkoušející a předplatitel mají na VŠECH stránkách stejné menu (Tipy, Klub, Výsledky, Jak sázet); Jak to funguje je pro ně mimo menu
      a.setAttribute('href', (a.getAttribute('href') || '').replace('jak-to-funguje.html', 'bankroll.html')); a.textContent = 'Jak sázet';   // jak-sazet-v1.0 (Lukáš 30. 12.): Bankroll přejmenován na Jak sázet
      if (/bankroll\.html$/.test(location.pathname)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.querySelectorAll('.hl .btn-s').forEach(function (b) { if (/app/.test(b.getAttribute('href') || '')) { b.textContent = 'Účet'; b.setAttribute('href', location.origin + S + 'ucet.html'); } });
  }
  // v10-0.8 (Lukáš 29. 12. 18:42: „nic se nezměnilo, proč bych platil“): po konci zkoušky na každé stránce jasný pruh – co tím přišel a pokračování za 249\u00a0Kč
  function konec(ano, bylPred) {
    H.classList.toggle('ja-konec', ano);
    if (!ano || document.getElementById('v10Konec') || /ucet\.html$/.test(location.pathname)) return;
    var m = document.querySelector('main'); if (!m) return;
    var t = m.querySelector('.tit');
    if (/cenik\.html$/.test(location.pathname) && t && t.querySelector('p')) t.querySelector('p').textContent = (bylPred ? 'Předplatné skončilo' : 'Zkušební dny skončily') + '. Pokračuj s BANGER Premium.';   // predplatne-v1.9 (kritik 6): v Ceníku jen podnadpis pod H1
    // jeden-seznam-v1.0 (kritik celku, noc 1. 1. 2027): šedý pruh „Zkušební dny skončily“ už není na každé stránce nad obsahem (posouval ho).
    // Jen na úvodu – POD kartou Tip dne (ta se nehne): stejný blok jako v Účtu (3 hlavní položky + „A k tomu N dalších nástrojů“ + Pokračovat),
    // nadpis = vlastní výsledek zkoušky, když vyšla aspoň polovina tipů. Jinde zůstávají jen malé výzvy u zamčených míst.
    var uvod = /^\/(index\.html)?$/.test(location.pathname), tpl = document.getElementById('ucZkT'), hero = m.querySelector('.hk, .karta.tip');
    if (uvod && tpl && tpl.content && hero) {
      var sec = document.createElement('section'); sec.className = 'karta zk-uvod'; sec.id = 'v10Konec';
      var z = tpl.content.firstElementChild.cloneNode(true);
      z.querySelector('.zk-k').textContent = bylPred ? 'Předplatné skončilo' : 'Zkušební dny skončily';
      z.querySelector('.zk-h').textContent = 'Pokračuj s BANGER Premium';
      var zb = z.querySelector('.zk-b'); if (zb) zb.addEventListener('click', function () { if (PL) location.href = location.origin + S + 'ucet.html?koupit=premium_month'; else window.BANGER_brzy(zb); });
      sec.appendChild(z); hero.insertAdjacentElement('afterend', sec);
      [].forEach.call(m.querySelectorAll('section.sek'), function (q) { if (q !== sec && q.querySelector('.pp-r') && /Co dostaneš/.test((q.querySelector('.sek-h') || {}).textContent || '')) q.style.display = 'none'; });   // stejný seznam už je nahoře – ne dvakrát
      if (!bylPred) vysledekZk(DU).then(function (r) { if (r) { var h = z.querySelector('.zk-h'); h.textContent = 'Během tvé zkoušky vyšlo '; var b = document.createElement('b'); b.textContent = r; h.appendChild(b); h.appendChild(document.createTextNode(' tipů')); } });
    }
    document.querySelectorAll('main a.btn-z').forEach(function (b) { if (/Vyzkoušet|3 dny zdarma|Odemknout/.test(b.textContent)) { b.textContent = 'Pokračovat za 249\u00a0Kč měsíčně'; b.setAttribute('href', location.origin + S + 'ucet.html?koupit=premium_month'); } });
    document.querySelectorAll('main .cena').forEach(function (c) { if (/3 dny zdarma|odemkneš|Bez karty, po 3 dnech/.test(c.textContent)) c.textContent = 'Zrušíš kdykoli jedním klepnutím.'; });   // predplatne-v1.8: i text zkoušky v Ceníku
    // texty pro nového návštěvníka po konci zkoušky přepsat (kritik-uživatel)
    document.querySelectorAll('main a, main p, main small, main span').forEach(function (e) {
      if (e.children.length > 1) return;
      var t = e.firstChild && e.firstChild.nodeType === 3 ? e.firstChild : null; if (!t) return;
      var v = t.nodeValue;
      v = v.replace(/Odemkni na 3 dny zdarma\./, 'Odemkni za 249\u00a0Kč měsíčně.').replace(/Bez karty a\s+bez\s+závazku\./, 'Bez závazku.');
      // stavy-v1.0: po zkoušce nikde „3 dny zdarma, bez karty“ (Jak sázet, krok 1 klubu na stránce Telegram)
      v = v.replace(/ 3 dny zdarma, bez karty\./, ' Pokračuj za 249\u00a0Kč měsíčně.').replace(/^Založ si účet \(3 dny zdarma, bez karty\) a\s+klepni/, 'Pokračuj v předplatném a\u00a0v Účtu klepni')
        .replace(/^Ne\. 3 dny zkusíš zdarma bez karty\. Platíš bezpečně přes GoPay, až když chceš pokračovat\./, 'Zkušební dny už máš za sebou. Platíš bezpečně přes GoPay – kartou, Apple Pay, Google Pay nebo převodem.');
      v = v.replace(/^Vyzkoušet 3 dny zdarma$/, 'Pokračovat za 249\u00a0Kč měsíčně').replace(/· 3 dny zdarma/g, '· 249\u00a0Kč měsíčně').replace(/Bez karty\. Po 3 dnech se nic samo nezaplatí\./, 'Zrušíš kdykoli jedním klepnutím.').replace(/^pak 249[ \u00a0]Kč/, '249\u00a0Kč');
      if (v !== t.nodeValue) t.nodeValue = v;
    });
    document.querySelectorAll('main a').forEach(function (a) { if (/^\s*Založit\s+účet\s+zdarma\s*$/.test(a.textContent)) { a.textContent = 'Zůstat zdarma'; a.setAttribute('href', location.origin + S); } });
    document.querySelectorAll('.tg-kroky .kr:first-child').forEach(function (k) { k.style.display = 'none'; });
  }
  // predplatne-v1.7 (kritik): „Platby spouštíme brzy“ na 2,6 s místo podtextu pod klepnutým tlačítkem (výška podtextu se drží – nic se nehne); bez podtextu záložní hláška dole
  window.BANGER_brzy = function (b) {
    var t = null, row = b && b.closest && b.closest('.uc-plan');
    if (row) { var bx = row.parentNode; t = (bx && bx.querySelector('.uc-ztrata')) || document.getElementById('ucPlatInfo'); }   // predplatne-v1.9 (kritik 6): cena v řádku zůstane, hláška místo řádku pod ním
    if (!t && b && b.classList && b.classList.contains('v10-konec')) t = b.querySelector('span');
    for (var n = b && b.nextElementSibling; !t && n; n = n.nextElementSibling) if (n.matches('p.cena, p.gar, p.pozn') && n.getClientRects().length) t = n;
    if (!t) { var ak = b && b.closest && b.closest('.akce, .nab, .gar-k'); t = ak && ak.querySelector('p.cena, p.gar, p.pozn'); }
    if (!t || t.children.length) {
      var f = document.getElementById('plBrzy');
      if (!f) { f = document.createElement('p'); f.id = 'plBrzy'; f.className = 'pl-brzy'; f.setAttribute('role', 'status'); document.body.appendChild(f); }
      f.textContent = 'Platby spouštíme brzy.';   // emaily-v1.0: bez slibu e-mailu (o spuštění plateb žádný e-mail nechodí)
      f.classList.add('on'); clearTimeout(f._t); f._t = setTimeout(function () { f.classList.remove('on'); }, 2600); return;
    }
    // jeden-seznam-v1.0 (kritik celku): hláška výrazně – zeleně 16 px – a přesto se nic nehne: výška řádku zůstane (pevná), text se vejde na 1 řádek;
    // emaily-v1.0: vždy krátce „Platby spouštíme brzy.“
    if (t._brzy == null) { var r0 = t.getBoundingClientRect(); t._brzy = t.textContent; t._h = r0.height; t.style.height = r0.height + 'px'; t.style.overflow = 'visible'; t.setAttribute('role', 'status'); }
    t.classList.add('pl-brzy-t'); t.style.setProperty('font-size', '16px', 'important'); t.style.setProperty('color', '#32d17a', 'important'); t.style.setProperty('font-weight', '600', 'important');
    t.style.setProperty('line-height', Math.max(16, Math.min(22, t._h)) + 'px', 'important'); t.style.setProperty('white-space', 'nowrap', 'important');
    t.textContent = 'Platby spouštíme brzy.';   // emaily-v1.0 (Lukáš 1. 1. 2027): e-maily jedou, ale o spuštění plateb žádný neposíláme – bez slibu e-mailu
    clearTimeout(t._brzyT);
    t._brzyT = setTimeout(function () { t.textContent = t._brzy; t._brzy = null; t.classList.remove('pl-brzy-t'); ['height', 'overflow', 'font-size', 'color', 'font-weight', 'line-height', 'white-space'].forEach(function (x) { t.style.removeProperty(x); }); }, 2600);
  };
  // predplatne-v1.6: přihlášený bez zapnutého placení – klepnutí na nákup (…?koupit=) nikam nevede, jen krátká šedá hláška dole; v Účtu to řeší ucet.js
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="koupit="]');
    if (!a || PL || /ucet\.html$/.test(location.pathname) || !(H.classList.contains('ja-prem') || H.classList.contains('ja-konec'))) return;
    e.preventDefault(); window.BANGER_brzy(a);
  });
  // v8-28.2 (kritik 2. kolo): po registraci nebo přihlášení v Účtu se menu přepne hned, bez nového načtení
  addEventListener('banger:ja', function () { try { var c = JSON.parse(sessionStorage.getItem(K) || 'null'); if (c) { nastav(c.p, c.z || c.n); DO = c.d || ''; DU = c.u || ''; PL = !!c.pl; NE = !!c.n; if (c.p) uklid(); } } catch (e) { } });
  document.addEventListener('DOMContentLoaded', function () {
    uklid();
    fetch(location.origin + S + 'api' + S + 'me.php', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var p = !!(j && (j.premium || j.vip)), z = !!(j && (j.zaplaceno || j.vip || j.neomezene)), bylo = H.classList.contains('ja-prem');
      DO = dat(j && j.premium_until); DU = (j && j.premium_until) || ''; PL = !!(j && j.platby); NE = !!(j && j.neomezene); EM = !(j && j.emaily === false);
      konec(!!(j && j.email) && !p && !NE, !!(j && j.zaplaceno));   // v10-0.8: zkušební dny skončily   // stavy-v1.0: i doběhlé předplatné (dřív bývalý předplatitel viděl „Vyzkoušet 3 dny zdarma“)
      try { sessionStorage.setItem(K, JSON.stringify({ p: p, z: z, d: DO, u: DU, pl: PL, n: NE, t: Date.now() })); } catch (e) { }
      nastav(p, z); zkRadek(); if (p && !bylo) { uklid(); try { dispatchEvent(new Event('banger:panel')); } catch (e) { } }
      else if (!p && bylo) location.reload();
    }).catch(function () { });
  });
})();
(function () {
  window.BANGER_P2 = true;
  var upr = [], bezi = false;
  var P2_TOL = 24;   // v8-19.4 (Lukáš 27. 12. 12:07): řádek, který přesahuje okraj nejvýš o 24 px, zůstane – stažení mezer ho dostane celý nad okraj (žádná díra)
  var P2_DOPLNENO = false, KAP = 14, MIN_M = 6, ATOM = '.met-cw, .zive:has(.spark-w), .zive8:has(.spark8), .nab, .gar-k, .gar8, .blok-s:has(.spark-w), .hk8:has(.spark8), .vt8';   // nejvýš +14 px na jednu mezeru; při zmenšování nechat aspoň 6 px
  function zpet() { for (var i = upr.length - 1; i >= 0; i--) upr[i][0].style.setProperty(upr[i][1], upr[i][2], upr[i][3]); upr = []; }
  function nastav(el, prop, px) { if (el.parentElement && el.parentElement.closest && el.parentElement.closest('[data-p2-bez-dopln]')) return;   /* v8-29.0: uvnitř karty Bankrollu se nic neroztahuje */ if (prop === 'margin-top' && !puvM.has(el)) puvM.set(el, parseFloat(getComputedStyle(el).marginTop) || 0); upr.push([el, prop, el.style.getPropertyValue(prop), el.style.getPropertyPriority(prop)]); el.style.setProperty(prop, px + 'px', 'important'); }
  function R(e) { return e.getBoundingClientRect(); }
  function vidMez(x) { var p = x.previousElementSibling; while (p && !vidi(p)) p = p.previousElementSibling; var nad = p ? R(p).bottom : R(x.parentElement).top; return R(x).top - nad + (parseFloat(getComputedStyle(x).paddingTop) || 0); }   // viditelná mezera nad prvkem (i jeho vnitřní okraj nahoře)
  function kapac(x) { return Math.max(0, (P2_DOPLNENO ? 36 : 44) - vidMez(x)); }   // v8-15.1 (kritik): mezery méně roztažené   // v8-9.9 (kritik 31. kolo): žádná viditelná mezera nad ~48 px
  var puvM = new Map(); function pridano(x) { var c = parseFloat(getComputedStyle(x).marginTop) || 0; return puvM.has(x) ? Math.max(0, c - puvM.get(x)) : 0; }
  function vidi(e) { if (!e.getClientRects().length) return false; var s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none'; }
  function krabice(e) { var s = getComputedStyle(e); return s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent' && parseFloat(s.borderTopLeftRadius) >= 4 && e.tagName !== 'A' && e.tagName !== 'BUTTON'; }
  function koren() { return document.querySelector('.app-view:not([hidden]) , #v-zapasy:not([hidden]), #v-vysledky:not([hidden]), #v-ucet:not([hidden])') || document.querySelector('main'); }
  function dno() {
    var lis = document.querySelector('.tabbar'); if (lis && getComputedStyle(lis).display !== 'none' && R(lis).top > 0) return R(lis).top;
    var vh = innerHeight; try { var pr = document.createElement('div'); pr.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:100svh;visibility:hidden;pointer-events:none'; document.body.appendChild(pr); vh = Math.min(vh, R(pr).height || vh); pr.remove(); } catch (e) {}
    if (window.visualViewport) vh = Math.min(vh, visualViewport.height); return vh;
  }
  // první prvek, který spodní okraj přeřízne: text, obrázek, nebo krabice
  function rez(k, d, D) {
    D = D || d;
    var out = null;
    [].some.call(k.querySelectorAll('*'), function (e) {
      var b = R(e); if (b.height <= 0 || b.bottom <= d + 0.5 || b.top >= D - 0.5) return false;   // začíná nad skutečným okrajem a končí v rezervě nebo pod ní
      if (!vidi(e)) return false;
      var t = e.tagName === 'svg' || e.tagName === 'IMG' || e.tagName === 'INPUT' || e.tagName === 'SELECT' || [].some.call(e.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
      var blok = b.height <= 140 && getComputedStyle(e).display !== 'inline';   // i řádek, ze kterého nad okraj kouká jen jeho horní okraj
      if (t || blok || krabice(e)) { out = e; return true; }
      return false;
    });
    for (var dl = 0; out && dl < 6; dl++) {   // co nejmenší jednotka: když spodní okraj přetíná i dítě (řádek v seznamu), vzít to dítě
      var ch = [].filter.call(out.children, function (c) { var b = R(c); return vidi(c) && b.height > 0 && b.top < D - 0.5 && b.bottom > d + 0.5; })[0]; if (!ch) break; out = ch; }
    return out;
  }
  // celá jednotka, která musí být buď celá vidět, nebo celá pod okrajem
  function jednotka(e, k, d, hero) {
    var u = e, a = e;
    while (a && a !== k) {
      if (hero && (a === hero || a.contains(hero))) break;
      var b = R(a); if (b.height > 96 || b.top < d - 96) break;   // větší už je to blok nebo seznam – stačí, když je celý řádek (kritik 19. kolo: méně volného místa)
      u = a; a = a.parentElement;
    }
    // položky vedle sebe (dva sloupce, mřížka) patří k sobě – jednotkou je celý řádek mřížky
    for (var an = u.parentElement, hl = 0; an && an !== k && hl < 3 && !(hero && an.contains(hero)); an = an.parentElement, hl++) { var ps = getComputedStyle(an), vedle = ps.display.indexOf('grid') > -1 || (ps.display.indexOf('flex') > -1 && ps.flexDirection.indexOf('row') === 0);
      if (R(an).height > 220) break; if (vedle && an.children.length > 1) u = an; }
    // nadpis sekce nesmí zůstat dole sám
    var p = u.previousElementSibling, o = u;
    while (!p && o.parentElement && o.parentElement !== k && R(o.parentElement).top >= R(u).top - 2) { o = o.parentElement; p = o.previousElementSibling; }   // první řádek seznamu → nadpis nad seznamem
    if (p && p.matches('.sek-h, .sec-h, h2, h3, .met-h, .plan > .tip-k') && R(p).top > (hero ? R(hero).bottom : 0)) return { top: R(p).top, bottom: R(u).bottom, el: p, cast: u };
    return { top: R(u).top, bottom: R(u).bottom, el: u, cast: u };
  }
  function osamely(k, d, hero) {
    var hb = hero ? R(hero).bottom : 0, out = null;
    [].some.call(k.querySelectorAll('.sek-h, .sec-h, h2, h3'), function (h) {
      if (!vidi(h) || (hero && hero.contains(h))) return false; var b = R(h); if (b.top <= hb || b.bottom > d + 0.5 || b.top < d - 90) return false;
      var n = h.nextElementSibling || (h.parentElement && h.parentElement.nextElementSibling); if (!n) return false;
      var c1 = [].filter.call(n.children, function (x) { return vidi(x) && R(x).height > 0 && !x.matches('.gt-h'); })[0] || n;   // podnadpis karty se nepočítá jako obsah
      if (R(c1).bottom <= d + 0.5) return false;
      out = { top: b.top, bottom: R(c1).bottom, el: h, cast: c1 }; return true;
    });
    return out;
  }
  // mezery nad jednotkou: jen mezi bloky (děti koření, sekcí a panelů), nikdy uvnitř karty, nadpisu stránky nebo bloku (kritik 16. kolo)
  // a nikdy nad přepínačem částí (Vítěz/Góly, Tabulka/Forma) – přepínač nesmí při přepnutí skákat
  function strop0(k) { var t = 60; [].forEach.call(k.querySelectorAll('.seg, .seg8'), function (sg) { if (vidi(sg)) t = Math.max(t, R(sg).bottom); }); return t; }
  function mezery(k, hero, jt) {
    var m = [], strop = 60;
    [].forEach.call(k.querySelectorAll('.seg, .seg8'), function (sg) { if (vidi(sg)) strop = Math.max(strop, R(sg).bottom); });
    function blok(c) { return c.matches('form, .tile, .tit, .karta, .hk, .hero, .hk8, .tabule, .blok, ol, ul, nav, .list, .skup, .gar8, .vt8, p, h1, h2, h3, a, button, .sek-h, .sec-h'); }
    function vedle(rod) { var ps = getComputedStyle(rod); return (ps.display.indexOf('flex') > -1 && ps.flexDirection.indexOf('row') === 0) || (ps.display.indexOf('grid') > -1 && ps.gridTemplateColumns.trim().split(/\s+/).length > 1); }   // v8-11.1: prvky vedle sebe (přepínač, sloupce) nemají mezeru nad sebou – přidaná by je rozhodila
    function deti(rod, hl) { if (vedle(rod) || (rod.hasAttribute && rod.hasAttribute('data-p2-bez-dopln'))) return; [].forEach.call(rod.children, function (c, i) { if (c.tagName === 'SCRIPT' || c.tagName === 'STYLE' || !vidi(c)) return;
      var b = R(c), pr = c.previousElementSibling; if (i > 0 && b.top > strop - 0.5 && b.top < jt - 0.5 && !(pr && pr.matches('.sek-h, .sec-h, h1, h2, h3, .tip-k, .tit, .seg, .seg8, #podnadpis, .lead-p')) && !(i === 0 || c.matches('[role=tabpanel], .vys-panel') || (c.parentElement.matches('[role=tabpanel], .vys-panel') && c === c.parentElement.firstElementChild))) m.push(c);   // pevně: nadpis → obsah, nadpis stránky → první karta, přepínač → karta   // nadpis a jeho obsah drží u sebe
      if (hl > 0 && !blok(c)) deti(c, hl - 1); }); }
    deti(k, 3);
    return m;
  }
  // v8-11.1 (kritik 44. kolo, kap. 4): co se nevejde do mezer mezi bloky (každá nejvýš ~48), smí do hlavní karty – po pár px mezi její části, celkem nejvýš +48
  function pridej(x, a) {   // v8-11.7 (kritik 50. kolo): má-li blok nahoře čáru, polovina místa nad ni, polovina pod ni – čára zůstane uprostřed mezery
    var cs = getComputedStyle(x);
    if (parseFloat(cs.borderTopWidth) > 0) { nastav(x, 'margin-top', (parseFloat(cs.marginTop) || 0) + a / 2); nastav(x, 'padding-top', (parseFloat(cs.paddingTop) || 0) + a / 2); }
    else nastav(x, 'margin-top', (parseFloat(cs.marginTop) || 0) + a);
  }
  function heroFill(k, hero, zb) {   // v8-11.2 (kritik 45. kolo): jen na jedno místo – nad poslední oddělený řádek karty (čára), jinak pod poslední řádek; nikdy mezi číslo a popisek ani mezi pole formuláře
    if (!hero || zb < 6 || P2_DOPLNENO) return 0; var st = strop0(k), add = Math.min(zb, 16), cil = null;   // nejvýš 16 – víc už v kartě vypadá jako díra (kontrola 412×760)
    [].forEach.call(hero.children, function (x, q) { if (q > 0 && vidi(x) && R(x).top > st && parseFloat(getComputedStyle(x).borderTopWidth) > 0) cil = x; });
    var prv = cil ? cil.previousElementSibling : hero.lastElementChild;   // v8-11.7: řádek před čárou (šance, zápas) má místo nad i pod sebou stejně
    var pul = prv && vidi(prv) && prv.matches('.tab, .tab8, .tb') && R(prv).top > st;   // jen řádek týmů, nikdy popisek pod číslem
    if (pul) nastav(prv, 'margin-top', (parseFloat(getComputedStyle(prv).marginTop) || 0) + add / 2);
    if (cil) nastav(cil, 'margin-top', (parseFloat(getComputedStyle(cil).marginTop) || 0) + (pul ? add / 2 : add));
    else nastav(hero, 'padding-bottom', (parseFloat(getComputedStyle(hero).paddingBottom) || 0) + (pul ? add / 2 : add));
    return add;
  }

  // v8-15.0: doplnění volného místa užitečnými řádky (šablona #p2-dopln) – vloží se před první blok, který se už nevejde (nebo na konec)
  function normH(h) { return String(h).split('#')[0].split('?')[0].replace(/index\.html$/, ''); }
  function doplnSmaz() { var o = document.getElementById('p2-dopln-zive'); if (o) o.remove(); [].forEach.call(document.querySelectorAll('.p2-pridany'), function (x) { x.remove(); }); }
  function dopln(k, d, D, hero) {
    var APKA = !!document.querySelector('nav.tabbar');   // v8-15.3: jen v appce (web beze změny)
    var tpl = document.getElementById('p2-dopln'); if (!tpl || !tpl.content || !tpl.content.firstElementChild) return false;
    if (document.querySelector('[data-p2-bez-dopln]')) return false;   // v8-28.0: Bankroll – pod kalkulačku žádné cizí řádky
    var e = rez(k, d, D), j = null, top;
    if (!e) e = [].filter.call(k.querySelectorAll(ATOM), function (a) { var b = R(a); return vidi(a) && a !== hero && !a.contains(hero) && b.top < d - 0.5 && b.bottom > d + 0.5; })[0] || null;
    if (!e) j = osamely(k, d, hero);
    var pred = null;
    if (e || j) { if (e && hero && (e === hero || hero.contains(e))) return false; if (!j) j = jednotka(e, k, d, hero);
      var at = j.cast.closest && j.cast.closest(ATOM); pred = (at && k.contains(at) && at !== hero && !at.contains(hero) && R(at).top <= j.top + 0.5) ? at : j.el; top = Math.min(j.top, R(pred).top); }
    else { top = D; var ft = document.querySelector('footer.pata'); if (ft && vidi(ft) && R(ft).top < D) top = R(ft).top; }   // v8-15.2 (kritik): patička na první obrazovce – doplnit před ni
    var a = pred, cesta = []; while (a && a.parentElement && a.parentElement !== k && !(APKA && hero && a.parentElement.contains(hero))) { cesta.push(a); a = a.parentElement; }   // v8-15.3 (appka): blok vedle větve s hlavní kartou, i když je všechno v jednom obalu
    while (APKA && a && cesta.length && R(a).top < D * 0.35) a = cesta.pop();   // v8-15.3: obal, který začíná nahoře (celá appka v jednom), nikdy celý dolů – jen jeho blok u okraje
    if (a && (APKA ? !k.contains(a.parentElement) : a.parentElement !== k)) a = null;
    var cil = a ? a.parentElement : k;
    if (!a && APKA) { for (var g = 0; g < 4; g++) { var vc = [].filter.call(cil.children, function (x) { return vidi(x) && x.tagName !== 'TEMPLATE' && x.tagName !== 'SCRIPT'; }); if (vc.length === 1 && /^(DIV|SECTION)$/.test(vc[0].tagName) && vc[0].children.length) cil = vc[0]; else break; } }   // v8-15.3: v appce dovnitř obalu (.wrap), ať má doplnění stejné okraje
    if (a) { var pa = a.previousElementSibling; if (pa && pa.matches('.sek-h, .sec-h, h2, h3')) a = pa; top = Math.min(top, R(a).top); }   // celý blok (sekce) jde pod okraj – doplnit před něj
    if (a && hero && (a === hero || a.contains(hero))) return false;
    if (a && a.querySelector && (a.matches('.jak-met') || a.querySelector('.met-kap[open]'))) return false;   // v8-20.0: metodika na Jak to funguje je hlavní obsah – nikdy ji nevytlačit odkazy
    if (APKA && a && pred && !(pred.matches && pred.matches(ATOM)) && d - R(a).top > 120) { L('dopln: seznam se dá useknout po řádcích – obsah nevytlačovat'); return false; }   // v8-15.3: odkazy jen místo díry, nikdy místo skutečného obsahu
    var konec = 0; [].forEach.call(k.querySelectorAll('*'), function (x) { var b = R(x); if (b.height > 0 && b.bottom <= top + 0.5 && b.bottom > konec && vidi(x)) konec = b.bottom; });
    L('dopln?', 'top', top, 'konec', konec, 'volno', d - 8 - konec); if (d - 8 - konec < 54) return false;   // aspoň jeden celý řádek
    var ted = normH(location.href), vid = {};
    [].forEach.call(k.querySelectorAll('a[href]'), function (x) { if (vidi(x) && R(x).top < d) vid[normH(x.href)] = 1; });   // v8-15.2: nic, co je už na první obrazovce vidět (i v patičce)
    var sec = document.importNode(tpl.content.firstElementChild, true); sec.id = 'p2-dopln-zive';   // importNode: odkazy se počítají vůči stránce, ne vůči šabloně
    cil.insertBefore(sec, a || null);
    [].slice.call(sec.querySelectorAll('a[href]')).forEach(function (x) { var h = normH(x.href); if (h === ted || vid[h]) x.remove(); });   // nic na tuhle stránku ani podruhé
    var rows = [].slice.call(sec.querySelectorAll('a.odk')), all = rows.slice();
    // v8-15.1 (kritik): hned nad místem je už seznam odkazů (Co dál) → řádky do něj, žádná druhá sekce
    var pred2 = sec.previousElementSibling; while (pred2 && !vidi(pred2)) pred2 = pred2.previousElementSibling;
    var navP = pred2 && pred2.matches('section.sek') && !/reklama/.test(pred2.textContent) && pred2.querySelector(':scope > nav.karta');
    if (navP && [].every.call(navP.children, function (x) { return x.matches('a.odk'); })) {
      sec.remove(); var hrefy = {}; [].forEach.call(navP.children, function (x) { hrefy[normH(x.href)] = 1; });
      rows = []; all.forEach(function (x) { if (!hrefy[normH(x.href)]) { x.classList.add('p2-pridany'); navP.appendChild(x); rows.push(x); } });
      while (rows.length && R(rows[rows.length - 1]).bottom > d - 8 + P2_TOL) rows.pop().remove();   // v8-19.4: o pár px přes okraj nevadí – mezery nad se stáhnou
      if (!rows.length) return false; L('dopln do Co dál', rows.length); return true;
    }
    while (rows.length && R(sec).bottom > d - 8 + P2_TOL) rows.pop().remove();   // v8-19.4
    if (rows.length === 1) { rows.pop().remove(); }   // v8-15.1 (kritik): jeden řádek pod nadpisem vypadá jako vycpávka
    if (!rows.length && APKA) { L('dopln: v appce jen celá sekce s nadpisem'); sec.remove(); return false; }   // v8-15.3 (kritik): bez nadpisu řádky vypadají jako pokračování jiné sekce
    if (!rows.length) {   // nadpis + 2 řádky se nevejdou – řádky bez nadpisu; pod reklamou s odstupem, ať nevypadají jako partneři
      var h = sec.querySelector('.sek-h'); if (h) h.remove(); sec.classList.add('p2-bez-h'); if (pred2 && /reklama/.test(pred2.textContent)) sec.classList.add('p2-odstup');
      var nv = sec.querySelector('nav'); all.forEach(function (x) { nv.appendChild(x); }); rows = all.slice();
      while (rows.length && R(sec).bottom > d - 8 + P2_TOL) rows.pop().remove();   // v8-19.4
    }
    if (APKA && rows.length === 1) rows.pop().remove();   // v8-15.3 (kritik): v appce nikdy jeden osamělý řádek
    if (!rows.length) { L('dopln: nic se nevešlo', R(sec).top, R(sec).bottom); sec.remove(); return false; }
    L('dopln', rows.length); return true;
  }

  function patickaPryc(D) {   // v8-15.2 (kritik): patička nesmí být na první obrazovce useknutá – celá vidět, nebo celá pod okrajem
    var ft = document.querySelector('footer.pata'); if (!ft || !vidi(ft)) return; var b = R(ft);
    if (!(b.top < D - 0.5 && b.bottom > D + 0.5)) return;
    var dop = [].slice.call(document.querySelectorAll('#p2-dopln-zive a.odk, a.odk.p2-pridany'));   // radši méně doplněných řádků a celá patička (konec stránky), než díra dole
    var lze = dop.reduce(function (a, x) { return a + R(x).height; }, 0);
    if (lze >= R(ft).bottom - D) while (dop.length && R(ft).bottom > D + 0.5) dop.pop().remove();   // jen když se pak patička celá vejde
    var z = document.getElementById('p2-dopln-zive'); if (z && !z.querySelector('a.odk')) z.remove();
    b = R(ft); if (b.top < D - 0.5 && b.bottom > D + 0.5) nastav(ft, 'margin-top', (parseFloat(getComputedStyle(ft).marginTop) || 0) + (D - b.top) + 14);
  }
  var DBG = /p2dbg/.test(location.search); function L() { if (DBG) console.log([].join.call(arguments, ' ')); }
  function fit() { if (document.documentElement.classList.contains('v9')) return;   /* v9-0.1: přirozené mezery, nic se neroztahuje */ 
    if (document.querySelector('[data-p2-vyp]')) return;   // v8-28.1 (kritik 29. 12.): Účet (formulář) bez dorovnávání první obrazovky
    if (bezi) return; bezi = true;
    try {
      zpet(); puvM = new Map();
      if (innerWidth >= 720 || scrollY > 40) return;
      var k = koren(); if (!k) return;
      var hero = [].filter.call(k.querySelectorAll('.hk, .hero, .tabule, .hk8, .plan-h'), vidi)[0] || null;
      doplnSmaz(); [].forEach.call(document.querySelectorAll('.p2-maly'), function (x) { x.classList.remove('p2-maly'); });
      // v8-21.0 (Lukáš 27. 12. 13:09): Výsledky – graf se zmenší, aby se pod něj na první obrazovku vešlo celé „Vyzkoušej to 3 večery zdarma“
      { var gs = document.querySelector('section.gar-s'), gg = gs && gs.previousElementSibling && gs.previousElementSibling.querySelector('.zive .spark');
        if (gs && gg && vidi(gs) && vidi(gg)) { var Dg = dno(), nad = R(gs).bottom - (Dg - 8), ghg = R(gg).height;
          if (nad > 0.5 && ghg - nad >= 40) { nastav(gg, 'height', ghg - nad); L('graf menší o', nad); if (ghg - nad < 64 && gg.parentNode) gg.parentNode.classList.add('p2-maly'); } } }
      { var D0 = dno(); P2_DOPLNENO = dopln(k, D0 - 8, D0, hero); }   // v8-15.0
      for (var krok = 0; krok < 6; krok++) {
        var D = dno(), d = D - 8, e = rez(k, d, D), j = null; L('krok', krok, 'dno', d, 'rez', e && e.tagName + '.' + e.className);
        if (!e) e = [].filter.call(k.querySelectorAll(ATOM), function (a) { var b = R(a); return vidi(a) && a !== hero && !a.contains(hero) && b.top < d - 0.5 && b.bottom > d + 0.5; })[0] || null;   // blok, který patří k sobě, je useknutý, i když žádný jeho řádek ne (číslo vidět, graf pod okrajem)
        if (e && e.matches && e.matches('details.met-kap[open]')) { L('otevřená kapitola – dál se nic neposouvá'); break; }   // v8-23.0: otevřená kapitola metodiky se řeže po odstavcích, nikdy celá pod okraj
        if (!e) j = osamely(k, d, hero);   // nadpis sekce dole sám, obsah až pod okrajem
        if (!e && !j) {   // v8-9.8 (kritik 30. kolo): nic useknuté, ale dole zbylo volno – rozdělit ho do mezer mezi bloky (každá nejvýš 40)
          var kon0 = 0; [].forEach.call(k.querySelectorAll('*'), function (x) { var b = R(x); if (b.height > 0 && b.bottom <= D + 0.5 && b.bottom > kon0 && vidi(x)) kon0 = b.bottom; });
          var vol0 = D - 10 - kon0; if (vol0 < 14) return;
          var mz0 = mezery(k, hero, kon0 + 1).filter(function (x) { return R(x).top < kon0; }); if (!mz0.length) return;
          var kp0 = mz0.map(kapac), zb0 = vol0;
          for (var r0 = 0; r0 < 3 && zb0 > 0.5; r0++) { var v0 = mz0.filter(function (x, q) { return kp0[q] > 0.5; }); if (!v0.length) break; var p0 = zb0 / v0.length;
            mz0.forEach(function (x, q) { if (kp0[q] <= 0.5) return; var a = Math.min(p0, kp0[q]); pridej(x, a); kp0[q] -= a; zb0 -= a; }); }
          if (zb0 > 6) { var m1 = upr.length; heroFill(k, hero, zb0); if (rez(k, d, D)) { for (var q1 = upr.length - 1; q1 >= m1; q1--) upr[q1][0].style.setProperty(upr[q1][1], upr[q1][2], upr[q1][3]); upr.length = m1; } }
          if (rez(k, d, D)) zpet();   // pojistka: kdyby se tím něco usekl, vrátit
          patickaPryc(D);
          return;
        }
        if (e && hero && (e === hero || hero.contains(e)) && krok === 0 && R(hero).bottom > d) return;   // hlavní karta se nevejde – řeší zámek vzhledu, ne tady
        if (!j) j = jednotka(e, k, d, hero);
        var atom = j.cast.closest && j.cast.closest(ATOM);   // blok, který patří k sobě (číslo + graf, nabídka): celý vidět, nebo celý pod okrajem
        if (atom && k.contains(atom) && atom !== hero && !atom.contains(hero) && R(atom).top <= j.top + 0.5) { var pa = atom.previousElementSibling, oa = atom;
          while (!pa && oa.parentElement && oa.parentElement !== k) { oa = oa.parentElement; pa = oa.previousElementSibling; }
          j = (pa && pa.matches('.sek-h, .sec-h, h2, h3') && (!hero || R(pa).top > R(hero).bottom)) ? { top: R(pa).top, bottom: R(atom).bottom, el: pa, cast: atom } : { top: R(atom).top, bottom: R(atom).bottom, el: atom, cast: atom }; }
        var mz = mezery(k, hero, j.top);
        var n = mz.length; L('jednotka', j.el.className, j.top, j.bottom, 'mezer', n);
        var konec = 0; [].forEach.call(k.querySelectorAll('*'), function (x) { var b = R(x); if (b.height > 0 && b.bottom <= j.top + 0.5 && b.bottom > konec && vidi(x)) konec = b.bottom; });
        var push = Math.max(d - j.top, konec ? d - 8 - konec : 0), pull = j.bottom - d + 6;   // po stažení zůstane pod řádkem 6 px a jeho linka   // po posunu končí obsah 8 px nad okrajem – dole žádná díra po mezeře mezi sekcemi
        var pz = mz.slice(); if (hero) [].forEach.call(hero.children, function (x, q) { if (q > 0 && vidi(x) && R(x).top > strop0(k)) pz.push(x); });   // stáhnout se smí i mezery uvnitř hlavní karty (o pár px)
        [].forEach.call(j.cast.children || [], function (x, q) { if (q > 0 && vidi(x)) pz.push(x); });   // i uvnitř bloku, který se má vejít
        var pullKap = 0; pz.forEach(function (x) { pullKap += Math.max(0, Math.min(12 + pridano(x), (parseFloat(getComputedStyle(x).marginTop) || 0) - (mz.indexOf(x) > -1 ? 24 : 4))); });
        function delejPush() {
          var kap = mz.map(kapac), sumK = kap.reduce(function (a, b) { return a + b; }, 0);
          var zbyva2 = push;
          // v8-19.4 (Lukáš 27. 12. 12:07: „žádná volná místa, vyplnit něčím podstatným“): je-li na první obrazovce graf, volné místo
          // dostane on – vyšší graf čte se líp a nevznikne žádná prázdná mezera (ani po posunutí stránky)
          var gr = [].filter.call(k.querySelectorAll('.spark, .spark8 svg'), function (x) { return vidi(x) && R(x).bottom < d && R(x).top > strop0(k); })[0];
          if (gr && zbyva2 > 2) { var gh = R(gr).height, ga = Math.min(zbyva2, Math.max(0, 120 - gh)); if (ga > 0.5) { nastav(gr, 'height', gh + ga); zbyva2 -= ga; } }
          for (var r = 0; r < 3 && zbyva2 > 0.5; r++) { var vol2 = mz.filter(function (x, q) { return kap[q] > 0.5; }); if (!vol2.length) break; var po = zbyva2 / vol2.length;
            mz.forEach(function (x, q) { if (kap[q] <= 0.5) return; var a = Math.min(po, kap[q]); pridej(x, a); kap[q] -= a; zbyva2 -= a; }); }
          if (zbyva2 > 6) zbyva2 -= heroFill(k, hero, zbyva2);   // v8-11.1: zbytek díry do hlavní karty
          // v8-19.4 (Lukáš 27. 12. 12:07): zbytek po pár px do mezer uvnitř hlavní karty – žádná díra pod ní
          if (zbyva2 > 0.5 && hero && !hero.hasAttribute('data-p2-bez-dopln')) { var hd = [].filter.call(hero.children, function (x, q) { var pr = x.previousElementSibling; return q > 0 && vidi(x) && R(x).top > strop0(k) && !(pr && pr.matches('h1, h2, h3, .tip-k, .hl, .kdy')); });   // titulek a podtitulek drží u sebe   // mezi bloky to nestačilo – pár px i dovnitř hlavní karty (nejvýš 12 na mezeru)
            if (hd.length) { var ph = Math.min(12, zbyva2 / hd.length); hd.forEach(function (x) { nastav(x, 'margin-top', (parseFloat(getComputedStyle(x).marginTop) || 0) + ph); }); zbyva2 -= ph * hd.length; } }
          var zb = d + 14 - R(j.el).top, ze = j.el;   // o kus pod lištu – ani háček nad písmenem nesmí vykouknout while (ze.parentElement && ze.parentElement !== k && ze.parentElement.firstElementChild === ze) ze = ze.parentElement; while (ze.parentElement && ze.parentElement !== k && ze.parentElement.firstElementChild === ze) ze = ze.parentElement;   // okraj prvního dítěte se slévá s rodičem – posunout celý blok
          for (var z2 = 0; z2 < 4 && zb > 0.5 && ze && ze !== k; z2++) {   // zbytek (slévání okrajů): když se blok nepohne, posunout jeho rodiče odsazením
            var t0 = R(j.el).top; nastav(ze, z2 ? 'padding-top' : 'margin-top', (parseFloat(getComputedStyle(ze)[z2 ? 'paddingTop' : 'marginTop']) || 0) + zb + 1);
            zb = d + 14 - R(j.el).top; if (R(j.el).top - t0 < 0.5) ze = ze.parentElement; }
          if (zb > 0.5) { ze = j.el; while (ze.parentElement && ze.parentElement !== k && ze.parentElement.firstElementChild === ze) ze = ze.parentElement;   // pojistka: zámek vzhledu nesmí najít useknutý řádek
            for (var z3 = 0; z3 < 4 && zb > 0.5 && ze && ze !== k; z3++) { var t1 = R(j.el).top; nastav(ze, z3 ? 'padding-top' : 'margin-top', (parseFloat(getComputedStyle(ze)[z3 ? 'paddingTop' : 'marginTop']) || 0) + zb + 1); zb = d + 14 - R(j.el).top; if (R(j.el).top - t1 < 0.5) ze = ze.parentElement; } }
        }
        function delejPull() {
          var zbyva = pull + 1;
          for (var t = 0; t < 4 && zbyva > 0.5; t++) {
            var vol = pz.filter(function (x) { return (parseFloat(getComputedStyle(x).marginTop) || 0) > (mz.indexOf(x) > -1 ? 24.5 : 4.5); }); if (!vol.length) break;
            var po2 = zbyva / vol.length;
            vol.forEach(function (x) { var c = parseFloat(getComputedStyle(x).marginTop) || 0, s = Math.max(0, Math.min(po2, c - (mz.indexOf(x) > -1 ? 24 : 4), 12 + pridano(x))); if (s > 0.1) nastav(x, 'margin-top', c - s); });
            zbyva = R(j.cast).bottom - d + 1;
          }
        }
        function stav() { var e2 = rez(k, d, D), o2 = e2 ? null : osamely(k, d, hero); var kon = 0; [].forEach.call(k.querySelectorAll('*'), function (x) { var b = R(x); if (b.height > 0 && b.bottom <= D + 0.5 && b.bottom > kon && vidi(x)) kon = b.bottom; }); return { ok: !e2 && !o2, dira: D - kon }; }
        function vrat(m) { for (var q = upr.length - 1; q >= m; q--) upr[q][0].style.setProperty(upr[q][1], upr[q][2], upr[q][3]); upr.length = m; }
        // v8-8.9 (kritik 21. kolo): obě cesty se vyzkouší a vybere se ta, po které dole zbude menší díra
        var m0 = upr.length, sA = null, sB = null;
        if (pullKap + 4 >= pull) { delejPull(); sA = stav(); vrat(m0); }
        delejPush(); sB = stav();
        L('pull', pull, 'kap', pullKap, 'A', JSON.stringify(sA), 'B', JSON.stringify(sB));
        if (sA && ((sA.ok && !sB.ok) || sA.dira + 4 <= sB.dira || (sA.ok === sB.ok && sA.dira <= sB.dira))) { vrat(m0); delejPull(); }   // menší díra vyhrává; co po stažení přesahuje, srovná další krok
      }
      patickaPryc(dno());
    } finally { bezi = false; }
  }
  // výplň první obrazovky je jen pro první obrazovku: po posunutí stránky zmizí (bez cuknutí – obsah na obrazovce zůstane na místě), ať v seznamu nezůstane díra
  // v8-19.3 (Lukáš 27. 12. 11:53: „po posunu to poskočí“): výplň nad viditelným obsahem se po posunutí NEODEBÍRÁ – hýbalo by to obsahem pod prstem.
  // v8-20.0 (Lukáš 27. 12. 12:07: „po posunutí díra“): hned při prvním posunu se ale odebere odsazení, které jen tlačilo další blok pod okraj –
  // ten blok je v tu chvíli ještě celý pod obrazovkou, takže se nic viditelného nepohne a mezera zmizí dřív, než k ní člověk dojede.
  addEventListener('scroll', function () {
    if (!upr.length) return; var vh = innerHeight;
    for (var i = upr.length - 1; i >= 0; i--) { var u = upr[i], el = u[0];
      if (!/^(margin-top|padding-top)$/.test(u[1])) continue;
      if (R(el).top + scrollY >= vh - 1) { el.style.transition = (el.style.transition ? el.style.transition + ',' : '') + u[1] + ' .28s ease'; el.style.setProperty(u[1], u[2], u[3]); upr.splice(i, 1); } }   // blok byl při načtení pod okrajem: mezera se plynule zavře
  }, { passive: true });
  var cas; function pozdeji() { clearTimeout(cas); cas = setTimeout(fit, 60); }
  window.BANGER_P2_FIT = fit;
  // v8-19.3: na mobilu se při posunu schovává lišta prohlížeče a mění se jen výška okna – to už první obrazovku znovu nepočítá (poskakovalo)
  var sirka0 = innerWidth; function priZmene() { if (innerWidth === sirka0 && scrollY > 10) return; sirka0 = innerWidth; fit(); }
  addEventListener('load', pozdeji); addEventListener('resize', priZmene); addEventListener('banger:panel', pozdeji); addEventListener('hashchange', pozdeji);
  if (document.fonts) document.fonts.ready.then(pozdeji);
  document.addEventListener('DOMContentLoaded', function () {
    pozdeji();
    var obs = document.querySelector('main') || document.body;
    try { new MutationObserver(function (ms) { if (bezi) return; if (ms.every(function (m) { var t = m.target; return (t.closest && t.closest('#p2-dopln-zive')) || [].some.call(m.addedNodes, function (n) { return n.classList && n.classList.contains('p2-pridany'); }) || [].some.call(m.addedNodes, function (n) { return n.id === 'p2-dopln-zive'; }) || [].some.call(m.removedNodes, function (n) { return n.id === 'p2-dopln-zive' || (n.matches && n.matches('a.odk')); }); })) return; pozdeji(); }).observe(obs, { childList: true, subtree: true, characterData: true }); } catch (e) {}
  });
})();
// v9-0.6 (kritik v9, 5. kolo + Lukáš „první obrazovka končí celým řádkem“): bez roztahování mezer – jen malý posun jedné sekce.
// Když řádek na spodním okraji přečuhuje nejvýš o 28 px, sekce s ním se o tolik přitáhne nahoru (mezera nad ní nejméně 12 px);
// když na okraji začíná nový nadpis sekce (nejvýš 40 px nad okrajem), sekce sjede celá pod okraj.
(function () {
  var H = document.documentElement, upr = [];
  function zpet() { upr.forEach(function (x) { x.style.marginTop = ''; }); upr = []; }
  function dorovnej() {
    zpet(); if (!H.classList.contains('v9') || innerWidth >= 720 || scrollY > 4) return;
    var vh = innerHeight, kus = null;
    [].forEach.call(document.querySelectorAll('main .sek-h, main .karta > *, main .karta.tip, main .karta.hk'), function (e) {
      if (!e.offsetParent) return; var b = e.getBoundingClientRect();
      if (b.height > 0 && b.height < 200 && b.top < vh - 1 && b.bottom > vh + 1 && (!kus || b.height < kus.b.height)) kus = { e: e, b: b };
    });
    if (!kus) {   // nadpis sekce celý, ale bez obsahu pod sebou – sekce sjede pod okraj
      [].forEach.call(document.querySelectorAll('main .sek'), function (sk) {
        var h = sk.querySelector('.sek-h'); if (!h || kus) return; var hb = h.getBoundingClientRect();
        if (false) { var m0 = parseFloat(getComputedStyle(sk).marginTop) || 0; sk.style.marginTop = (m0 + vh - sk.getBoundingClientRect().top + 2) + 'px'; upr.push(sk); kus = 1; }
      });
      return;
    }
    var sek = kus.e.closest('.sek') || kus.e.closest('.karta'); if (!sek) return;
    var mt = parseFloat(getComputedStyle(sek).marginTop) || 0, pres = kus.b.bottom - vh + 2;
    var jeH = kus.e.classList.contains('sek-h');
    if (!jeH && pres <= 28 && mt - pres >= 12) { sek.style.marginTop = (mt - pres) + 'px'; upr.push(sek); return; }
    if (false && jeH) { sek.style.marginTop = (mt + vh - sek.getBoundingClientRect().top + 2) + 'px'; upr.push(sek); }
  }
  addEventListener('load', function () { setTimeout(dorovnej, 60); }); addEventListener('resize', dorovnej); addEventListener('banger:panel', function () { setTimeout(dorovnej, 60); });
})();

// v9-0.7: na stránce Účtu je kolečko účtu aktivní
(function () { if (/ucet\.html$/.test(location.pathname)) document.addEventListener('DOMContentLoaded', function () { var a = document.querySelector('.hl-ucet'); if (a) a.setAttribute('aria-current', 'page'); }); })();

// plocha-v3.0 (1. 1. 2027, Lukášova „jednoplochová obrazovka“): na mobilu první obrazovka končí jen celými bloky – spodní okraj
// neprotne žádný řádek ani kartu a pod posledním celým blokem je nejvýš 16 px. Nahrazuje kritik-v10 bod 5 (posunutí sekce = díra až 160 px).
//  1) pod hlavní kartou jsou dlouhé seznamy ploché (bez krabice) – kartu přes okraj nejde „dokončit“, řádky ano (pravidlo v8: krabice jen hlavní karta);
//  2) stupně výšky podle okna: řádky seznamů na první obrazovce dostanou stejně o pár px víc/míň vnitřního okraje (max +8/−6 px na řádek),
//     mezery mezi sekcemi nejvýš ±8 px – vybere se nejmenší úprava, po které okraj padne mezi dva celé bloky. Nikdy se nevkládá díra.
// Úvod a stránka zápasu mají schválenou první obrazovku – tam se nic nemění. Hlídá e2e/prvni_obrazovka.py.
(function () {
  var CIL = 1e9, SCHV = /^(?:\/nahled-v8)?\/(?:index\.html)?$|\/zapas\//, JEN_MEZERY = /jak-to-funguje\.html$/, MAXD = 16;   // Jak to funguje má vlastní stupně výšky kroků (jtf, hlídá e2e/jak_to_funguje.py) – tam jen mezery mezi sekcemi
  var upr = [];
  function R(e) { return e.getBoundingClientRect(); }
  function zpet() { for (var i = upr.length - 1; i >= 0; i--) { var u = upr[i]; if (u[1] === 'class') u[0].classList.remove(u[2]); else u[0].style.setProperty(u[1], u[2], u[3]); } upr = []; }
  function nastav(el, p, v) { upr.push([el, p, el.style.getPropertyValue(p), el.style.getPropertyPriority(p)]); el.style.setProperty(p, v, 'important'); }
  function trida(el, c) { if (el.classList.contains(c)) return; el.classList.add(c); upr.push([el, 'class', c]); }
  var skr = new Map();
  function zavreno(e) { var d = e.closest && e.closest('details:not([open])'); return !!d && !(e.closest('summary') && d.contains(e.closest('summary'))); }   // plocha-v3.1: obsah zavřeného details (Chrome vrací jeho souřadnice)
  function skryty(e) {
    if (zavreno(e)) return true;
    for (var x = e; x && x !== document.body; x = x.parentElement) {
      if (skr.has(x)) { if (skr.get(x)) return true; continue; }
      var c = getComputedStyle(x), s = c.display === 'none' || c.visibility === 'hidden' || c.opacity === '0' || c.position === 'fixed' || c.position === 'sticky' || /rect\(0px,? 0px,? 0px,? 0px\)/.test(c.clip) || (c.overflow === 'hidden' && x.getBoundingClientRect().height <= 1);   // i „jen pro čtečky“ (clip / 1 px)
      skr.set(x, s); if (s) return true;
    }
    return false;
  }
  function sr(e) { return !!(e.closest && e.closest('.jtf-sr,.vis-h,.sr,.sr-only')); }
  // kusy obsahu u spodního okraje: textové řádky, karty, tlačítka, obrázky, grafy, čáry
  var LEHCE = false;   // plocha-v3.1: schválený úvod a zápas – jen mezery pod hlavní kartou, velké karty (seznam zápasů, Rozbor) se neměří jako celek
  var MEZ = 0;   // plocha-v3.1: největší prázdné místo mezi bloky na první obrazovce (kontrola roztažení)
  function kusy(H, cela) {
    skr = new Map(); var k = [], lo = cela ? 0 : H - 200, hi = H + 200;
    var tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;   // i patička, když je na první obrazovce
    while ((n = tw.nextNode())) {
      if (!n.textContent.trim()) continue; var p = n.parentElement; if (!p || sr(p) || /^(SCRIPT|STYLE|TEMPLATE)$/.test(p.tagName)) continue;
      var pr = R(p); if (pr.bottom < lo || pr.top > hi) continue;
      var rg = document.createRange(); rg.selectNodeContents(n); var rs = rg.getClientRects(), sk = null;
      for (var i = 0; i < rs.length; i++) { var r = rs[i]; if (r.width < 1 || r.height < 1 || r.bottom < lo || r.top > hi) continue; if (sk === null) sk = skryty(p); if (sk) break; k.push([r.top, r.bottom]); }
    }
    var all = document.body.querySelectorAll('main *, footer, footer *');
    for (var j = 0; j < all.length; j++) {
      var e = all[j], r2 = R(e); if (r2.height < 2 || r2.width < 2 || r2.bottom < lo || r2.top > hi) continue;
      if (/^(SCRIPT|STYLE|TEMPLATE)$/.test(e.tagName) || (e.closest('svg') && e.tagName.toLowerCase() !== 'svg')) continue;
      var c = getComputedStyle(e), box = /^(IMG|CANVAS|VIDEO|INPUT|SELECT|TEXTAREA|PROGRESS)$/.test(e.tagName) || e.tagName.toLowerCase() === 'svg';
      var bm = /rgba?\(([^)]+)\)/.exec(c.backgroundColor || ''), bg = !!bm && (bm[1].split(',').length < 4 || parseFloat(bm[1].split(',')[3]) >= 0.03);   // průhlednost pod 3 % (dotyk/hover) není krabice
      var ram = 0; ['Top', 'Right', 'Bottom', 'Left'].forEach(function (s) { if (parseFloat(c['border' + s + 'Width']) > 0 && c['border' + s + 'Style'] !== 'none' && !/rgba\(0, 0, 0, 0\)/.test(c['border' + s + 'Color'])) ram++; });
      if (!box && (bg || ram >= 3) && r2.width > 8) box = true;
      var cary = [];
      ['Top', 'Bottom'].forEach(function (s) { if (parseFloat(c['border' + s + 'Width']) > 0 && c['border' + s + 'Style'] !== 'none' && !/rgba\(0, 0, 0, 0\)/.test(c['border' + s + 'Color'])) cary.push(s === 'Top' ? r2.top : r2.bottom); });
      // plocha-v3.1: řádek seznamu (má dělicí čáru, je to TR/LI nebo klikací řádek) je celek – okraj nesmí padnout do jeho vnitřního
      // okraje (kritik kolo 3: čára + 15 px prázdna pod ní, nebo text přilepený na spodní hranu = „useknutý řádek“)
      var rad = !box && r2.height >= 24 && r2.height <= 120 && (cary.length || /^(TR|LI)$/.test(e.tagName) || (e.tagName === 'A' && c.display !== 'inline')) && !e.querySelector('.karta');
      if (!box && !cary.length && !rad) continue; if (skryty(e)) continue;
      if ((box && !(LEHCE && r2.height > 150)) || rad) k.push([r2.top, r2.bottom]);
      cary.forEach(function (y) { k.push([y - 0.5, y + 0.5]); });
    }
    return k;
  }
  function nadpisy() { return [].filter.call(document.querySelectorAll('main .sek-h, main h2, main h3'), function (h) { return h.getClientRects().length && !skryty(h) && !(h.parentElement && h.parentElement.closest('.sek-h')) && !h.closest('.karta.hk, .karta.hero, .karta.tip'); }); }
  // jak dobře končí první obrazovka: 0 = čistě; jinak čím menší, tím lepší
  function mezera(k, H) { var m = document.querySelector('main'), od = m ? R(m).top : 0;
    if (m) [].forEach.call(m.querySelectorAll('*'), function (e) { if (getComputedStyle(e).position === 'sticky' && e.getClientRects().length) { var r = R(e); if (r.height > 1) k = k.concat([[r.top, r.bottom]]); } });   // přilepený krokovník (Jak sázet) je obsah
    var iv = k.filter(function (x) { return x[1] > od && x[0] < H; }).sort(function (a, b) { return a[0] - b[0]; }), kon = od, mx = 0;
    iv.forEach(function (x) { if (x[0] - kon > mx) mx = x[0] - kon; if (x[1] > kon) kon = x[1]; }); return mx; }
  function skore(H, cela) {
    var k = kusy(H, cela), rez = 0, max = -1e9, dal = false; CIL = 1e9;
    for (var i = 0; i < k.length; i++) { var t = k[i][0], b = k[i][1]; if (t < H - 1 && b > H + 1) { rez++; if (t < CIL) CIL = t; } else if (b <= H + 1) { if (b > max) max = b; } if (t >= H - 1) dal = true; }
    var konec = document.scrollingElement.scrollHeight <= H + 1, dira = (dal && !konec) ? Math.max(0, H - max - MAXD - 0.5) : 0, osam = 0;
    if (dal && !konec) nadpisy().forEach(function (h) { var r = R(h); if (r.top >= H - 4 || r.bottom <= 0 || r.top < H - 200) return;   // nadpis (i jen jeho text) na první obrazovce
      // nadpis sekce musí mít pod sebou aspoň jeden celý řádek obsahu (ne jen čáru)
      var pod = k.some(function (x) { return x[0] >= r.bottom - 0.5 && x[1] - x[0] >= 8 && x[1] <= H + 1; }); if (!pod) { osam++; if (r.top < CIL) CIL = r.top; } });
    if (cela) MEZ = mezera(k, H);
    return rez * 1000 + osam * 500 + dira;
  }
  function kotva(m, H) { return [].reduce.call(m.querySelectorAll('.karta.hk, .karta.hero, .karta.tip, .v10-td, .zk-uv-dk'), function (a, e) { var r = R(e); return r.height && r.top < H / 1.4 ? Math.max(a, r.bottom) : a; }, -1); }
  function hlavni(m) { var k = m.querySelector('.karta.hk, .karta.hero, .karta.tip, .karta.plan-h');   // stránka bez hlavní karty (podmínky) = jen ploché bloky
    if (!k || R(k).top >= innerHeight * 0.6) return null;   // plocha-v3.1: 0,6 (dřív 1/2 – Výsledky nepřihlášený 360×664 měl kartu grafu plochou, na 390 v krabici)
    if (k.matches('.plan-h') && k.querySelector(':scope > .akce')) k = k.querySelector(':scope > .akce');   // Ceník: krabice jen do tlačítka (v8.css plocha-v3.0)
    return k; }   // hlavní karta = první karta v horní polovině první obrazovky
  // 1) dlouhé karty pod hlavní kartou ploše
  function ploche(m, hk) {
    [].forEach.call(m.querySelectorAll('.karta'), function (c) {
      if (c === hk || c.contains(hk) || (hk && hk.contains(c)) || !c.getClientRects().length) return;
      if (c.parentElement.closest('.karta')) return;
      if (R(c).height > 150) trida(c, 'p3-pl');
    });
  }
  // řádky seznamů: skupiny aspoň 3 stejně vysokých prvků pod sebou (i řady mřížky) mezi hlavní kartou a okrajem
  function skupiny(m, od, H, hk) {
    var out = [];
    [].forEach.call(document.querySelectorAll('main *, body > footer *'), function (e) {
      if (e.children.length < (e.matches('.karta') ? 1 : 2) || e.tagName === 'TR' || (hk && hk.contains(e)) || e.closest('svg,.jz-karta,.seg,.seg8,form') || e.matches('.seg,.seg8,ul.pp-dal,.jz-chips')) return;
      var r = R(e); if (r.bottom < od || r.top > H) return;
      var ch = [].filter.call(e.children, function (x) { return x.getClientRects().length && !/^(SCRIPT|STYLE|TEMPLATE|BR)$/.test(x.tagName) && R(x).height > 0; });
      if (ch.length < (e.matches('.karta') ? 1 : 3)) return;   // karta s jediným řádkem (např. jediný zápas) je taky seznam
      var ok = true, v = 0, prev = -1e9, pt = -1e9;
      for (var i = 0; i < ch.length && ok; i++) { var b = R(ch[i]); if (b.height < 24 || b.height > 160) ok = false; else if (b.top < prev - 1 && Math.abs(b.top - pt) > 1) ok = false; if (b.top >= prev - 1) pt = b.top; prev = Math.max(b.top >= prev - 1 ? b.bottom : prev, b.bottom); if (b.top < H && b.bottom > od) v++; }
      if (!ok || v < 1) return;
      if (out.some(function (g) { return g.el.contains(e) || e.contains(g.el); })) return;
      out.push({ el: e, rad: ch });
    });
    return out;
  }
  // mezery mezi bloky pod hlavní kartou (nad prvkem, který leží pod předchozím sourozencem): nejvýš ±8 px, nikdy pod 8 px
  function mezery(m, od, H, gs, hk) {
    var out = [];
    [].forEach.call(document.querySelectorAll('main *, body > footer, body > footer *'), function (e) {
      if (!e.getClientRects().length || (hk && hk.contains(e) && e !== hk) || e.closest('svg,[data-p2-bez-dopln] .karta,.seg,.seg8,form,button,a,summary,label')) return;
      if (gs.some(function (g) { return g.rad.indexOf(e) > -1; })) return;
      var p = e.previousElementSibling; while (p && (!p.getClientRects().length || /^(SCRIPT|STYLE|TEMPLATE)$/.test(p.tagName))) p = p.previousElementSibling;
      if (p && p.matches('.sek-h, h2, h3, h4') && !JEN_MEZERY.test(location.pathname)) return;   // Jak to funguje má vlastní stupně (mezera pod nadpisem tam patří k jtf)   // plocha-v3.1: mezera pod nadpisem sekce se nemění (Mapy střel: 17–21 px místo 12)
      var r = R(e), pc = getComputedStyle(e.parentElement), rp;
      if (!p) {   // první dítě: mezera od horního okraje rodiče (jen když se okraj neslučuje – rodič má čáru, vnitřní okraj, nebo je flex/grid)
        if (!(parseFloat(pc.borderTopWidth) > 0 || parseFloat(pc.paddingTop) > 0 || /flex|grid/.test(pc.display)) || e.parentElement === m || e.parentElement === document.body) return;
        var rr = R(e.parentElement); rp = { bottom: rr.top + (parseFloat(pc.borderTopWidth) || 0) };
      } else rp = R(p);
      if (r.top <= od || r.top >= H || r.top < rp.bottom - 0.5) return; if (/flex|grid/.test(pc.display) && !/column/.test(pc.flexDirection) && /flex/.test(pc.display)) return;
      if (getComputedStyle(e).display === 'inline') return;
      var mez = r.top - rp.bottom; if (mez < 8) return;
      var fl = /flex|grid/.test(pc.display);   // v bloku se okraje slučují: mezera = max(spodní předchozího, horní) → nastavit celou mezeru nahoru a předchozímu spodní 0
      out.push([e, parseFloat(getComputedStyle(e).marginTop) || 0, mez, (fl || !p) ? null : p]);
    });
    return out;
  }
  function padd(el, d, o) {   // d px navíc do řádku: polovina nahoru, polovina dolů (text zůstane uprostřed), výška řádku pevně o d víc
    var a = Math.round(d / 2), b = d - a;
    if (d < 0) { a = Math.max(a, -o.pt); b = Math.max(b, -o.pb); if (o.tap) { var nej = Math.min(0, 44 - o.h); if (a + b < nej) { a = Math.ceil(nej / 2); b = nej - a; } } }   // nikdy pod 0 px okraje ani pod 44 px u klikacího řádku
    var h = o.h + a + b; if (!a && !b) return;
    var cil = el.tagName === 'TR' ? [].slice.call(el.cells) : [el];
    cil.forEach(function (x) { var c = x._p3 || (x._p3 = { t: parseFloat(getComputedStyle(x).paddingTop) || 0, b: parseFloat(getComputedStyle(x).paddingBottom) || 0 }); nastav(x, 'box-sizing', 'border-box'); nastav(x, 'padding-top', (c.t + a) + 'px'); nastav(x, 'padding-bottom', (c.b + b) + 'px'); });
    if (el.tagName !== 'TR') { nastav(el, 'height', h + 'px'); nastav(el, 'min-height', '0px'); }
  }
  function uprav() {
    if (window.BANGER_P3_VYP) return;   // jen pro ladění
    if (!document.documentElement.classList.contains('v9') || innerWidth >= 720 || scrollY > 0 || (SCHV.test(location.pathname) && window.BANGER_P3_SCHV === 0)) return;
    LEHCE = SCHV.test(location.pathname);
    var m = document.querySelector('main'); if (!m) return;
    zpet(); var H = innerHeight, hk = hlavni(m);
    var JM = JEN_MEZERY.test(location.pathname);
    if (!JM && !LEHCE) ploche(m, hk);
    var s0 = skore(H); window.BANGER_P3 = { H: H, skore: s0 }; if (s0 === 0) return;
    var od = hk ? R(hk).bottom : R(m).top, kot0 = LEHCE ? kotva(m, H) : -1, gs = JM ? [] : LEHCE ? (kot0 > 0 ? skupiny(m, kot0, H, hk) : []) : skupiny(m, od, H, hk), h1 = m.querySelector('h1'), h1b = h1 && h1.getClientRects().length && !skryty(h1) ? R(h1).bottom : R(m).top + 1, mzV = mezery(m, h1b, H, gs, hk), mz = mzV;
    if (LEHCE) {   // kotva = spodek nejnižší hlavní karty (zápas: karta zápasu i Tip dne), nad ní se nic nemění
      var kot = kot0;
      mzV = kot > 0 ? mzV.filter(function (x) { return R(x[0]).top > kot + 1; }) : []; mz = mzV; }   // Tip dne a vše nad ním se nehne (pred_po)
    if (JM) { mzV = mzV.filter(function (x) { return x[0].parentElement === m || x[0].parentElement.parentElement === m && x[0].matches('.sek-h + *'); }); mz = mzV; hk = null; }   // mezery i nad hlavní kartou (pod nadpisem stránky)
    var rows = []; gs.forEach(function (g) { g.rad.forEach(function (x) { var c = getComputedStyle(x.tagName === 'TR' && x.cells[0] ? x.cells[0] : x); rows.push([x, { pt: parseFloat(c.paddingTop) || 0, pb: parseFloat(c.paddingBottom) || 0, h: R(x).height, tap: x.matches('a,button') || !!x.querySelector('a,button') }]); }); });
    function rady(a) { var o = {}; a.forEach(function (x) { o[Math.round(R(x[0]).top)] = 1; }); return Object.keys(o).length; }   // řádky vedle sebe = jedna řada
    var rowsV = rows.filter(function (x) { return R(x[0]).top < H; }), nadV = rady(rowsV), rowsA, nadA;
    var gf = LEHCE ? null : [].filter.call(m.querySelectorAll('svg.spark[preserveAspectRatio=none]'), function (x) { var r = R(x); return r.height >= 64 && r.top < H && r.bottom > 0; })[0]; gf = gf ? [gf, R(gf).height] : null;
    var cil0 = CIL; nadpisy().forEach(function (h) { var r = R(h); if (r.bottom <= cil0 + 1 && r.bottom > cil0 - 48) cil0 = Math.min(cil0, r.top); });   // nadpis těsně nad useknutým blokem jde s ním
    var mzA = mz.filter(function (x) { return R(x[0]).top < cil0 - 1; });
    rowsA = rowsV.filter(function (x) { return R(x[0]).bottom <= cil0 + 0.5; }); nadA = rady(rowsA);   // posun dolů: mezera nad useknutým/osamělým blokem se nezvětší (jinak by nad ním vznikla díra)
    var tit = !JM && m.querySelector(':scope > .tit'), titP = tit ? parseFloat(getComputedStyle(tit).paddingTop) || 0 : 0;   // nadpis stránky: při posunu dolů až +16 px nad ním (velký nadpis jako v aplikacích)
    var hkP = !LEHCE && hk && hk.matches('.karta') && !hk.matches('.plan-h') ? [parseFloat(getComputedStyle(hk).paddingTop) || 0, parseFloat(getComputedStyle(hk).paddingBottom) || 0] : null;
    skore(H, true); var mez0 = Math.max(56, MEZ);   // díra uvnitř > 56 px (návrhová mezera 24 + stupně) nesmí vzniknout posunem
    var base = upr.length, best = { s: s0, t: 0 };
    // posun T px: nejdřív řádky (stejně každý, max +8/−6), zbytek mezery (stejně každá, max ±8)
    function zkus(T, br) {   // br = řádky beze změny (jen mezery a hlavní karta) – plocha-v3.1: druhá možnost, když posun řádků přivede další useknutý řádek
      while (upr.length > base) { var u = upr.pop(); u[0].style.setProperty(u[1], u[2], u[3]); }
      var zb = T, gr = 0;
      if (gf) { gr = Math.max(-32, Math.min(32, zb)); zb -= gr; nastav(gf[0], 'height', (gf[1] + gr) + 'px'); }   // graf v hlavní kartě: výška ±32 px (čáry se neškálují)
      var rw = T > 0 ? rowsA : rowsV, nad = T > 0 ? nadA : nadV;
      var d = nad && !br ? Math.max(-6, Math.min(8, Math.trunc(zb / nad))) : 0; zb -= d * nad;
      var mz = T > 0 ? mzA : mzV, hz = 0;
      // mezery: každá nejvýš +10, dolů nejvýš −12 a nikdy pod 8 px; co se nevejde → nadpis stránky (+16 / až na 8 px) → hlavní karta (+24)
      var cap = mz.map(function (x) { return zb > 0 ? 10 : -Math.max(0, Math.min(12, x[2] - 8)); });
      var sum = cap.reduce(function (a, b) { return a + b; }, 0), podil = sum ? Math.max(-1, Math.min(1, zb / sum)) : 0;
      var dz = cap.map(function (c) { return c * podil; }), rz = 0; dz = dz.map(function (v) { var n = Math.round(v + rz) ; rz += v - n; return n; });
      zb -= dz.reduce(function (a, b) { return a + b; }, 0);
      var tz = 0;   // plocha-v3.1: nadpis stránky (H1) se už neposouvá – poloha H1 je na všech podstránkách v obou stavech stejná (kritik kolo 3)
      if (zb > 0 && hkP) { hz = Math.min(24, zb); zb -= hz; }
      if (zb < 0 && hkP && hkP[0] >= 16 && hkP[1] >= 16) { hz = Math.max(-8, zb); zb -= hz; }   // hlavní karta o kousek těsnější (vnitřní okraj min. 12 px)
      if (Math.abs(zb) > 0.5) return 1e9;
      if (tz) nastav(tit, 'padding-top', (titP + tz) + 'px');
      if (hz) { nastav(hk, 'padding-top', (hkP[0] + Math.floor(hz / 2)) + 'px'); nastav(hk, 'padding-bottom', (hkP[1] + Math.ceil(hz / 2)) + 'px'); }
      rw.forEach(function (x) { padd(x[0], d, x[1]); });
      // plocha-v3.1: horní okraj prvního potomka se slučuje s okrajem rodiče (play-off: Východ/Západ mt 24 uvnitř bloku) – jinak zmenšení mezery nic neudělá
      function mt(e, v) { nastav(e, 'margin-top', v); for (var x = e; x; ) { var cs = getComputedStyle(x); if (!/^(block|list-item)$/.test(cs.display) || parseFloat(cs.paddingTop) > 0 || parseFloat(cs.borderTopWidth) > 0) break; var f = x.firstElementChild; while (f && (!f.getClientRects().length || /^(SCRIPT|STYLE|TEMPLATE)$/.test(f.tagName))) f = f.nextElementSibling; if (!f || !(parseFloat(getComputedStyle(f).marginTop) > 0)) break; nastav(f, 'margin-top', '0px'); x = f; } }
      for (var q = 0; q < mz.length; q++) { var c = dz[q]; if (!c) continue; if (mz[q][3]) { nastav(mz[q][3], 'margin-bottom', '0px'); mt(mz[q][0], (mz[q][2] + c) + 'px'); } else nastav(mz[q][0], 'margin-top', (mz[q][1] + c) + 'px'); }
      var sc = skore(H, true); return MEZ > mez0 + 0.5 ? sc + 1200 + MEZ : sc;   // roztažená mezera je horší než useknutý řádek (Lukáš: mezery nesmí vypadat roztažené)
    }
    for (var i = 1; i <= 80; i++) { var hot = false; [[i, 0], [-i, 0], [i, 1], [-i, 1]].forEach(function (v) { if (hot) return; var T = v[0], s = zkus(T, v[1]); if (window.BANGER_P3_LADIT) (window.BANGER_P3_LOG = window.BANGER_P3_LOG || []).push(T + (v[1] ? 'm' : '') + ':' + Math.round(s)); if (s < best.s) { best = { s: s, t: T, br: v[1] }; if (!s) hot = true; } }); if (hot) break; }
    if (LEHCE && best.s > 0) best = { s: s0, t: 0 };   // schválený úvod/zápas: bez úplného řešení se schválené rozložení nemění (žádné roztažené mezery)
    if (window.BANGER_P3_T != null) best = { s: -1, t: window.BANGER_P3_T, br: window.BANGER_P3_BR };   // jen pro ladění
    zkus(best.t, best.br);
    if (window.BANGER_P3_LADIT) window.BANGER_P3_MZ = mzV.map(function (x) { return (x[0].className || x[0].tagName) + ':' + Math.round(x[2]); }).concat(['hk:' + (hkP || []).join('/')]);
    window.BANGER_P3 = { H: H, skore: best.s, t: best.t, radky: nadV, mezery: mz.length, skupiny: gs.map(function (g) { return (g.el.className || g.el.tagName) + '×' + g.rad.length; }) };
  }
  var t0 = 0;
  function spust() { uprav(); setTimeout(uprav, 400); setTimeout(uprav, 1100); }
  if (document.readyState === 'complete') spust(); else addEventListener('load', spust);
  addEventListener('banger:ja', function () { setTimeout(uprav, 60); });
  // obsah, který se dopíše až po načtení (účet, živé skóre, placené sady): první 6 s po změně v main znovu dorovnat
  // plocha-v3.1: bez časového limitu (kritik kolo 3: pozdě dopsaný stav účtu / živé skóre po 6 s nechaly useknutý řádek); pozoruje se jen
  // obsah (childList, text), ne styly – vlastní úpravy (style, class) přepočet znovu nespustí. Taky po načtení písem a obrázků.
  var t1 = 0, mo = window.MutationObserver && new MutationObserver(function () { clearTimeout(t1); t1 = setTimeout(function () { if (!scrollY) uprav(); }, 150); });
  document.addEventListener('DOMContentLoaded', function () { var m = document.querySelector('main'); if (mo && m) mo.observe(m, { childList: true, subtree: true, characterData: true });
    if (m) m.addEventListener('load', function () { clearTimeout(t1); t1 = setTimeout(function () { if (!scrollY) uprav(); }, 150); }, true); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(function () { if (!scrollY) uprav(); }, 30); });
  var rw = innerWidth, rh = innerHeight;   // plocha-v3.1: při změně velikosti hned vrátit úpravy staré velikosti (jinak do přepočtu visí nesprávné stupně – Jak to funguje 412×684)
  addEventListener('resize', function () { if ((innerWidth !== rw || innerHeight !== rh) && !scrollY) { rw = innerWidth; rh = innerHeight; zpet(); } clearTimeout(t0); t0 = setTimeout(function () { if (!scrollY) uprav(); }, 120); });
})();
