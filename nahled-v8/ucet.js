// BANGER účet na webu – ucet-login-v1.0 (31. 12. 2026, dřív ucet-v1.4 (v8-24.0, Lukáš 27. 12. 19:13: „buď jsem v aplikaci, nebo na stránkách“)).
// Registrace, přihlášení, předplatné a nákup přímo na webu, bez skoku do aplikace. Stejné API jako aplikace.
// Adresy se skládají za běhu (lomítka v textu přepisuje převod odkazů při stavbě náhledu).
(function () {
  var S = String.fromCharCode(47), KOREN = location.origin + S;
  var $ = function (s) { return document.querySelector(s); };
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  var q = new URLSearchParams(location.search);
  var cilZapas = /^[a-z0-9-]{5,80}$/.test(q.get('zapas') || '') ? q.get('zapas') : null;
  var koupit = /^[a-z_]{2,30}$/.test(q.get('koupit') || '') ? q.get('koupit') : null;
  var st = { rezim: 'register', ja: null, produkty: [], platby: false, nakup: null };
  var CHYBY = {
    bad_login: 'Špatný e-mail nebo heslo.', email_taken: 'Tento e-mail už má účet. Přihlas se.',
    weak_password: 'Heslo musí mít aspoň 8 znaků.', bad_email: 'Napiš svůj e-mail.', too_many_attempts: 'Moc pokusů. Zkus to za 15 minut.',
    consent_required: 'Zaškrtni, že je ti 18 let a souhlasíš s podmínkami.', payments_disabled: 'Platby spouštíme během několika dní. Dáme ti vědět e-mailem.',
    gateway_error: 'Platební brána teď neodpovídá. Zkus to za chvíli.', payments_off: 'Platby spouštíme brzy.', already_premium: 'Předplatné už máš.',
    offer_changed: 'Nabídka se mezitím změnila. Obnov stránku.', offline: 'Nejsi připojený k internetu.',
    no_subscription: 'Nemáš žádné placené předplatné, není co rušit.', login_required: 'Přihlášení vypršelo. Přihlas se znovu.', bad_token: 'Odkaz na nové heslo už neplatí. Pošli si nový.'
  };
  function chyba(r) { return CHYBY[r && r.error] || 'Něco se nepovedlo. Zkus to prosím znovu.'; }
  function api(c, telo) {
    var o = telo === undefined ? { credentials: 'same-origin', cache: 'no-store' }
      : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(telo) };
    return fetch(KOREN + 'api' + S + c, o).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.ok = j.ok === undefined ? r.ok : j.ok && r.ok; j.status = r.status; return j; }); })
      .catch(function () { return { ok: false, error: 'offline' }; });
  }
  // stavy-v1.0 (noc 1. 1. 2027): premium_until z databáze je ve SVĚTOVÉM čase (app.php SET time_zone +00:00) – číst jako UTC a ukazovat
  // v českém čase (Europe/Prague), jinak byl konec zkoušky o hodinu dřív („Dnes v 4:14 ti zmizí“ ve 4:34) a po 23:00 s datem o den vedle
  function utcD(s) { var m = /^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)(?::(\d\d))?/.exec(String(s || '')); return m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0))) : new Date(NaN); }
  function praha(d) {
    try { var o = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit', weekday: 'short', hourCycle: 'h23' }).formatToParts(d).forEach(function (x) { o[x.type] = x.value; });
      return { y: +o.year, m: +o.month, d: +o.day, h: (+o.hour) % 24, mi: +o.minute, w: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday) }; }
    catch (e) { return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), h: d.getHours(), mi: d.getMinutes(), w: d.getDay() }; }
  }
  function denRozdil(a, b) { return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 864e5); }   // kolik kalendářních dnů v ČR mezi a → b
  function datum(s) { var d = utcD(s); if (isNaN(d)) return s; var p = praha(d); return p.d + '.\u00a0' + p.m + '.\u00a0' + p.y; }
  function kc(n) { return Number(n).toLocaleString('cs-CZ') + '\u00a0Kč'; }

  // stavy-v1.0 (noc 1. 1. 2027): zapomenuté heslo – režim „obnova“ (jen e-mail → odkaz) a „heslo“ (z odkazu ?heslo=… jen nové heslo)
  var POD = { login: 'Přihlas se ke svému účtu.', register: 'Celý BANGER na 3 dny zdarma, bez karty.', obnova: 'Pošleme ti e-mailem odkaz na nové heslo.', heslo: 'Zadej nové heslo, aspoň 8 znaků.' };
  var TLAC = { login: 'Přihlásit se', register: 'Založit účet zdarma', obnova: 'Poslat odkaz', heslo: 'Uložit nové heslo' };
  function rezim(r) {
    st.rezim = r;
    var tab = r === 'obnova' ? 'login' : r;
    document.querySelectorAll('.uc-tab').forEach(function (b) { b.classList.toggle('on', b.dataset.r === tab); b.setAttribute('aria-selected', b.dataset.r === tab ? 'true' : 'false'); });
    $('#ucBtn').textContent = TLAC[r];
    // ucet-login-v1.0 (Lukáš 31. 12.: „při přihlášení tam nemůžou být je mi 18 let a Tip dne e-mailem“) – příčina: .uc-s{display:flex} přebíjel atribut hidden.
    // Souhlasy a Tip dne e-mailem jsou jen u Nového účtu (zabalené v #ucReg, plynule se sbalí, inert = nejdou ani tabulátorem).
    var lg = r !== 'register', reg = $('#ucReg');
    if (reg) { reg.classList.toggle('zavr', lg); reg.setAttribute('aria-hidden', lg ? 'true' : 'false'); if (lg) reg.setAttribute('inert', ''); else reg.removeAttribute('inert'); }
    $('#ucGar').hidden = lg; $('#ucJiny').hidden = r !== 'login';
    var zap = $('#ucZapom'); if (zap) { zap.hidden = r !== 'login' && r !== 'obnova'; var zb = zap.querySelector('button'); zb.dataset.r = r === 'obnova' ? 'login' : 'obnova'; zb.textContent = r === 'obnova' ? 'Zpět k přihlášení' : 'Zapomenuté heslo?'; }
    var bezHesla = r === 'obnova', bezMailu = r === 'heslo';
    [document.querySelector('label[for="ucHeslo"]'), document.querySelector('#ucForm .uc-pw')].forEach(function (e) { if (e) e.hidden = bezHesla; });
    [document.querySelector('label[for="ucMail"]'), $('#ucMail')].forEach(function (e) { if (e) e.hidden = bezMailu; });
    var tabs = document.querySelector('.uc-tabs'); if (tabs) tabs.hidden = r === 'heslo';
    if (!st.ja) $('#ucPod').textContent = POD[r];
    $('#ucErr').textContent = ''; $('#ucSouhlasBox').classList.remove('chyba');
    if (r !== 'heslo') $('#ucZpet').hidden = !$('#ucZpet').dataset.zapas;
    $('#ucHeslo').autocomplete = r === 'login' ? 'current-password' : 'new-password';
    $('#ucHeslo').placeholder = r === 'login' ? '' : 'aspoň 8 znaků';
  }

  function oko() { var o = $('#ucOko'); if (!o || o.dataset.ok) return; o.dataset.ok = 1; o.addEventListener('click', function () { var h = $('#ucHeslo'), v = h.type === 'password'; h.type = v ? 'text' : 'password'; o.classList.toggle('on', v); o.setAttribute('aria-label', v ? 'Skrýt heslo' : 'Ukázat heslo'); }); }
  function kresli() {
    oko();
    var ja = st.ja;
    $('#ucForm').hidden = !!ja; $('#ucIn').hidden = !ja; 
    $('#ucPod').textContent = ja ? ('Tvůj účet a předplatné.') : POD[st.rezim] || POD.register;
    if (!ja) return;
    $('#ucEmail').textContent = ja.email;
    var konec = !ja.premium && !ja.neomezene;   // v10-0.8 (Lukáš 18:42): zkušební dny skončily – jasně říct, co tím přichází, a nabídnout pokračování
    // stavy-v1.0: i bývalý předplatitel (předplatné doběhlo) – dřív neviděl nic a v Ceníku mu svítilo „Vyzkoušet 3 dny zdarma“
    $('#ucKonec').hidden = !konec;
    var kk = document.querySelector('#ucKonec .tip-k span'); if (kk) kk.textContent = ja.zaplaceno ? 'Předplatné skončilo' : 'Zkušební dny skončily';
    var kb = document.querySelector('#ucKonec .btn-z');
    if (kb) { kb.hidden = false; var kc0 = document.querySelector('#ucKonec .cena'); if (kc0) kc0.textContent = 'Zrušíš kdykoli jedním klepnutím.'; }   // predplatne-v1.6 (Lukáš 31. 12. 11:41): tlačítko k nákupu vidět vždy, bez placení klepnutí ukáže jen „Platby spouštíme brzy“
    if (kb && !kb.dataset.ok) { kb.dataset.ok = 1; kb.addEventListener('click', function (e) { var p = st.produkty.find(function (x) { return x.product === 'premium_month'; }); if (p) { e.preventDefault(); otevriNakup(p, false, kb); } }); }
    if (konec) $('#ucPod').textContent = 'Teď vidíš jen Tip dne.';
    var ucPP = $('#ucPremP');   // ucet-v2.3 (příčina chyby: textContent u #ucPrem smazal vnořený #ucPremP a zbytek funkce spadl – v Účtu chybělo Připojit Telegram)
    $('#ucPrem').textContent = ja.neomezene ? 'Neomezené členství' : ja.premium ? (ja.zaplaceno ? (ja.zruseno ? 'zrušené, doběhne ' : 'aktivní do ') : 'zkouška do ') + datum(ja.premium_until) : 'zdarma (jen Tip dne)';   // stavy-v1.0: zrušené předplatné
    if (ucPP) $('#ucPrem').appendChild(ucPP);
    if (ucPP) ucPP.textContent = ja.premium && !ja.zaplaceno ? 'pak jen Tip dne, nic se samo nezaplatí' : !ja.premium ? '' : '';
    $('#ucPrem').className = '';
    var prR = $('#ucPrem').closest('.uc-r'); if (prR) prR.hidden = !!(ja.premium && !ja.zaplaceno);   // predplatne-v1.5: stav zkoušky jen jednou – v sekci Předplatné
    $('#ucVipR').hidden = !ja.premium || !ja.telegram || !!ja.vip_telegram;   // v10-0.8: Telegram jen s předplatným nebo ve zkoušce   // ucet-v1.3: Telegram je v předplatném (VIP zrušeno)
    $('#ucTipEmail').checked = !!ja.tip_dne_email;
    var tsm = document.querySelector('label[for="ucTipEmail"] small'); if (tsm) tsm.textContent = ja.emaily === false ? 'Spouštíme brzy, pak ti začne chodit sám' : 'Max. 1 e-mail denně, zdarma';   // stavy-v1.0: e-maily na serveru zatím vypnuté
    $('#ucZrusit').hidden = !!ja.neomezene || !(ja.premium && ja.zaplaceno) || !!ja.zruseno;   // stavy-v1.0: zrušit jde každé zaplacené předplatné (dřív jen s > 4 dny do konce – 3 dny před obnovou nešlo zrušit)
    var box = $('#ucPlany'); box.textContent = '';
    if (!(ja.premium && !ja.zaplaceno)) st.produkty.filter(function (p) { return (p.premium_days > 0 || p.monthly) && p.plan !== 'vip'; }).forEach(function (p) {   // konec-zkousky-v1.0: zkoušející má místo řádku Koupit blok se ztrátami a jedním tlačítkem
      var r = document.createElement('div'); r.className = 'uc-plan' + (p.plan === 'vip' ? ' vip' : '');
      var t = document.createElement('span'); t.className = 'uc-pt';
      var b = document.createElement('b'); b.textContent = p.title; t.appendChild(b);
      var sm = document.createElement('small'); sm.textContent = (p.price_czk > 0 ? kc(p.price_czk) : 'cenu doplníme') + (p.monthly ? ' měsíčně' : '');   // stavy-v1.0: bez větve „prvních 200“ (249 Kč pro všechny od začátku) t.appendChild(sm);
      var k = document.createElement('button'); k.type = 'button'; k.className = p.plan === 'vip' ? 'btn-s' : 'btn-z mal'; k.textContent = 'Koupit';
      k.addEventListener('click', function () { otevriNakup(p, false, k); });
      r.appendChild(t); r.appendChild(p.price_czk > 0 ? k : el('small', 'uc-brzy', ''));
      box.appendChild(r);   // predplatne-v1.6: řádky Koupit vždy (v1.3 je bez placení schovala); příčina v1.3: box.appendChild byl omylem v komentáři
    });
    if (ja.premium && !ja.zaplaceno) zkBlok(ja, box);   // konec-zkousky-v1.0 (Lukáš 1. 1. 3:02): o co všechno zkoušející přijde – místo řádku „Po 3. 1. přijdeš o: …“
    $('#ucPlatInfo').textContent = 'Platba kartou, Apple Pay, Google Pay nebo převodem přes GoPay.';
    $('#ucPlatInfo').hidden = false; var zp = document.querySelector('#ucIn .z-prodej'); if (zp) zp.hidden = !box.children.length || (ja.premium && ja.zaplaceno) || konec;   // predplatne-v1.8: po zkoušce jen jedno hlavní tlačítko (Pokračovat v kartě nahoře)
    $('#ucVipR').onclick = function () {   // kritik: řádek Telegram jde rovnou připojit
      $('#ucVip').textContent = 'Chvíli…';
      api('vip-pozvanka.php', {}).then(function (r) { var cil = r && (r.propojit_url || r.url); if (cil) { try { sessionStorage.setItem('banger_tg_cekam', '1'); sessionStorage.removeItem('banger_tg'); } catch (e) { } location.href = cil; } else $('#ucVip').textContent = 'Telegram teď neodpovídá, zkus to za minutu'; });   // ucet-v3.0: nejdřív propojení přes robota (funguje i pro toho, kdo už v kanálu je)
    };
    // ucet-v2.6 (Lukáš 30. 12. 11:50: Účet není rozcestník): Telegram jen jako stav propojení; kanál a klub jsou na stránce Klub (telegram.html)
    var tgr = $('#ucTgR'); if (tgr) { tgr.hidden = !(ja.premium && ja.telegram && ja.vip_telegram); var ts = $('#ucTgS'); ts.textContent = ''; var ta = document.createElement('a'); ta.href = KOREN + 'telegram.html'; ta.textContent = 'připojený · Klub ›'; ts.appendChild(ta); }
  }

  // konec-zkousky-v1.0 (Lukáš 1. 1. 2027 3:02): blok „Za 2 dny ti zmizí“ ze šablony #ucZkT (postav.py, seznam = PREDPLATNE hotovo, seřazený podle hodnoty).
  // Nadpis s přesným dnem a časem konce, 3 nejcennější ztráty s přínosem, zbytek rozbalitelně, jedno tlačítko. Posledních 24 h: blok nahoře nad účtem.
  var DNY = ['v neděli', 'v pondělí', 'v úterý', 've středu', 've čtvrtek', 'v pátek', 'v sobotu'];
  function cas(p) { return p.h + ':' + ('0' + p.mi).slice(-2); }
  function zkBlok(ja, box) {
    var t = document.getElementById('ucZkT'); if (!t || !t.content) return;
    var dd = utcD(ja.premium_until), ted = new Date(), zb = dd - ted, pd = praha(dd), pt = praha(ted);   // stavy-v1.0: český čas
    var dny = denRozdil(pt, pd), dat = pd.d + '.\u00a0' + pd.m + '.', c = cas(pd);
    var z = t.content.firstElementChild.cloneNode(true), kr = zb < 864e5;
    z.classList.toggle('zk-posl', kr);
    var min = Math.max(1, Math.ceil(zb / 6e4));   // stavy-v1.0: poslední hodina – kolik minut zbývá
    z.querySelector('.zk-k').textContent = kr ? (zb < 36e5 ? 'Zkouška končí za ' + min + '\u00a0min' : dny <= 0 ? 'Poslední den zkoušky' : 'Poslední hodiny zkoušky') : 'Zkouška končí ' + DNY[pd.w] + ' ' + dat + ' v\u00a0' + c;
    z.querySelector('.zk-h').textContent = (dny <= 0 ? 'Dnes v\u00a0' + c : dny === 1 ? 'Zítra v\u00a0' + c : 'Za ' + dny + (dny < 5 ? ' dny' : ' dní')) + ' ti zmizí';
    var b = z.querySelector('.zk-b');
    b.addEventListener('click', function () { var p = (st.produkty || []).find(function (x) { return x.product === 'premium_month'; }); if (p) otevriNakup(p, false, b); else brzy(b); });
    box.appendChild(z);
    var sek = box.closest('section'), k = document.querySelector('#ucIn .uc-k');
    if (sek) sek.classList.toggle('zk-nahore', kr);
    if (kr && sek && k && sek.nextElementSibling !== k) k.parentNode.insertBefore(sek, k);   // posledních 24 h: výš, na první obrazovku
    if (kr) vejdi(z);
    // důkaz z jeho zkoušky: kolik našich tipů od začátku zkoušky (3 dny před koncem) vyšlo – jen skutečná čísla, jen když vyšla aspoň polovina
    var od = praha(new Date(dd - 3 * 864e5)), odS = od.y + '-' + ('0' + od.m).slice(-2) + '-' + ('0' + od.d).slice(-2);
    fetch(KOREN + 'nahled/data/tipy.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      var hr = ((d && d.tipy) || []).filter(function (x) { return x.tip && x.profit != null && x.gameDate >= odS; });
      var v = hr.filter(function (x) { return x.profit > 0; }).length, n = hr.length, p = z.querySelector('.zk-dk');
      if (!p || !n || v * 2 < n) return;
      var ze = (n === 12 || n === 13 || n === 14 || n === 17 || /^[2347]/.test(String(n)) || (n >= 100 && n < 200)) ? 'ze' : 'z';
      p.textContent = 'Během tvé zkoušky vyšlo '; var bb = document.createElement('b'); bb.textContent = v + '\u00a0' + ze + '\u00a0' + n; p.appendChild(bb);
      p.appendChild(document.createTextNode(' ' + (n === 1 ? 'tipu' : 'tipů') + '.')); p.hidden = false; if (kr) vejdi(z);
    }).catch(function () { });
  }

  // konec-zkousky-v1.0: posledních 24 h musí být celý blok i s tlačítkem na první obrazovce (Lukášův telefon 360×664) –
  // když se nevejde, třetí ztráta se přesune do rozbalení „A k tomu N dalších věcí“ (nahoře zůstanou aspoň 2)
  function vejdi(z) {
    var kar = z.parentNode, l = z.querySelector('ul.zk-l:not(.zk-l2)'), d = z.querySelector('details.zk-d'); if (!kar || !l || !d) return;
    var l2 = d.querySelector('ul.zk-l2'), n = d.querySelector('.pp-dal-n'), b = d.querySelector('.pp-dal-t b'), sm = d.querySelector('.pp-dal-t small');
    while (l.children.length > 2 && kar.getBoundingClientRect().bottom + scrollY > innerHeight) {
      var li = l.lastElementChild, ik = li.querySelector('.pp-i'); if (ik) ik.remove(); l2.insertBefore(li, l2.firstChild);
      var c = l2.children.length; n.textContent = '+' + c;
      b.textContent = 'A k tomu ' + c + ' ' + (c === 1 ? 'další věc' : c < 5 ? 'další věci' : 'dalších věcí');
      var jm = [].slice.call(l2.querySelectorAll('b'), 0, 2).map(function (x) { return x.textContent.replace(/ /g, '\u00a0'); });
      sm.textContent = jm.join(', ') + (c > 2 ? ' a\u00a0další' : '');
    }
  }
  // predplatne-v1.6: bez zapnutého placení klepnutí na Koupit nic neotevře, jen krátká šedá hláška dole (rozložení se nehne)
  function brzy(b) { if (window.BANGER_brzy) window.BANGER_brzy(b); }   // predplatne-v1.7: hláška pod klepnutým tlačítkem (plocha2.js)
  function otevriNakup(p, zUrl, b) {
    if (!st.platby && !zUrl) { brzy(b); return; }   // ?koupit= smí shrnutí otevřít, Zaplatit pak nic neodešle
    st.nakup = p;
    $('#ucNNazev').textContent = p.title;
    $('#ucNCena').textContent = kc(p.price_czk) + (p.monthly ? ' měsíčně' : '');
    $('#ucNPozn').textContent = p.monthly ? 'Obnovuje se každý měsíc. Zrušíš kdykoli v Účtu jedním klepnutím.' : 'Jednorázová platba, nic se neobnovuje.';
    $('#ucNSouhlasT').textContent = 'Chci předplatné hned po zaplacení. Když do 14 dnů odstoupím, vrátíte mi poměrnou část.';
    $('#ucNSouhlas').checked = false; $('#ucNPlatit').disabled = true;
    $('#ucNPlatit').textContent = 'Zaplatit ' + kc(p.price_czk);
    $('#ucNakup').hidden = false;
  }

  function nacti() {
    return Promise.all([api('me.php'), api('products.php')]).then(function (v) {
      st.ja = v[0] && v[0].email ? v[0] : null;
      if (st.ja && st.ja.neomezene) st.ja.zaplaceno = true;   // ucet-neomezene-v1.0: neomezené členství = předplatitel (žádná zkouška, žádný nákup)
      try { sessionStorage.setItem('banger_ja', JSON.stringify({ p: !!(st.ja && (st.ja.premium || st.ja.vip)), z: !!(st.ja && (st.ja.zaplaceno || st.ja.vip)), d: st.ja && st.ja.premium_until ? datum(st.ja.premium_until) : '', u: (st.ja && st.ja.premium_until) || '', pl: !!(st.ja && st.ja.platby), n: !!(st.ja && st.ja.neomezene), t: Date.now() })); dispatchEvent(new Event('banger:ja')); } catch (e) { }   // ostatní stránky hned bez prodejních bloků
      if (v[1] && v[1].products) { st.produkty = v[1].products.filter(function (x) { return x.product === 'premium_month'; }); st.platby = !!v[1].payments_enabled; }   // predplatne-v1.7: prodáváme jen 249 Kč měsíčně (sezóna a další produkty z configu se ignorují)
      kresli();
      if (st.ja && koupit) { var p = st.produkty.find(function (x) { return x.product === koupit; }); koupit = null; if (p && p.price_czk > 0) otevriNakup(p, true); }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!$('#ucForm')) return;
    // ucet-login-v1.0: po přepnutí záložky nesmí nadpis „Účet“ zůstat schovaný pod lepivou hlavičkou – vrátit stránku nahoru
    function nahoru() { var h = $('main h1'), hl = document.querySelector('header'); if (!h) return; var spod = hl ? hl.getBoundingClientRect().bottom : 0; if (h.getBoundingClientRect().top < spod) window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
    document.querySelectorAll('.uc-tab,.uc-prep').forEach(function (b) { b.addEventListener('click', function () { rezim(b.dataset.r); nahoru(); }); });
    var hesloT = /^[0-9a-f]{64}$/.test(q.get('heslo') || '') ? q.get('heslo') : null;   // stavy-v1.0: odkaz z e-mailu „Nové heslo“
    if (hesloT) rezim('heslo'); else if (q.get('prihlasit') !== null) rezim('login'); else rezim('register');
    if (cilZapas) fetch(KOREN + 'zapas' + S + cilZapas + '.html', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (h) {   // posudek bod 6: kam se po registraci vrátíš
      var m = /<title>([^<]+)<\/title>/.exec(h || ''); if (!m) return;
      var n = m[1].split(' – tip')[0].replace(/&ndash;/g, '–'); $('#ucZpet').textContent = 'Po registraci tě vrátíme k zápasu ' + n + '.'; $('#ucZpet').dataset.zapas = n; $('#ucZpet').hidden = st.rezim === 'obnova' || st.rezim === 'heslo';
    }).catch(function () { });
    $('#ucForm').addEventListener('submit', function (e) {
      e.preventDefault(); $('#ucErr').textContent = ''; $('#ucSouhlasBox').classList.remove('chyba'); $('#ucMail').removeAttribute('aria-invalid');
      var nova = st.rezim === 'register', btn = $('#ucBtn'); btn.disabled = true;
      if (st.rezim === 'obnova') {   // stavy-v1.0: odkaz na nové heslo
        var em = $('#ucMail').value.trim();
        api('heslo-zapomenute.php', { email: em }).then(function (r) {
          btn.disabled = false;
          if (!r.ok) { $('#ucErr').textContent = chyba(r); if (r.error === 'bad_email') { $('#ucMail').setAttribute('aria-invalid', 'true'); $('#ucMail').focus(); } return; }
          var zp = $('#ucZpet'); zp.hidden = false;
          // stavy-v1.0: dokud jsou e-maily na serveru vypnuté, poctivě jinou cestou (žádný slib e-mailu, který nepřijde)
          zp.textContent = r.emaily === false ? 'E-maily ještě spouštíme. Napiš nám z tohoto e-mailu na info@banger-tipy.cz a nové heslo ti nastavíme.' : 'Hotovo. Když k e-mailu ' + em + ' máme účet, přišel ti odkaz na nové heslo. Platí 1 hodinu – mrkni i do spamu.';
        });
        return;
      }
      if (st.rezim === 'heslo') {   // stavy-v1.0: nové heslo z odkazu
        api('heslo-nove.php', { token: hesloT, password: $('#ucHeslo').value }).then(function (r) {
          btn.disabled = false;
          if (!r.ok) { $('#ucErr').textContent = chyba(r); if (r.error === 'bad_token') { hesloT = null; rezim('obnova'); $('#ucErr').textContent = chyba(r); } return; }
          $('#ucHeslo').value = ''; hesloT = null;
          try { history.replaceState(null, '', location.pathname); } catch (x) { }
          rezim('login'); nacti().then(function () { $('#ucPod').textContent = 'Nové heslo je uložené. Jsi přihlášený.'; });
        });
        return;
      }
      var telo = { email: $('#ucMail').value, password: $('#ucHeslo').value };
      if (nova) { telo.adult = $('#ucSouhlas').checked; telo.terms = $('#ucSouhlas').checked; }
      api(nova ? 'register.php' : 'login.php', telo).then(function (r) {
        btn.disabled = false;
        if (!r.ok && r.error === 'email_taken') { rezim('login'); $('#ucErr').textContent = 'Tento e-mail už má účet. Přihlas se, nebo klepni na Zapomenuté heslo.'; $('#ucHeslo').value = ''; $('#ucHeslo').focus(); return; }   // stavy-v1.0: rovnou přihlášení
        if (!r.ok) { $('#ucErr').textContent = chyba(r); if (r.error === 'consent_required') $('#ucSouhlasBox').classList.add('chyba'); if (r.error === 'bad_email') { $('#ucMail').setAttribute('aria-invalid', 'true'); $('#ucMail').focus(); } return; }
        $('#ucHeslo').value = ''; if (nova) koupit = null;   // nový účet má 3 dny zdarma – nákup nenabízet hned
        var po = nova && $('#ucTip').checked ? api('email-prefs.php', { tip_dne: true }) : Promise.resolve();
        po.then(function () {
          if (cilZapas && !koupit) { location.href = KOREN + 'zapas' + S + cilZapas + '.html'; return; }
          if (nova) { location.href = KOREN + '?vitej=1'; return; }   // ucet-v2.5 (kritik-uživatel, Lukáš 30. 12. 11:24): nový účet rovnou na dnešní tipy
          nacti();
        });
      });
    });
    $('#ucNSouhlas').addEventListener('change', function (e) { $('#ucNPlatit').disabled = !e.target.checked; });
    $('#ucNZpet').addEventListener('click', function () { $('#ucNakup').hidden = true; });
    $('#ucNPlatit').addEventListener('click', function () {
      if (!st.nakup || !$('#ucNSouhlas').checked) return;
      if (!st.platby) { brzy($('#ucNPlatit')); return; }   // predplatne-v1.6: bez zapnutého placení žádný požadavek na pay.php (server payments_off je pojistka)
      $('#ucNPlatit').disabled = true;
      api('pay.php', { product: st.nakup.product, digital_now: true, odkud: 'web', zpet: cilZapas || undefined }).then(function (r) {
        if (r.ok && r.gw_url) { location.href = r.gw_url; return; }
        $('#ucNakup').hidden = true; $('#ucPlatInfo').textContent = chyba(r);
      });
    });
    $('#ucTipEmail').addEventListener('change', function (e) {
      api('email-prefs.php', { tip_dne: e.target.checked }).then(function (r) { if (!r.ok) e.target.checked = !e.target.checked; });
    });
    $('#ucZrusit').addEventListener('click', function () {
      if (!confirm('Opravdu zrušit další platby? Předplatné ti doběhne do konce zaplaceného období.')) return;
      // stavy-v1.0: výsledek vidět hned – dřív se psal do #ucPlatInfo v sekci, která je předplatiteli schovaná (zrušení vypadalo, že nic neudělalo)
      var zb = $('#ucZrusit'), zt = zb.firstChild; zb.disabled = true;
      api('premium-cancel.php', {}).then(function (r) {
        zb.disabled = false;
        if (r.ok && st.ja) { st.ja.zruseno = true; kresli(); return; }   // řádek Předplatné: „zrušené, doběhne 21. 1. 2027“, tlačítko zmizí
        if (zt && zt.nodeType === 3) { zt.nodeValue = chyba(r); setTimeout(function () { zt.nodeValue = 'Zrušit předplatné'; }, 5000); }
      });
    });
    // stavy-v1.0: po odhlášení smazat uložený stav účtu (jinak ostatní stránky ještě 10 min ukazovaly odemčeno) a začít s přihlášením
    $('#ucOdhlasit').addEventListener('click', function () { api('logout.php', {}).then(function () { st.ja = null; try { sessionStorage.removeItem('banger_ja'); sessionStorage.removeItem('banger_tg'); } catch (e) { } document.documentElement.classList.remove('ja-prem', 'ja-zkus', 'ja-konec'); rezim('login'); kresli(); window.scrollTo(0, 0); }); });
    if (q.has('platba')) $('#ucPlatInfo').textContent = 'Děkujeme. Platbu ověřujeme u GoPay, předplatné se zapne do minuty.';
    nacti();
  });
})();

/* ucet-v3.0 (Lukáš 30. 12. 17:29: „mám připojený Telegram a pořád svítí Připojit“): po návratu z Telegramu stránku jednou obnovit, ať je vidět nový stav */
document.addEventListener('visibilitychange', function () { try { if (document.visibilityState === 'visible' && sessionStorage.getItem('banger_tg_cekam')) { sessionStorage.removeItem('banger_tg_cekam'); setTimeout(function () { location.reload(); }, 1500); } } catch (e) { } });
