// BANGER aplikace – app-v0.11 (vzhled VOL2: stadion, ledové panely, barvy klubů; app-v0.10 věta u Tipu dne bez skloňování názvu týmu; app-v0.9 menší písma jen s českými znaky; app-v0.8 první dotaz na průvodce zdarma; app-v0.7 přepínač Včera/Dnes/Zítra, prázdný večer, shrnutí nákupu a návrat na zápas po platbě; app-v0.6 souhlas 18+ a s podmínkami, souhlas s okamžitým dodáním před platbou; app-v0.5 písma u webu; app-v0.4 Tip dne e-mailem; app-v0.3 asistent si pamatuje poslední 2 výměny)
// Vzhled, karta zápasu a texty převzaté z veřejných stránek (web-gen-v0.5) podle docs/UX_KRITIKA.md:
// nahoře Včera → Tip dne → zápasy (max. 3 údaje na kartě) → jedno zlaté tlačítko; góly zamčené přímo na kartě.
// Data: /data/dnes.json (generátor), účet a kredity: /api/*.php (server-v0.3).
// Všechna data se vkládají přes textContent, nikdy jako HTML.
'use strict';
const VERZE = 'app-v5.13';   // app-v5.13 (NB): zkoušející i po zkoušce jeden text tlačítka „Pokračovat za 249 Kč měsíčně“
//   // app-v5.12 (jeden-seznam-v1.0, NB): seznam ztrát = Co dostaneš (3 hlavní + A k tomu N dalších nástrojů), N se nemění, BANGER Premium za 249 Kč
//   // app-v5.11 (noc-NC, kritik celku): nepřihlášený vždy formulář, Tip dne s výzvou podle stavu, Telegram v Účtu jako web, seznam ztrát stejný jako web
// app-v5.10:   // app-v5.10 (noc-NC): bez zapnutých e-mailů appka neslibuje e-mail u hlídání brankářů („Upozornění spouštíme brzy“)
// app-v5.9:   // app-v5.9 (noc-NC): sw.js uklízí staré mezipaměti
// app-v5.8:   // app-v5.8 (nove-stranky-v1.8, 1. 1. 2027): věta o gólech jen u budoucích zápasů
//      // app-v5.7 (stavy-v1.0, NB): me.php anonymu 200 → přihlášený jen s e-mailem, zrušené předplatné, odhlášení maže stav, zámek gólů „V předplatném“
//    // app-v5.6 (noc-NC, 1. 1. 2027): Účet ve všech stavech jako web (konec zkoušky, po zkoušce, Koupit → „Platby spouštíme brzy“), čas konce v UTC, Statistiky NHL bez 404, Jak nám to jde
// app-v5.4:   // app-v5.4 (konec-zkousky-v1.0, 1. 1. 2027): zkoušející vidí, o co všechno přijde
// app-v5.3:   // app-v5.3 (zavri-v1.0, 1. 1. 2027): rozbalené se samo zavře mimo obraz (zavri.js)
//   // app-v5.2 (den-noci-v1.0, 1. 1. 2027): hokejový den do 10:00, Tip dne patří k noci, čas vůči teď (kdyTed)
// app-v5.1:   // app-v5.1 (goly-dop-v2.0, Lukáš 1. 1. 2027 0:24): u gólů „Góly nám teď nevycházejí“ + obhajoba a obě čísla, věty podle živé bilance
// app-v5.0:   // app-v5.0 (zive-v2.0, Lukáš 31. 12. 23:05): živý stav zápasů a vyhodnocení tipu z /api/zive.php
// app-v4.9:   // app-v4.9 (goly-dop-v1.0, Lukáš 31. 12. 21:47): u gólů doporučení (text v1, od app-v5.1 goly-dop-v2.0), tipy na góly ve Výsledcích po rozkliknutí
// app-v4.8:   // app-v4.8 (rok-od-v1.0, Lukáš 31. 12. 20:34): „od 6. 12. 2026“ i s rokem     // app-v3.9 (ucet-neomezene-v1.0): Neomezené členství     // app-v3.8 (kurzy-cz-v2.0): Tip dne a favorité s nejlepším českým kurzem a názvem sázkovky   // app-v3.7 (ucet-login-v1.0): u Přihlásit bez souhlasů   // app-v3.5 (predplatne-v1.7): z nabídky jen premium_month (249 Kč měsíčně)   // app-v3.2 (menu-bez-cechu-v1.0): Češi v NHL pod dnešními zápasy   // app-v3.1 (jak-sazet-v1.0): Bankroll v menu a liště přejmenován na Jak sázet   // app-v2.54: vítěz od 2021/22; app-v2.53 (backtest-od-2023): zpětný výpočet od roku z test.json (góly od 2023/24)   // app-v2.26: tlačítko Vstoupit do klubu VIP
//   // app-v2.25: zamčené tipy kromě Tipu dne, hlídání brankářů jen v předplatném
//   // app-v2.24: nabídka Celý BANGER za 249 Kč místo jen Kdo dá gól (Lukáš 25. 12. 20:30)
// app-v2.23: góly proti čáře sázkovky
// app-v2.22:   // app-v2.22: oprava service workeru (stránka vždy čerstvá)
// app-v2.21:   // app-v2.21: jen nová verze souborů, aby prohlížeče načetly opravu přihlášení (nahled-v1.2, 24. 12.) / app-v2.20: volné místo první obrazovky doplní odkazy na web (plocha2.js, Lukáš 24. 12.) / app-v2.19: „Kurz na vítěze do rozhodnutí“ (Petr 18. 12. 22:31)
// app-v2.18:   // app-v2.18: BANGER VIP – nákup přes ?koupit=vip_month, vstup do Telegram kanálu jen pro členy (ostatním beze změny)
// app-v2.17:   // app-v2.17: garance „měsíc v minusu“ zrušena, jen výměna textu (Lukáš 18. 12. 16:37, pred_po 0 rozdílů)   // app-v2.16: kritik 70. kolo   // app-v2.15: kritik 69. kolo   // app-v2.14: kritik 68. kolo   // app-v2.13: kritik 67. kolo   // app-v2.12: kritik 66. kolo   // app-v2.11: kritik 65. kolo   // app-v2.10: kritik 64. kolo   // app-v2.09: kritik 63. kolo   // app-v2.08: kritik 62. kolo   // app-v2.07: kritik 61. kolo   // app-v2.06: kritik 60. kolo   // app-v2.05: kritik 58. kolo   // app-v2.04: kritik 57. kolo   // app-v2.03: kritik 56. kolo   // app-v2.02: kritik 55. kolo   // app-v2.01: kritik 54. kolo   // app-v2.00: kritik 53. kolo   // app-v1.99: kritik 52. kolo   // app-v1.98: kritik 51. kolo   // app-v1.97: kritik 50. kolo   // app-v1.96: kritik 49. kolo   // app-v1.95: kritik 48. kolo   // app-v1.94: kritik 47. kolo   // app-v1.93: kritik 46. kolo   // app-v1.92: kritik 45. kolo   // app-v1.91: kritik 44. kolo (řádek výsledku jako web, neutrální linky)   // app-v1.90: kritik 43. kolo (3 hodnoty na ose)   // app-v1.89: kritik 42. kolo   // app-v1.88: nadpis Tipů na počítači jako ostatní záložky   // app-v1.87: hláška o zpoždění plochá   // app-v1.86: proužek tipu v okraji   // app-v1.85: kritik 33. kolo   // app-v1.84: kritik 32. kolo (mezery, nic nevykukuje nad lištou)   // app-v1.83: okraj 16 jako web, dorovnání i bez useknutí   // app-v1.82: titulek karty u podtitulku   // app-v1.81: kritik 28. kolo   // app-v1.80: Výsledky zase načítají (chyba v grafu), Kdo dá gól plochý   // app-v1.79: graf s nulou a plnými linkami   // app-v1.78: řádek zápasu jako web   // app-v1.77: výplň první obrazovky zmizí po posunutí   // app-v1.76: kritik 23. kolo   // app-v1.75: plocha2 vybírá menší díru   // app-v1.74: zkratky v řádcích od levé hrany, graf 96 px, bez linky nad zárukou   // app-v1.73: přepínač dnů na jeden řádek   // app-v1.72: kritik 17. kolo   // app-v1.71: kritik 16. kolo   // app-v1.70: kritik 15. kolo (mezery mezi bloky, nadpis záruky)   // app-v1.69: kritik 14. kolo (proužek tipu, jedno hlavní číslo, nadpisy)   // app-v1.68: logo, částky a text záruky jako web   // app-v1.67: první obrazovka dorovnaná rozdělením po mezerách (plocha2.js)   // app-v1.66: jednoplochová obrazovka – krabice jen hlavní karta, seznamy ploché   // app-v1.65: vzhled app-v1.60 (vráceno) + malé zkratky místo erbů beze změny rozložení   // app-v1.60   // app-v1.60: Góly nahoře stejně jako Vítěz, bez „malý vzorek“   // app-v1.59: sloupec na počítači   // app-v1.58: osa grafu jako web   // app-v1.57: kritik 12. kolo   // app-v1.56: rozdělený panel nad lištou   // app-v1.55: nadpis Tipu dne jako web   // app-v1.54: kritik 10. kolo (graf jako web, mezera Kdo dá gól)   // app-v1.53: kurz na vítěze vč. prodloužení (4a-31)   // app-v1.48: kritik 5. kolo   // app-v1.45: písmo na stupnici v8   // app-v1.44: Výsledky bez osamělého nadpisu nad lištou   // app-v1.43: hláška o výpadku se zalamuje   // app-v1.42: vsaď teď až po potvrzení brankářů   // app-v1.41: 249 Kč navždy pro prvních 200, pak 249 Kč   // app-v1.39: Tip dne zase stejný jako web; řádky na počítači; podnadpis Tipu dne se šancemi   // app-v1.38: Tabulka pod Výsledky (4a-25)   // app-v1.37: Tip dne drží celý večer   // app-v1.36: „na každý náš tip“ na jeden řádek   // app-v1.35: Výsledky Góly po řádcích   // app-v1.34: Výsledky – trefa vítěze 60 %   // app-v1.33: kdy vsadit v hlavičce Tipu dne   // app-v1.32: Výsledky bez věty „Tak by to vyšlo…“   // app-v1.31: na první obrazovce i řádek zápasu (nadpis dne skrytý, den ukazuje přepínač)   // app-v1.30: kritik 3. kolo   // app-v1.29: nadpis Včera a Kdo dá gól nad panelem, podnadpis jako web   // app-v1.28: kritik 2. kolo   // app-v1.27: kritik – jedno hlavní číslo, legenda Včera, zisk ze 100 Kč   // app-v1.26: opravy podle kritika (kurz, popisky, zelený řádek Tipu dne)   // app-v1.25: srozumitelné popisky Tipu dne   // app-v1.24: „Naše tipy měsíc v minusu?“   // app-v1.23: řádek Včerejší Tip dne   // app-v1.22: Tip dne vždycky (model / výhodný kurz / nejvyšší šance)   // app-v1.19: šedé texty čitelnější (kontrast 5:1)   // app-v1.18: Výsledky všechny dny jako web   // app-v1.15: pojistka první obrazovky, Účet bez ceny
// app-v1.12:   // app-v1.12: Výsledky po dnech jako web (kritik 17)
// app-v1.11:   // app-v1.11: kritik 16 (góly po dnech, bez dvojího „od 6. 12.“)
// app-v1.10:   // app-v1.10: Účet – zaškrtávátka a spodní okraj (kritik 15)
// app-v1.09:   // app-v1.09: kritik 14 (jí/mu, zaškrtávátka 44 px, popisky jako web)
// app-v1.08:   // app-v1.08: kritik 13 (díra pod přepínačem dnů, texty jako web)
// app-v1.07:   // app-v1.07: kritik 12 (ze 4, 4 góly, řádky gólů jako web)
// app-v1.06:   // app-v1.06: kritik 11 (bez díry ve Výsledcích, odkazy 44 px, jednotná garance)
// app-v1.05:   // app-v1.05: nadpis nezůstane sám u lišty, velké posuny ne (kritik 10)
// app-v1.04:   // app-v1.04: karty podle obsahu (kritik 9)
// app-v1.03:   // app-v1.03: velké číslo místo děr v kartě Výsledků
// app-v1.02:   // app-v1.02: kritik 8 (řádky Výsledků zkratkami, bez dvojího „malý vzorek“)
// app-v1.01:   // app-v1.01: přepínač Vítěz / Góly ve Výsledcích
// app-v1.00:   // app-v1.00: kritik 7 (4. pád, garance, Účet)
// app-v0.99:   // app-v0.99: box Tipu dne se nenafukuje (kritik 6)
// app-v0.98:   // app-v0.98: kritik 6 (Výsledky bez díry, Účet)
// app-v0.97:   // app-v0.97: čísla ze zpětného testu z /data/test.json (4a-5)
// app-v0.96:   // app-v0.96: tmavé lišty prohlížeče (color-scheme), koncový bod grafu, texty na 1–2 plné řádky
// app-v0.95:   // app-v0.95: opravy 4. kola kritika (garance bez zelené, 1řádkové texty, odkaz 44 px, šipka výběru)
// app-v0.94:   // app-v0.94: garance jako hlavní argument „Měsíc v minusu? Nevadí, další máš zdarma.“ (Lukáš 11:03–11:05)
// app-v0.93:   // app-v0.93: první obrazovka bez díry pod hlavičkou, místo zaplní přepínač dnů a celé řádky zápasů (Lukáš 10:59); cena na 1 řádek
// const VERZE_STARA = 'app-v0.92';   // app-v0.92: „vyšlo přes 1 060 z 1 921 tipů“ (Lukáš 10:29)
// app-v0.91:   // app-v0.91: pruh Včera – nadpis na jeden řádek, zkratky týmů
// app-v0.90:   // app-v0.90: bez slova přepočet – „Náš výpočet od října 2019“ (Lukáš 10:20)
// app-v0.89:   // app-v0.89: kratší nadpis přepočtu, menší červené číslo živých tipů
// app-v0.88:   // app-v0.88: „Tipy na vítěze od října 2019 · přepočet“
// app-v0.87:   // app-v0.87: nahoře to, co vychází; měsíc v minusu ukazuje garanci
// app-v0.86:   // app-v0.86: Výsledky – nahoře dlouhodobý test, živé tipy pod ním
// app-v0.85:   // app-v0.85: opravy z 3. kola kritika (lišta, hlavní box jako web, cena, Účet, Výsledky)
// app-v0.84:   // app-v0.84: garance „měsíc v minusu = měsíc navíc zdarma“ u nabídky a v ceníku
// app-v0.83:   // app-v0.83: Účet a spodní lišta jako web v8
// app-v0.82:   // app-v0.82: Výsledky v aplikaci jako web v8
// app-v0.81:   // app-v0.81: řádky zápasů jako na webu v8
// app-v0.80:   // app-v0.80: vzhled v8 (Inter, barvy webu v8, prémiové erby F, tabule v Tipu dne)
// app-v0.76:   // app-v0.76: nákup jen na webu – v nainstalované aplikaci (a v budoucí verzi pro obchody, ?obchod) se jen přihlašuje (Lukáš 12. 12. 8:45)
const V_APLIKACI = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true || new URLSearchParams(location.search).has('obchod');
const PRO_OBCHOD = new URLSearchParams(location.search).has('obchod');   // verze pro Google Play / App Store: bez odkazu na placení
window.BANGER_APP = true;   // app-v2.35: stránky webu otevřené ve vrstvě aplikace se podle toho schovají hlavičku (plocha2.js)
const KOREN = location.origin + String.fromCharCode(47);   // app-v2.35: kořen webu skládaný za běhu – lomítka v textu přepisuje převod odkazů při stavbě (app-v2.34 tím vedla na 404)
const wurl = (u) => (u || '').replace(/^(\.\.\/)+zapas\//, KOREN + 'zapas' + String.fromCharCode(47));   // app-v2.34/2.35: zápas na novém webu, ne na staré stránce
const WEB_NAKUP = location.origin + location.pathname.replace(/app\/?(index\.html)?$/, '') + 'app/#ucet';   // app-v0.70: vzhled v7 (web/DESIGN.md 1.1) + rytmus mezer první obrazovky (MEZ_MAX 24, zbytek do výšky boxu)
const PRAHA = 'Europe/Prague';
const $ = (s) => document.querySelector(s);
const st = { historie: [], data: null, ja: null, nabidka: [], baliky: {}, produkty: [], platbyZapnute: false, uvitaci: 3, rezim: 'register', cil: null, zvyrazni: null, den: null, zpet: null, nakup: null };

const ZAMEK = '<svg class="ico" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M5.5 7V5a2.5 2.5 0 015 0v2" stroke="currentColor" stroke-width="1.5"/></svg>';

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function pct(p) { return Math.round(p * 100) + '\u00a0%'; }
function kurz(x) { return x ? x.toFixed(2).replace('.', ',') : '–'; }
function cislo(x) { return (Math.round(x * 10) / 10).toLocaleString('cs-CZ'); }   // app-v0.21: vždy jedno desetinné místo (dřív 6,17 vedle 6,1)
function prahaDatum(iso) { return new Intl.DateTimeFormat('en-CA', { timeZone: PRAHA }).format(new Date(iso)); }
function dnesPraha() { const d = prahaDatum(new Date(Date.now() - 10 * 3600e3).toISOString()), dn = (st.data && st.data.den) || ''; return dn > d ? dn : d; }   // den-noci-v1.0 (app-v5.1): hokejový den jako web a server – do 10:00 ještě noc, dřív jen když je celá dohraná (den z dnes.json)
const DNY4 = ['neděli', 'pondělí', 'úterý', 'středu', 'čtvrtek', 'pátek', 'sobotu'];
function prahaCasti(t) { const o = {}; new Intl.DateTimeFormat('en-GB', { timeZone: PRAHA, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t).forEach((x) => { o[x.type] = x.value; }); return o; }
function kdyTed(iso) {   // kdy-v1.0 (app-v5.1, Lukáš 1. 1. 2027 0:11): čas zápasu vždy jednoznačně vůči teď – stejně jako web (VSAD_JS) a server (kdy.php)
  const s = new Date(iso); if (isNaN(s)) return null; const n = new Date(Date.now()), a = prahaCasti(s), c = prahaCasti(n);
  const ds = Date.UTC(+a.year, +a.month - 1, +a.day), k = Math.round((ds - Date.UTC(+c.year, +c.month - 1, +c.day)) / 864e5), h = +a.hour % 24, nh = +c.hour % 24, t = h + ':' + a.minute, den = DNY4[new Date(ds).getUTCDay()];
  if (s <= n) return k === 0 ? 'dnes ' + t : k === -1 ? 'včera ' + t : (+a.day) + '. ' + (+a.month) + '. ' + t;
  if (h < 6) return k === 0 || (k === 1 && nh >= 6) ? 'dnes v noci ' + t : 'v noci na ' + den + ' ' + t;
  if (k === 0) return 'dnes ' + t; if (k === 1 && nh >= 6) return 'zítra ' + t;
  return (den === 'středu' || den === 'čtvrtek' ? 've ' : 'v ') + den + ' ' + t;
}
function posunDen(d, n) { return new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
// app-v5.6 (noc-NC): databáze je ve světovém čase (server app.php SET time_zone +00:00) – premium_until číst jako UTC, jinak by u nás konec zkoušky ukazoval o hodinu dřív
function kdyUtc(s) { const t = String(s || '').replace(' ', 'T'); return new Date(/[zZ]$|[+-]\d\d:?\d\d$/.test(t) ? t : t + 'Z'); }
function kc(sto) { return (sto > 0 ? '+' : sto < 0 ? '−' : '') + Math.abs(sto).toLocaleString('cs-CZ') + ' Kč'; }
const DNY = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];
function denSlovy(d) {
  const dnes = dnesPraha();
  const pp = prahaDatum(new Date(Date.now()).toISOString()) > dnes;   // kdy-v1.0: po půlnoci (noc ještě běží) je další hokejový den už dnešní večer
  if (d === dnes) return pp ? 'Dnes v noci' : 'Dnes večer a v noci';
  if (d === posunDen(dnes, 1)) return pp ? 'Dnes večer a v noci' : 'Zítra večer a v noci';
  const x = new Date(d + 'T12:00:00Z'); const n = DNY[x.getUTCDay()];
  return `${n.charAt(0).toUpperCase() + n.slice(1)} ${x.getUTCDate()}. ${x.getUTCMonth() + 1}.`;
}
let TIP_KURZ = {};   // app-v1.26 (kritik): Tip dne s výhodným kurzem je v seznamu zeleně jako tip
const tipKdo = (z) => (z.tip === 'home' ? z.home : z.tip === 'away' ? z.away : TIP_KURZ[z.gameId] || null);
const kratce = (z, t) => (t === z.home ? z.homeShort : z.awayShort);
const hotovo = (z) => z.homeScore != null;
const hraje = (z) => !hotovo(z) && z.start <= new Date().toISOString();   // začal, výsledek ještě nemáme

async function api(cesta, telo) {
  const opt = telo === undefined ? { credentials: 'same-origin' }
    : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(telo) };
  try {
    const r = await fetch('/api/' + cesta, opt);
    const j = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, ...j };
  } catch (e) { return { ok: false, status: 0, error: 'offline' }; }
}

const CHYBY = {
  bad_login: 'Špatný e-mail nebo heslo.', email_taken: 'Tento e-mail už má účet. Přihlas se.',
  weak_password: 'Heslo musí mít aspoň 8 znaků.', bad_email: 'Zkontroluj e-mail.', too_many_attempts: 'Moc pokusů. Zkus to za 15 minut.',
  not_enough_credits: 'Večery se střelci máš vyčerpané. Další večer odemkneš v Účtu.', login_required: 'Nejdřív se přihlas.',
  ai_unavailable: 'Asistent teď neodpovídá. Kredit jsme ti vrátili.', rate_limited: 'Moc dotazů za hodinu. Zkus to později.',
  payments_disabled: 'Platby zatím nejsou zapnuté.', gateway_error: 'Platební brána teď neodpovídá. Zkus to za chvíli.',
  already_premium: 'Premium už máš.', offer_changed: 'Místa za 249 Kč se právě vyprodala. Obnov stránku, ukáže se aktuální cena.', offline: 'Nejsi připojený k internetu.', server_not_configured: 'Server zatím není nastavený.',
  not_found: 'Tipy na tento večer ještě nejsou hotové.',
  consent_required: 'Nejdřív zaškrtni souhlas.',
  monthly_limit: 'Tento měsíc už jsi vyčerpal dotazy na průvodce. Další půjdou zase od 1. dne příštího měsíce.',
};
const chyba = (r) => CHYBY[r.error] || 'Něco se nepovedlo. Zkus to znovu.';

// ---------- data ----------

async function nactiZapasy() {
  try {
    const r = await fetch('../data/dnes.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    st.data = await r.json();
    setTimeout(() => { fetch('../data/tipy.json', { cache: 'no-cache' }).catch(() => {}); }, 4000);   // app-v0.63: Výsledky ať jdou otevřít i bez signálu (uloží se do mezipaměti)
    if (st.data.tipyZamcene) {   // app-v0.62 (návrh placeného Tipu dne): texty registrace podle balíčků
      $('#loginUvod').innerHTML = 'Po registraci uvidíš Tip dne, všechny tipy a střelce na <b id="uvitaciKredity">' + (st.uvitaci || 3) + '</b> dny zdarma. Bez karty.';
      $('#regTipBox').lastChild.textContent = ' Posílej mi e-mailem, jak dopadl Tip dne (zdarma, kdykoli odhlásím)';
    }
    $('#stav').textContent = '';
  } catch (e) {
    if (!st.data) { st.data = { zapasy: [], vcera: {}, nenacteno: true }; $('#stav').textContent = 'Zápasy se nepodařilo načíst. Zkontroluj připojení, zkusíme to znovu za chvíli.'; }
  }
  kresli();
}

function golyZBaliku() {
  const out = {};
  for (const b of Object.values(st.baliky)) for (const g of (Array.isArray(b.content) ? b.content : [])) if (g && g.gameId) out[g.gameId] = g;   // app-v3.2: sada staty (staty-v1.0) má content jako objekt – dřív pád appky u předplatitele
  return out;
}
const balikNaDen = (d) => st.nabidka.find((b) => b.game_date === d);

// ---------- kreslení hlavní obrazovky ----------

// app-v0.35: zákazník vidí „střelci a góly na N večerů“ (app-v0.59), ne „kredit“ (kritika D1)
function vecery(n) { return `${n} ${n === 1 ? 'večer' : n >= 2 && n <= 4 ? 'večery' : 'večerů'}`; }
const ZASTARALE_MS = 8 * 3600 * 1000;   // stejně jako web (generuj.py ZASTARALE_H)
function zaseknuto(d) { return !d.aktualizace || Date.now() - Date.parse(d.aktualizace) > ZASTARALE_MS; }
function kdyAkt(iso) {
  if (!iso) return 'neznámo';
  const t = new Date(iso), f = new Intl.DateTimeFormat('cs-CZ', { timeZone: 'Europe/Prague', day: 'numeric', month: 'numeric', hour: 'numeric', minute: '2-digit' });
  const p = Object.fromEntries(f.formatToParts(t).map((x) => [x.type, x.value]));
  return `${p.day}. ${p.month}. ${['2','3','4','12','13','14'].includes(p.hour) ? 've' : 'v'} ${p.hour}:${p.minute}`;   // app-v0.19: „ve 3:30“
}

// ---------- chování jako aplikace (app-v0.38, Lukáš 10. 12.) ----------
// 1) první obrazovka končí přesně nad spodní lištou, žádný useknutý řádek
const AKUZ = { Carolina: 'Carolinu', Florida: 'Floridu', Minnesota: 'Minnesotu', Ottawa: 'Ottawu', Philadelphia: 'Philadelphii', 'Tampa Bay': 'Tampu Bay' };   // app-v1.00 kritik 7: 4. pád
function dorovnejObrazovku() {
  if (document.documentElement.classList.contains('v9')) return;   // app-v3.0: přirozené mezery jako web v9
  if (window.BANGER_P2) { if (window.BANGER_P2_FIT) window.BANGER_P2_FIT(); return; }   // app-v1.67: dorovnává plocha2.js (stejně jako web)
  // app-v0.93 (Lukáš 12. 12. 10:59, fotka „špatná práce s místem“): volné místo se nedává do děr ani do nafouknutého boxu.
  // 1) mezery stažené na 16 px, 2) pod Tipem dne se ukáže tolik celých věcí, kolik se vejde (přepínač dnů, nadpis dne, řádky zápasů),
  // 3) první věc, která se nevejde celá, jde až pod spodní lištu, 4) malý zbytek (< 1 řádek) se rovnoměrně rozdělí do mezer a boxu.
  const MEZ = 16, MEZ_MAX = 24, BOX_MAX = 0, DOLE = 12;   // app-v1.04 kritik 9: box se nenafukuje vůbec   // app-v0.95 (kritik): mezera hlavička→nadpis nejvýš 24
  const hero = document.querySelector('#hero .hero'), nadpis = document.querySelector('#v-zapasy h1'), obal = document.querySelector('#v-zapasy');
  const prep = document.querySelector('#prepinac');
  const rady = prep ? [prep].concat([...document.querySelectorAll('#dny > *:not([hidden]) > *, #dny .m8')].filter((e, i, a) => a.indexOf(e) === i && !e.querySelector('.m8') && e.getBoundingClientRect().left >= -2 && e.getBoundingClientRect().left < innerWidth - 10)) : [];
  document.querySelectorAll('#dny > *').forEach((e) => { e.style.removeProperty('margin-top'); });
  document.querySelectorAll('.list.rozdel').forEach((l) => { l.classList.remove('rozdel'); l.querySelectorAll('.kon, .zac').forEach((e) => e.classList.remove('kon', 'zac')); });   // app-v1.56
  [hero, ...rady].forEach((e) => { if (e) { e.style.marginTop = ''; e.style.paddingTop = ''; e.style.paddingBottom = ''; e.style.minHeight = ''; } });
  if (obal) obal.style.paddingTop = '';
  if (!window.matchMedia('(max-width:719px)').matches || !hero || window.scrollY > 40 || $('#v-zapasy').hidden) return;
  const lis = document.querySelector('.tabbar'), dno = lis && getComputedStyle(lis).display !== 'none' ? lis.getBoundingClientRect().top : innerHeight;
  ['#hero .why-1', '#podnadpis'].forEach((q) => { const e = document.querySelector(q); if (e) e.classList.remove('skryt'); });
  ['#hero .why-1', '#podnadpis'].forEach((q) => { const e = document.querySelector(q); if (e && hero.getBoundingClientRect().bottom > dno - 4) e.classList.add('skryt'); });
  const r = (e) => e.getBoundingClientRect(), cs = (e, k) => parseFloat(getComputedStyle(e)[k]) || 0;
  const pridej = (e, k, d) => { e.style[k] = cs(e, k) + d + 'px'; };
  const hdr = document.querySelector('.hdr'), hdrDole = hdr ? r(hdr).bottom : 0;
  const predBox = [document.querySelector('#podnadpis'), nadpis].find((e) => e && !e.classList.contains('skryt') && r(e).height > 0);
  // 1) pevné mezery
  const mezery = [];
  if (nadpis && obal) { pridej(obal, 'paddingTop', MEZ - (r(nadpis).top - hdrDole)); mezery.push([obal, 'paddingTop']); }
  pridej(hero, 'marginTop', MEZ - (r(hero).top - (predBox ? r(predBox).bottom : hdrDole))); mezery.push([hero, 'marginTop']);
  if (prep) { pridej(prep, 'marginTop', MEZ - (r(prep).top - r(hero).bottom)); }
  // 2) kolik celých věcí se vejde
  let konec = hero, dalsi = rady[0] || null;
  for (let i = 0; i < rady.length; i++) { const e = rady[i]; if (r(e).height === 0) continue; if (r(e).bottom <= dno - DOLE) { konec = e; dalsi = rady[i + 1] || null; } else { dalsi = e; break; } }
  // nadpis sekce nesmí zůstat sám na spodním okraji – pak jde pod lištu i s ním
  while (konec !== hero && konec !== prep && /^H[1-6]$/.test(konec.tagName) || (konec.matches && konec.matches('.sec-h, .den-h, section.sec'))) { const i = rady.indexOf(konec); dalsi = konec; konec = i > 0 ? rady[i - 1] : hero; }
  if (konec !== hero && prep) mezery.push([prep, 'marginTop']);
  // 4) zbytek rovnoměrně: nejdřív mezery do MEZ_MAX, pak box, pak zase mezery
  let volno = Math.max(0, dno - DOLE - r(konec).bottom);
  const nm = mezery.length, doMax = Math.min(volno / (nm + 1), MEZ_MAX - MEZ);
  mezery.forEach(([e, k]) => pridej(e, k, doMax)); volno -= doMax * nm;
  const box = Math.min(BOX_MAX, volno); pridej(hero, 'paddingTop', box / 2); pridej(hero, 'paddingBottom', box / 2); volno -= box;
  // app-v1.31 (kritik 3. kolo bod 17): mezery nejvýš 24 px, žádné další rozdělování zbytku do děr   // hlavička→nadpis nejvýš 24 (Lukáš 10:59)   // app-v0.99 kritik 6: zbytek rovnoměrně do mezer, box se nenafukuje
  if (volno > 0) { const b2 = 0; pridej(hero, 'paddingTop', b2 / 2); pridej(hero, 'paddingBottom', b2 / 2); }
  // 3) první nevejdoucí věc až pod lištu (žádný useknutý řádek nad lištou)
  if (dalsi) { let t = dalsi; while (t.parentElement && t.parentElement.id !== 'dny' && t.parentElement.firstElementChild === t && t.parentElement !== document.body) t = t.parentElement;   // okraje se slévají → posunout celý blok
    if (t.parentElement && t.parentElement.id === 'dny' && t.parentElement.firstElementChild === t) t = t.parentElement.firstElementChild;
    if (r(dalsi).top < dno) { t.style.setProperty('margin-top', cs(t, 'marginTop') + (dno - r(dalsi).top + 12) + 'px', 'important');
      const ls = t.parentElement; if (ls && ls.classList.contains('list') && t.previousElementSibling) { ls.classList.add('rozdel'); t.previousElementSibling.classList.add('kon'); t.classList.add('zac'); mezeraPryc(t, ls); } } }   // app-v1.56 (kritik 11. kolo): panel se rozdělí – nad lištou končí zaobleným rohem, ne prázdným kusem panelu   // CSS má u sekcí !important
}
// app-v1.56: jakmile mezera pod prvním řádkem odjede nahoru z obrazovky, seznam se zase spojí (bez poskočení)
let mezeraHl = null;
function mezeraPryc(t, ls) {
  if (mezeraHl) removeEventListener('scroll', mezeraHl);
  mezeraHl = () => { if (!t.isConnected) { removeEventListener('scroll', mezeraHl); mezeraHl = null; return; }
    const kn = t.previousElementSibling; if (kn && kn.getBoundingClientRect().bottom < 0) { const m = parseFloat(t.style.marginTop) || 0; t.style.removeProperty('margin-top'); ls.classList.remove('rozdel'); ls.querySelectorAll('.kon, .zac').forEach((e) => e.classList.remove('kon', 'zac')); if (m) scrollBy(0, -m); removeEventListener('scroll', mezeraHl); mezeraHl = null; } };
  addEventListener('scroll', mezeraHl, { passive: true });
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => dorovnejObrazovku());
window.addEventListener('resize', () => { clearTimeout(dorovnejObrazovku.t); dorovnejObrazovku.t = setTimeout(dorovnejObrazovku, 150); });
// 2) přejetí prstem po zápasech přepne Včera / Dnes / Zítra, seznam jede s prstem
(function prejeti() {
  let x0 = 0, y0 = 0, dx = 0, sled = false, roz = false;
  const klid = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.addEventListener('touchstart', (e) => {
    const t = e.target.closest && e.target.closest('#dny, #prepinac');
    if (!t || e.touches.length !== 1 || $('#v-zapasy').hidden) { sled = false; return; }
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; sled = true; roz = false; $('#dny').style.transition = '';
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!sled) return;
    const mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
    if (!roz) { if (Math.abs(mx) < 10 && Math.abs(my) < 10) return; roz = true; if (Math.abs(mx) < Math.abs(my) * 1.5) { sled = false; return; } }
    dx = mx; if (!klid) $('#dny').style.transform = `translateX(${dx * 0.5}px)`;
  }, { passive: true });
  document.addEventListener('touchend', () => {
    if (!sled || !roz) return; sled = false;
    const tl = [...document.querySelectorAll('#prepinac button')], i = tl.findIndex((b) => b.getAttribute('aria-selected') === 'true');
    const cil = dx < -70 ? i + 1 : dx > 70 ? i - 1 : -1, d = $('#dny');
    if (cil >= 0 && cil < tl.length) {
      tl[cil].click();
      if (!klid) { d.style.transition = ''; d.style.transform = `translateX(${dx < 0 ? 40 : -40}px)`; d.style.opacity = '0';
        requestAnimationFrame(() => requestAnimationFrame(() => { d.style.transition = 'transform .2s ease-out, opacity .2s ease-out'; d.style.transform = ''; d.style.opacity = ''; })); }
    } else { d.style.transition = 'transform .2s ease-out'; d.style.transform = ''; }
  });
})();

// app-v0.46 (web-gen-v5.3): v seznamu zápasů ukázat čas jen u prvního zápasu, který v tu dobu začíná
// app-v0.59: erb týmu (stejný jako web-gen-v6.0 znak())
// app-v0.75: druhá barva pro pruh erbu – když málo kontrastuje s hlavní (pod 2:1), bílá nebo tmavá (stejně jako web-gen-v8.4)
function lum(c) { const f = (x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); const v = [1, 3, 5].map((i) => f(parseInt(c.slice(i, i + 2), 16) / 255)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }
function barva2(t, c) { const c2 = BARVY2[t] || '#0b1d2e'; try { const [a, b] = [lum(c), lum(c2)].sort((x, y) => y - x); if ((a + 0.05) / (b + 0.05) >= 2) return c2; return lum(c) > 0.35 ? '#0b1220' : 'rgba(255,255,255,.85)'; } catch (e) { return c2; } }
const ERB_F = {"ANA":["#9f4409","#ba561c","#853909"],"BOS":["#d99f2d","#f4b43a","#c58c07"],"BUF":["#104098","#2054b4","#002e85"],"CAR":["#b02a2d","#cc3d3d","#9b0f1b"],"CBJ":["#224879","#305b94","#113767"],"CGY":["#af2933","#cb3c43","#9a0d22"],"CHI":["#af2932","#cb3c42","#9a0d21"],"COL":["#742a41","#8e3a53","#611932"],"DAL":["#006847","#127e58","#015539"],"DET":["#b02a2d","#cc3d3d","#9b0f1b"],"EDM":["#aa3610","#c64822","#922801"],"FLA":["#af2933","#cb3c43","#9a0d22"],"LAK":["#474e51","#546369","#373e41"],"MIN":["#22523f","#2e6750","#0f4230"],"MTL":["#ac2530","#c83840","#97051f"],"NJD":["#b02a2d","#cc3d3d","#9b0f1b"],"NSH":["#d99f2d","#f4b43a","#c58c07"],"NYI":["#00539b","#1567b7","#00437f"],"NYR":["#0b3da1","#1c51be","#012d88"],"OTT":["#af2933","#cb3c43","#9a0d22"],"PHI":["#aa3611","#c64823","#922802"],"PIT":["#d99f2d","#f4b43a","#c58c07"],"SEA":["#2f6f6f","#398585","#1b5e5e"],"SJS":["#006d75","#0b838c","#035a61"],"STL":["#104099","#2054b5","#002e86"],"TBL":["#1c4587","#2b58a2","#0a3474"],"TOR":["#214583","#30589e","#113471"],"UTA":["#2a6899","#387db5","#155786"],"VAN":["#017837","#1a8f47","#05642e"],"VGK":["#b4975a","#cdac66","#a18548"],"WPG":["#004c97","#1560b3","#003c7b"],"WSH":["#af2933","#cb3c43","#9a0d22"]};   // app-v0.80: barvy erbů F (web-gen v8-1.6, sjednocené v OKLCH): [hlavní, světlo shora, stín dole]
const SQ_F = 'M50 0C86 0 97 3 98.5 20 99.7 30 100 40 100 50S99.7 70 98.5 80C97 97 86 100 50 100S3 97 1.5 80C.3 70 0 60 0 50S.3 30 1.5 20C3 3 14 0 50 0Z';
let ERB_N = 0;
const ERB_STYL = 'E';   // app-v1.14: styl E – medaile (Petr 12. 12. „Zkusme E“); zpět na 'F'
const ERB_ZK = {"ANA":"#f49567","BOS":"#dca744","BUF":"#85b1fe","CAR":"#f98e87","CBJ":"#8ab4ec","CGY":"#f98e8b","CHI":"#f98e8a","COL":"#ea94a9","DAL":"#72c59f","DET":"#f98e87","EDM":"#f79275","FLA":"#f98e8b","LAK":"#c9cdd2","MIN":"#8cbea7","MTL":"#f98e8b","NJD":"#f98e87","NSH":"#dca744","NYI":"#78b5fc","NYR":"#87b1fe","OTT":"#f98e8b","PHI":"#f79275","PIT":"#dda744","SEA":"#7fbebe","SJS":"#6cc1c9","STL":"#86b1fe","TBL":"#83b2fd","TOR":"#88b2f9","UTA":"#79b8ee","VAN":"#6ec885","VGK":"#cbad70","WPG":"#7bb4fd","WSH":"#f98e8b"};
const ERB_ZK_ON = true;   // app-v1.65 (Lukáš 16. 12. 12:06): vzhled app-v1.60 + jen erby → malé zkratky ve STEJNĚ VELKÉM prvku
function erbF(t, velky, prazdny) {
  if (ERB_ZK_ON) { const sp = document.createElement('span'); sp.className = 'ef zk' + (velky ? ' v' : ''); sp.setAttribute('aria-hidden', 'true');
    sp.innerHTML = prazdny ? '<svg viewBox="0 0 100 100"></svg>' : `<svg viewBox="0 0 100 100" overflow="visible"${velky ? '' : ' preserveAspectRatio="xMinYMid"'}><text x="${velky ? 50 : 0}" y="50" dy=".35em" text-anchor="${velky ? 'middle' : 'start'}" font-size="${velky ? 34 : 50}" font-weight="800" letter-spacing="-.5" fill="${ERB_ZK[t] || '#9fc3d6'}">${t}</text></svg>`;
    return sp; }
  return erbF_kruh(t, velky);
}
function erbF_kruh(t, velky) {   // app-v0.80: prémiový erb F jako na webu – superelipsa, platinový rámeček, světlo shora, odlesk, barevný stín
  const [c, hore, dole] = ERB_F[t] || ['#2e6f86', '#3d82a0', '#245a70']; const u = 'ae' + (++ERB_N); const tr = ERB_STYL === 'E' ? 'translate(7 7) scale(.86)' : 'translate(3.5 3.5) scale(.93)'; const SQ = ERB_STYL === 'E' ? 'M50 1A49 49 0 1 1 49.99 1Z' : SQ_F;
  const tx = velky ? `<text x="50" y="51.5" dy=".35em" text-anchor="middle" font-size="30" font-weight="700" letter-spacing="1" fill="#000" opacity=".28">${t}</text><text x="50" y="50" dy=".35em" text-anchor="middle" font-size="30" font-weight="700" letter-spacing="1" fill="#fff">${t}</text>` : '';
  const sp = document.createElement('span'); sp.className = 'ef' + (velky ? ' v' : ''); sp.style.setProperty('--sh', c); sp.setAttribute('aria-hidden', 'true');
  sp.innerHTML = `<svg viewBox="0 0 100 100"><defs><linearGradient id="${u}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hore}"/><stop offset="1" stop-color="${dole}"/></linearGradient>`
    + `<linearGradient id="${u}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".24"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>`
    + `<linearGradient id="${u}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f6f8"/><stop offset=".5" stop-color="#b9bfc6"/><stop offset="1" stop-color="#6c737b"/></linearGradient>`
    + `<clipPath id="${u}c"><path d="${SQ}" transform="${tr}"/></clipPath></defs><path d="${SQ}" fill="url(#${u}k)"/><path d="${SQ}" transform="${tr}" fill="url(#${u}g)"/>`
    + `<g clip-path="url(#${u}c)"><ellipse cx="50" cy="8" rx="62" ry="46" fill="url(#${u}s)"/><rect y="78" width="100" height="22" fill="#000" opacity=".14"/></g>`
    + `<path d="${SQ}" transform="${tr}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1" vector-effect="non-scaling-stroke"/>${tx}</svg>`;
  return sp;
}
function znakEl(t) { return erbF(t, false); }   // app-v0.80: všechny erby v aplikaci = F
function seskupCasy() {
  document.querySelectorAll('.list').forEach((l) => { let p = ''; l.querySelectorAll('.m').forEach((m) => { const t = m.querySelector('.t'); const x = t ? t.textContent : ''; m.classList.toggle('stejny-cas', !!x && x === p); p = x; }); });
}
function kresli() {
  requestAnimationFrame(() => requestAnimationFrame(() => { seskupCasy(); dorovnejObrazovku(); if (window.BangerZive) window.BangerZive.nacti(); }));   // app-v1.33: po vykreslení i živé skóre   // app-v0.38: po každém vykreslení dorovnat první obrazovku; app-v0.46: stejný čas jen jednou
  const d = st.data; if (!d) return;
  // app-v0.29: bez dat (žádné připojení) jen jedna jasná zpráva, ne „zpožďují se“ + „nehraje se“ zároveň
  ['#vcera', '#hero', '#dny', '#prepinac'].forEach((x) => { const e = $(x); if (e) e.hidden = !!d.nenacteno; });
  document.querySelector('#v-zapasy .legenda').hidden = !!d.nenacteno;
  if (d.nenacteno) return;
  const gol = golyZBaliku();
  for (const z of d.zapasy) {   // app-v0.60 (návrh placeného Tipu dne): tip zamčený na webu přijde v odemčené sadě dne
    const g = gol[z.gameId];
    if (!z.tip && g && g.tip) { z.tip = g.tip; z.vyplatiOd = g.vyplatiOd; z.tipZamceny = false; }
  }
  // včera
  const vb = $('#vcera'); vb.textContent = '';
  if (zaseknuto(d)) {   // app-v0.16: data se zasekla, řekni to místo „nehraje se“ (pořadník bod 13)
    const w = el('p', 'vypadek'); w.setAttribute('role', 'status');
    w.appendChild(el('b', '', 'Nové tipy se zpožďují. '));
    w.appendChild(el('span', '', `Poslední data ${kdyAkt(d.aktualizace)}.`));
    w.appendChild(el('span', 'dl', ' Nové tipy se tu objeví, jakmile přijdou data.'));
    vb.appendChild(w);
  }
  const vt = d.vcera && d.vcera.tipDne;   // app-v1.23 (Petr 13. 12., Lukáš 18:10): jak dopadl včerejší Tip dne, stejně jako web v8-6.3
  if (vt) {
    const a = el('a', 'vt8'); a.href = wurl(vt.url);
    a.appendChild(erbF(vt.tym, false));
    const tx = el('span', 'vt8-t'); tx.appendChild(el('small', '', 'Včerejší Tip dne')); tx.appendChild(el('b', '', vt.kratce || vt.jmeno)); a.appendChild(tx);
    const v = el('span', 'vt8-v ' + (vt.vyslo ? 'ok' : 'ko')); v.appendChild(el('b', '', vt.vyslo ? 'Vyšel' : 'Nevyšel'));
    v.appendChild(el('small', 'num', vt.zisk != null ? `${vt.zisk > 0 ? '+' : vt.zisk < 0 ? '−' : ''}${Math.abs(vt.zisk)}\u00a0Kč ze 100\u00a0Kč` : vt.skore)); a.appendChild(v);   // app-v1.27 (kritik): z čeho je zisk
    const ch = el('span', 'chev8'); ch.setAttribute('aria-hidden', 'true'); a.appendChild(ch);
    vb.appendChild(a);
  }
  const vz = (d.vcera && d.vcera.zapasy) || [];
  if (vz.length) {   // app-v0.59 (Petr 10. 12. 21:03): Včera jako vypsaný tiket – každý zápas na řádek, zelená fajfka / červený křížek
    const p = el('div', 'vcera tiket'), h = el('div', 'vc-h');
    const den = (!d.vcera.datum || d.vcera.datum === posunDen(dnesPraha(), -1)) ? 'včera' : denSlovy(d.vcera.datum);   // app-v0.32: o přestávce NHL datum
    // app-v0.59 (Petr 11. 12.): řádek hodnotí favorita, tip je zvlášť jako štítek; nahoře „Favoriti x z y“ a „Tipy x z y“
    const favZ = (z) => (z.pHome >= 0.5 ? z.home : z.away), vitZ = (z) => (z.homeWin ? z.home : z.away), kr = (z, t) => t;
    const tp = vz.filter((z) => tipKdo(z)), to = tp.filter((z) => vitZ(z) === tipKdo(z)).length, fo = vz.filter((z) => vitZ(z) === favZ(z)).length, gg = d.vcera.goly;
    const ob = el('section', 'sec vc-sec z-vysl'); const oh = el('div', 'sec-h'); oh.appendChild(el('h2', '', den.charAt(0).toUpperCase() + den.slice(1))); ob.appendChild(oh);   // app-v1.29 (kritik bod 4): nadpis nad panelem
    const s2 = el('span', 'souc-2');
    const sf = el('span', 'souc');   // app-v1.48 (kritik): zelená jen u tipu sf.appendChild(el('small', '', 'Favoriti')); sf.append(`${fo} ${zze(vz.length)} ${vz.length}`); s2.appendChild(sf);
    if (tp.length) { const stp = el('span', 'souc' + (to && to * 2 >= tp.length ? ' ok' : '')); stp.appendChild(el('small', '', 'Tipy')); stp.append(`${to} ${zze(tp.length)} ${tp.length}`); s2.appendChild(stp); }
    h.appendChild(s2); p.appendChild(h);
    if (fo === vz.length && to === tp.length) { p.dataset.vse = '1'; const vv = el('p', 'vc-vse'); const f = el('span', 'fajf', '✓'); f.setAttribute('aria-hidden', 'true'); vv.appendChild(f); vv.append(`${!gg || !gg.tipu || gg.vyslo === gg.tipu ? 'Vyšlo všechno' : 'Favoriti vyšli'} ${vz.length} z ${vz.length}`); p.appendChild(vv); }
    const ol = el('ol', 'tik');
    [...vz].sort((x, y) => (x.start < y.start ? -1 : 1)).forEach((z) => {
      const fav = favZ(z), ok = vitZ(z) === fav, t = tipKdo(z), li = el('li', ok ? 'ok' : 'ko');
      const ik = el('span', 'ik', ok ? '✓' : '✕'); ik.setAttribute('aria-hidden', 'true'); li.appendChild(ik);
      const tz = el('span', 'tz'); tz.appendChild(znakEl(fav)); const tx = el('span'); tx.appendChild(el('b', '', `${z.away} – ${z.home}`));   // app-v0.91: zkratky jako v seznamu zápasů
      const sm = el('small', '', `favorit ${kr(z, fav)}`);
      if (t) { const tok = vitZ(z) === t; sm.append(' · '); sm.appendChild(el('span', 'tipst ' + (tok ? 'ok' : 'ko'), `tip ${t === fav ? '' : t + ' '}${tok ? '✓' : '✕'}`));   // app-v0.67: tip = favorit → jméno jen jednou
      }
      tx.appendChild(sm); tz.appendChild(tx); li.appendChild(tz);
      li.appendChild(el('b', 'sk num', `${z.awayScore}:${z.homeScore}`)); li.appendChild(el('span', 'vh', ok ? 'favorit vyhrál' : 'favorit prohrál'));
      ol.appendChild(li);
    });
    p.appendChild(ol);
    p.appendChild(el('p', 'vc-leg', 'Fajfka = favorit vyhrál, křížek = favorit prohrál. Náš tip je napsaný zvlášť.'));   // app-v1.27 (kritik bod 27)
    const pata = el('div', 'tik-pata'); pata.appendChild(el('span', '', gg && gg.tipu ? `Kdo dá gól: ${gg.vyslo} ${zze(gg.tipu)} ${gg.tipu}` : ''));
    const a = el('a', 'lnk', 'Ukázat včerejšek'); a.href = '#';
    a.addEventListener('click', (e) => { e.preventDefault(); st.den = 'vcera'; kresli(); $('#prepinac').scrollIntoView({ block: 'start', behavior: 'smooth' }); });
    pata.appendChild(a); p.appendChild(pata); ob.appendChild(p); vb.appendChild(ob);
  }
  // tip dne
  const hb = $('#hero'); hb.textContent = '';
  const ted = new Date().toISOString();
  const budouci = d.zapasy.filter((z) => !hotovo(z));
  const h = d.zapasy.find((z) => z.gameId === d.tipDne && (z.homeScore == null || z.gameDate === dnesPraha()));   // den-noci-v1.0: dohraný Tip dne běžící noci zůstává (s výsledkem), další noc až ráno   // app-v1.39: klíč homeScore je v datech i s null – appka pak Tip dne nenašla a ukazovala favorita   // app-v1.37: Tip dne drží i během zápasu (web-gen-v8.9)
  const druh = d.tipDneDruh || 'model';
  TIP_KURZ = {};   // tip-dne-v2.0 (Lukáš 31. 12. 15:07): Tip dne je jen tip modelu – náhradní „kurz“ / „sance“ už nejsou
  if (druh !== 'model') { hb.appendChild(heroBezTipu(d)); const fs = favDne(d); if (fs) hb.appendChild(fs); }   // tip-dne-v2.0: den bez tipu
  else if (h) hb.appendChild(h.tipZamceny && !tipKdo(h) ? heroZamceny(h, budouci) : hero(h, true, gol[h.gameId], d.tipDneDruh ? d : undefined));
  else {
    let zbyva = budouci.filter((z) => z.start > ted);
    if (zbyva.length) { const prvni = zbyva.map((z) => z.gameDate).sort()[0]; zbyva = zbyva.filter((z) => z.gameDate === prvni); }   // app-v0.20: nejbližší večer
    if (zbyva.length) hb.appendChild(hero(zbyva.reduce((a, b) => (b.favP > a.favP ? b : a)), false, null));
  }
  // dny: přepínač Včera / Dnes / Zítra (kritika E2, A5)
  const dnes = dnesPraha(), zitra = posunDen(dnes, 1);
  const vz2 = (d.vcera && d.vcera.zapasy) || [];
  const naDen = (k) => (k === 'vcera' ? vz2 : d.zapasy.filter((z) => z.gameDate === k));
  const volby = [];
  if (vz2.length) volby.push(['vcera', (!d.vcera.datum || d.vcera.datum === posunDen(dnes, -1)) ? 'Včera' : denSlovy(d.vcera.datum)]);   // app-v0.33: o přestávce datum
  volby.push([dnes, 'Dnes'], [zitra, prahaDatum(new Date(Date.now()).toISOString()) > dnes ? 'Večer' : 'Zítra']);   // kdy-v1.0: po půlnoci není další noc „zítra“
  if (st.cil) {   // odkaz na konkrétní zápas → přepnout na jeho den
    const c = d.zapasy.find((z) => z.slug === st.cil);
    if (c) st.den = c.gameDate; else if (vz2.some((z) => z.slug === st.cil)) st.den = 'vcera';
  }
  if (!st.den || !volby.some(([k]) => k === st.den)) {
    const zbyvaDnes = naDen(dnes).some((z) => !hotovo(z));
    st.den = zbyvaDnes || !naDen(zitra).length ? dnes : zitra;
  }
  const pr = $('#prepinac'); pr.textContent = '';
  for (const [k, t] of volby) {
    const b = el('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.den = k;
    b.setAttribute('aria-selected', String(k === st.den));
    const n = naDen(k).length;
    b.append(t); b.appendChild(el('small', '', n ? `${n} ${n === 1 ? 'zápas' : n < 5 ? 'zápasy' : 'zápasů'}` : 'bez zápasů'));
    b.addEventListener('click', () => { st.den = k; st.zvyrazni = null; kresli(); setTimeout(() => { const p = $('#prepinac'), h = $('.hdr'); if (!p) return; let z = $('#prepZnacka'); if (!z) { z = el('div'); z.id = 'prepZnacka'; p.before(z); } const y = scrollY + z.getBoundingClientRect().top + (parseFloat(getComputedStyle(p).marginTop) || 0) - (h ? h.getBoundingClientRect().height : 0); if (scrollY > 0 || z.getBoundingClientRect().top > innerHeight - 260) scrollTo({ top: Math.max(0, Math.round(y)), behavior: 'smooth' }); }, 80); });   // app-v2.40 (kritik aplikace): po přepnutí dne je změna vidět hned
    pr.appendChild(b);
  }
  const db = $('#dny'); db.textContent = '';
  const mt = mujTym(), jeMuj = (z) => (mt && (z.home === mt || z.away === mt) ? 0 : 1);
  const zz = naDen(st.den).slice().sort((a, b) => jeMuj(a) - jeMuj(b) || a.start.localeCompare(b.start));   // app-v0.37: zápas mého týmu nahoru
  if (zz.length) {
    const sec = el('section', 'sec');
    const hh = el('div', 'sec-h'); hh.appendChild(el('h2', '', st.den === 'vcera' ? 'Včera, jak to dopadlo' : denSlovy(st.den)));
    const pz = el('span', 'meta', 'čas v ČR');
    hh.appendChild(pz); sec.appendChild(hh);
    const list = el('div', 'list');
    for (const z of zz) list.appendChild(karta(z, gol[z.gameId]));
    sec.appendChild(list); db.appendChild(sec);
  } else if (st.data.vytvoreno) {   // prázdný večer (kritika E4)
    const p = el('div', 'prazdno');
    if (zaseknuto(st.data)) p.appendChild(el('p', '', 'Tipy na tenhle den zatím nemáme, data se zpožďují.'));
    else if (st.den === dnes) {
      p.appendChild(el('p', '', 'Dnes se v NHL nehraje.'));
      if (naDen(zitra).length) { const b = el('button', 'btn-line', 'Zápasy zítra'); b.type = 'button'; b.addEventListener('click', () => { st.den = zitra; kresli(); }); p.appendChild(b); }
    } else p.appendChild(el('p', '', 'Na zítřek zatím tipy nemáme. Přidáváme je den až dva předem.'));
    db.appendChild(p);
  }
  const dny = [...new Set(d.zapasy.map((z) => z.gameDate))];
  $('#nadpis').textContent = 'Tipy na NHL';   // app-v1.13: stejně jako web
  const nd = d.zapasy.filter((z) => z.gameDate === dnes).length;   // app-v0.21: stejný podnadpis jako web
  const nz = d.zapasy.filter((z) => z.gameDate === zitra).length, nh = d.zapasy.filter((z) => z.gameDate === dnes && hraje(z)).length;   // app-v1.29 (kritik bod 29): stejný podnadpis jako web
  $('#podnadpis').dataset.zgids = d.zapasy.filter((z) => z.gameDate === dnes).map((z) => z.gameId).join(',');   // zive-v2.0: počet „se hraje“ živě
  const poPul = prahaDatum(new Date(Date.now()).toISOString()) > dnesPraha();   // kdy-v1.0: po půlnoci je další noc „večer“, ne „zítra“
  const hDnes = !poPul && d.zapasy.some((z) => z.gameDate === dnes && z.start && prahaDatum(z.start) === dnes) ? 'Dnes večer' : 'Dnes v noci';   // den-vecer-v1.0 (app-v5.14): zápasy od večera = „Dnes večer“, po půlnoci zbytek noci „Dnes v noci“ (jako web)
  $('#podnadpis').textContent = nd ? `${hDnes} ${nd} ${nd === 1 ? 'zápas' : nd < 5 ? 'zápasy' : 'zápasů'}${nh ? ` (${nh} se ${nh === 1 ? 'hraje' : 'hrají'})` : ''}${nz ? `, ${poPul ? 'večer' : 'zítra'} ${nz}` : ''}` : (nz ? `Dnes NHL nehraje, ${poPul ? 'večer' : 'zítra'} ${nz} ${nz === 1 ? 'zápas' : nz < 5 ? 'zápasy' : 'zápasů'}` : 'Tip dáváme jen tam, kde se sázka vyplatí.');   // app-v0.95: na 1 řádek
  // důvěra
  const b = d.bilance;
  if (b && b.tipu >= 30) {   // app-v0.20: čísla až od 30 tipů, malý vzorek mate
    $('#duvera').hidden = false; $('#poctive').hidden = true;
    $('#bVyslo').textContent = `${b.vyslo} ${zze(b.tipu)} ${b.tipu}`;
    $('#bKc').textContent = kc(b.kc_na_100);
    $('#bZive').hidden = !(b.kc_na_100 > 0);   // app-v5.6 duvera-v2.0: živá bilance jen v plusu (rozhodnutí Lukáše), jinak jen zpětný výpočet
    nactiTest().then((T) => { const v = T.vitez || {}; if (!(v.zisk > 0)) { $('#bTest').hidden = true; return; }
      $('#bTestKc').textContent = kc(v.zisk); $('#bTest').firstChild.textContent = `Zpětný výpočet od roku ${String(v.od || '2019').slice(0, 4)}: `; });
  }
  if (st.cil) ukazCil();
}

// tip-dne-v2.0 (Lukáš 31. 12. 2026 15:07): den bez tipu modelu – „Dnes tip nemáme · spíš nesázet“, pod tím šedí favorité dne (nejsou to tipy)
function heroBezTipu(d) {
  const s = el('section', 'hero bt8');
  const kh = el('p', 'kdy kdy8'); kh.appendChild(el('span', '', 'Doporučení na dnešek')); s.appendChild(kh);
  s.appendChild(el('h2', 'hl', 'Dnes tip nemáme'));
  s.appendChild(el('p', 'why bt8-d', 'Spíš nesázet – kurzy dnes odpovídají našim šancím.'));
  s.appendChild(el('p', 'why bt8-t', 'Tip dáváme, jen když sázkovka platí víc, než by měla. Nový tip ti hned pošleme do Telegramu.'));   // tip-dne-v2.1: v aplikaci se nekupuje – bez tlačítka
  return s;
}
function favDne(d) {
  const fv = (d.favorite || []).filter((f) => d.zapasy.some((z) => z.gameId === f.gameId)).slice(0, 2);   // tip-dne-v2.1: 2 favorité, ať se vše vejde nad lištu
  if (!fv.length) return null;
  const s = el('section', 'fd8'); s.setAttribute('aria-label', 'Favorité dne');
  s.appendChild(el('h2', 'fd8-h', 'Když chceš vsadit i tak: favorité dne'));
  for (const f of fv) {
    const z = d.zapasy.find((x) => x.gameId === f.gameId);
    const a = el('a', 'fd8-r'); a.href = '#'; a.addEventListener('click', (e) => { e.preventDefault(); st.den = z.gameDate; st.cil = z.slug; kresli(); });
    const t = el('span', 'fd8-t'); t.appendChild(el('b', '', f.kratce)); t.appendChild(el('small', '', `${z.awayShort} – ${z.homeShort} · ${z.cas}`)); a.appendChild(t);
    const c = el('span', 'fd8-c'); const b = el('b', 'num', String(Math.round(f.p * 100))); b.appendChild(el('small', '', '%')); c.appendChild(b);
    c.appendChild(el('small', '', f.kurz ? `${f.saz || 'kurz'} ${kurz(f.kurz)}` : 'kurz zatím není')); a.appendChild(c);   // app-v3.7: český kurz + sázkovka
    s.appendChild(a);
  }
  s.appendChild(el('p', 'fd8-p', 'Nejsou to naše tipy, jen kdo má dnes největší šanci vyhrát.'));
  return s;
}

function heroZamceny(z, budouci) {   // app-v0.60 (návrh): Tip dne zamčený, tým a kurz jen po odemčení, zdarma po začátku zápasu
  const s = el('section', 'hero s-tipem zamceny-tip');
  const kdy = (z.start && kdyTed(z.start)) || z.kdy || ((z.gameDate === dnesPraha() ? 'dnes ' : z.gameDate === posunDen(dnesPraha(), 1) ? 'zítra ' : '') + z.cas);   // kdy-v1.0   // app-v0.70: stejný čas jako web („v noci na neděli 3:00“)
  s.appendChild(el('p', 'kdy', `Tip dne, ${kdy}`));
  s.appendChild(el('h2', 'hl', 'Tip dne je připravený'));
  const uk = el('div', 'zt-ukazka'); uk.setAttribute('aria-hidden', 'true');
  uk.appendChild(el('span', 'blur', '●●●●●●●●')); const bar = el('span', 'zt-bar'); bar.appendChild(el('i')); bar.appendChild(el('i')); uk.appendChild(bar); uk.appendChild(el('span', 'blur num', '●● %'));
  s.appendChild(uk);
  const n = budouci.filter((x) => x.gameDate === z.gameDate).length;
  s.appendChild(el('p', 'why', `Z ${n} ${n === 1 ? 'zápasu' : 'zápasů'} jsme vybrali ten, kde sázkovka nejvíc podceňuje šanci týmu. Tým a kurz uvidíš po odemčení, zdarma po začátku zápasu.`));
  const b = balikNaDen(z.gameDate);
  const btn = el('button', 'btn-gold zt-cta'); btn.type = 'button';
  btn.appendChild(el('span', 'go', st.ja ? (st.ja.premium ? 'Zobrazit Tip dne' : `Odemknout za ${b ? b.price_credits : 1} kr.`) : 'Odemknout Tip dne'));
  btn.addEventListener('click', () => odemkniDen(z, btn));
  s.appendChild(btn);
  return s;
}

function tabule(z, t, jeTip) {
  const d = el('div', 'tab8'); const pa = 1 - z.pHome, ph = z.pHome;
  const sl = (tm) => { const x = el('span', 'tab8-t'); x.appendChild(erbF(tm, true)); return x; };
  const c = el('span', 'tab8-c');
  const b = (p, tm) => { const e = el('b', 'num' + (jeTip && tm === t ? ' tp' : !jeTip && p >= 0.5 ? ' hi' : '')); e.append(String(Math.round(p * 100))); e.appendChild(el('small', '', '%')); return e; };   // app-v1.09: u tipu soupeř šedě jako web
  c.appendChild(b(pa, z.away)); c.appendChild(el('i')); c.appendChild(b(ph, z.home));
  d.appendChild(sl(z.away)); d.appendChild(c); d.appendChild(sl(z.home)); return d;
}
function hero(z, jeTip, goly, dd) {   // app-v0.12: stejný Tip dne jako web (web-gen-v1.5); dd = data, když Tip dne nevybral model (app-v1.22)
  const druh = dd ? dd.tipDneDruh : (jeTip ? 'model' : null);
  const t = dd ? dd.tipDneTym : jeTip ? tipKdo(z) : z.fav;
  const p = t === z.home ? z.pHome : 1 - z.pHome;
  const s = el('section', 'hero' + (jeTip ? ' s-tipem' : ''));
  const kdy = (z.start && kdyTed(z.start)) || z.kdy || ((z.gameDate === dnesPraha() ? 'dnes ' : z.gameDate === posunDen(dnesPraha(), 1) ? 'zítra ' : '') + z.cas);   // kdy-v1.0   // app-v0.70: stejný čas jako web („v noci na neděli 3:00“)
  const outs = jeTip && p < 0.5;   // app-v0.85 (kritik 3): hlavička jako web – „Tip dne · čas“ a vpravo Proč ›
  const kh = el('p', 'kdy kdy8'); const khs = el('span', '', jeTip ? `Tip dne · ${kdy}` : `Favorit · ${kdy}`); kh.appendChild(khs);
  if (jeTip && z.start) {   // app-v1.33 (Petr + Lukáš 13. 12. 21:51): kdy vsadit – po potvrzení brankářů, nejpozději hodinu před zápasem
    const b = el('b', 'vsad'); b.dataset.zgid = z.gameId; b.dataset.tym = t || ''; b.dataset.home = z.home; b.dataset.away = z.away; const pot = z.brankari && Object.keys(z.brankari).length && Object.values(z.brankari).every((v) => v && v.stav === 'confirmed');
    const kresli = () => { if (b.dataset.zv) return; const st = Date.parse(z.start), ted = Date.now(), od = st - 3600000; if (z.homeScore != null) { const ok = t === z.home ? z.homeScore > z.awayScore : t === z.away ? z.awayScore > z.homeScore : null; b.className = 'vsad' + (ok ? ' hned' : ''); b.textContent = ` · konec ${z.awayScore}:${z.homeScore}` + (ok === null ? '' : ok ? ' · vyšel' : ' · nevyšel'); b.dataset.zv = '1'; return; }   // konec-tipu-v1.0 (app-v5.14): po známém výsledku jako web konec_vsad() a zive.js
      if (ted >= st) { b.className = 'vsad'; b.textContent = ' · hraje se'; return; }
      const hned = pot; b.className = 'vsad' + (hned ? ' hned' : ''); void od;   // app-v1.42 (Lukáš 14. 12. 21:14): „vsaď teď“ jen po potvrzení obou brankářů
      if (hned) { b.textContent = ' · vsaď teď'; return; }
      b.textContent = ' · vsaď'; const h0 = kh.getBoundingClientRect().height; b.textContent = ' · vsaď těsně před zápasem';
      const moc = () => kh.getBoundingClientRect().height > h0 + 2 || khs.scrollWidth > khs.clientWidth + 1;
      if (moc()) b.textContent = ' · vsaď před zápasem';
      if (moc()) [...khs.childNodes].forEach((n) => { if (n.nodeType === 3) n.textContent = n.textContent.replace(/v[\s\u00a0]noci[\s\u00a0](na[\s\u00a0])?/, (m, na) => (na ? 'na ' : '')); });   // kdy-v1.0: nikdy dvojznačné „v noci 0:00“
      if (moc()) [...khs.childNodes].forEach((n) => { if (n.nodeType === 3) n.textContent = n.textContent.replace(/ · .*$/, ''); }); };   // čas je i v řádku zápasu
    khs.appendChild(b); kresli(); setInterval(kresli, 60000); requestAnimationFrame(kresli); addEventListener('resize', kresli);
  }
  const pr = el('a', 'proc8', 'Proč'); pr.href = outs ? KOREN + 'jak-to-funguje.html#outsider' : wurl(z.url); kh.appendChild(pr); s.appendChild(kh);
  s.appendChild(el('h2', 'hl', jeTip ? `Vsaď na ${AKUZ[kratce(z, t)] || kratce(z, t)}` : kratce(z, t)));
  if (!jeTip) s.appendChild(el('p', 'why', 'Sázkovky to odhadly dobře, výhoda tu zatím není. Jakmile se objeví, dáme tip.'));
  else s.appendChild(el('p', 'why druh8', (z.marketPHome != null ? `Sázkovky ${AKUZ[kratce(z, t)] ? 'jí' : 'mu'} dávají ${Math.round((t === z.home ? z.marketPHome : 1 - z.marketPHome) * 100)}\u00a0%, my ${Math.round(p * 100)}\u00a0%` : 'Silný tip · sázkovky ho podceňují')));   // app-v1.39 (kritik): jako web   // app-v1.22: poctivě, odkud tip je (stejně jako web v8-6.2)
  s.appendChild(tabule(z, t, jeTip));   // app-v0.80: tabule jako na webu v8; app-v5.6 (noc-NC): mrtvé větve druh „sance“/„kurz“ pryč – od tip-dne-v2.0 je Tip dne jen z modelu
  if (dd) {   // app-v1.22: kurz pro tým Tipu dne + skutečný kurz sázkovky
    // app-v3.7 (kurzy-cz-v2.0, Lukáš a Petr 31. 12.): velké číslo = nejlepší kurz českých sázkovek + název, jinak „vyplatí se od“
    const cz = dd.tipDneKurzCZ || null, kt = dd.tipDneKurz, od = dd.tipDneOd, nev = kt && cz && kt + 1e-9 < od;
    const k = el('p', 'kurz8'); const ks = el('span', '', kt && cz ? (nev ? 'U českých se teď nevyplatí' : `Nejlepší český kurz · ${cz.saz}`) : 'Vyplatí se od kurzu');
    ks.appendChild(el('small', '', kt && cz ? (nev ? `nejlepší ${cz.saz}, potřeba aspoň ${kurz(od)}` : `na vítěze do rozhodnutí, od ${kurz(od)}`) : 'na vítěze do rozhodnutí'));
    k.appendChild(ks); k.appendChild(el('b', 'num' + (nev ? ' cz-ne' : ''), kurz(kt && cz ? kt : od))); s.appendChild(k);
  } else if (jeTip) {   // app-v0.85: řádek kurzu jako web
    const trh = t === z.home ? z.marketPHome : 1 - z.marketPHome;
    const k = el('p', 'kurz8'); const ks = el('span', '', 'Vyplatí se od kurzu');
    if (trh != null && !Number.isNaN(trh)) { const my = t === z.home ? z.pHome : 1 - z.pHome; ks.appendChild(el('small', '', `${my < 0.5 ? 'outsider · sázkovky jen' : `sázkovky ${AKUZ[kratce(z, t)] ? 'jí' : 'mu'} dávají jen`} ${Math.round(trh * 100)}\u00a0%`)); }   // app-v1.04: stejně jako web
    k.appendChild(ks); k.appendChild(el('b', 'num', kurz(z.vyplatiOd))); s.appendChild(k);
  }
  const ch = cesi(z); if (ch.childNodes.length) { const f = el('p', 'x'); f.appendChild(ch); s.appendChild(f); }
  const g = goly ? null : golyRadek(z, goly, true); if (g) { s.appendChild(g); }   // app-v1.26 (kritik): záruka jen jednou, u nabídky; app-v5.6 (noc-NC): odemčené střelce a góly předplatitel vidí v kartě zápasu pod Tipem dne – v hlavní kartě by ji vytlačily pod spodní lištu (360×664)
  const hb = hlidejTlacitko(z); if (hb) s.appendChild(hb);
  if (jeTip) { const ak = el('div', 'akce8'); ak.id = 'heroAkce'; s.appendChild(ak); requestAnimationFrame(() => { heroAkce(); requestAnimationFrame(heroVejdi); }); setTimeout(heroVejdi, 400); setTimeout(heroVejdi, 1500); }   // app-v5.11
  return s;
}
// app-v5.11 (noc-NC, kritik celku): Tip dne jako web – nepřihlášený „Vyzkoušet 3 dny zdarma“ + kolik tipů odemkne, zkoušející „Do … máš odemčené všechno“ + Předplatit, po zkoušce Pokračovat, předplatitel nic
function heroAkce() {
  const ak = $('#heroAkce'); if (!ak) return; ak.textContent = ''; ak.hidden = false;
  const d = st.data || {}, n = (d.tipuDnes || 0) - 1, sk = (x, a, b, c) => `${x}\u00a0${x === 1 ? a : x < 5 ? b : c}`;
  let bt = null, tx = '';
  if (!st.ja && ak.parentNode.querySelector(':scope > button.lock, :scope > .v10-cta')) { ak.hidden = true; return; }   // výzvu už dělá zámek gólů (v10app.js hero → „Vyzkoušet 3 dny zdarma“)
  if (!st.ja) { bt = 'Vyzkoušet 3 dny zdarma'; tx = n > 0 ? `Tenhle tip máš zdarma. Dnes máme ještě ${sk(n, 'další tip', 'další tipy', 'dalších tipů')} – odemkneš je na 3 dny zdarma.` : 'Tenhle tip máš zdarma.'; }
  else if (st.zkouska) {
    const dd = kdyUtc(st.ja.premium_until), zb = dd - new Date(), c = dd.getHours() + ':' + ('0' + dd.getMinutes()).slice(-2);
    bt = 'Pokračovat za 249\u00a0Kč měsíčně';
    tx = zb > 0 && zb < 864e5 ? `Zkouška končí ${dd.getDate() === new Date().getDate() ? 'dnes' : 'zítra'} v\u00a0${c}.` : `Do ${dd.toLocaleDateString('cs-CZ')} máš odemčené všechno.`;
  } else if (st.poZkousce) { bt = 'Pokračovat za 249\u00a0Kč měsíčně'; tx = 'Zkušební dny skončily. Tenhle tip máš zdarma.'; }
  if (!bt) { ak.hidden = true; return; }
  const b = el('button', 'btn-gold', bt); b.type = 'button';
  b.addEventListener('click', () => { if (!st.ja) { prepni('ucet'); nastavRezim('register'); } else kupit(b, 'premium_month'); });
  ak.appendChild(b); ak.appendChild(el('p', 'pozn', tx));
}
// app-v5.11: malý telefon (360×640) – když by přepínač dnů začínal nad lištou a končil pod ní, schová se věta pod tlačítkem v kartě Tip dne (tlačítko zůstává)
function heroVejdi() {
  const pr = $('#prepinac'), l = document.querySelector('nav.tabbar'); if (!pr || !l || $('#v-zapasy').hidden || scrollY > 0) return;
  const vety = [...document.querySelectorAll('#hero .v10-cta-p, #heroAkce .pozn')];
  vety.forEach((v) => { v.hidden = false; });
  const dno = l.getClientRects().length ? l.getBoundingClientRect().top : innerHeight, b = pr.getBoundingClientRect();
  if (b.top < dno && b.bottom > dno + 0.5) vety.forEach((v) => { v.hidden = true; });
}
addEventListener('resize', () => requestAnimationFrame(heroVejdi));

function cesi(z) {
  const f = document.createDocumentFragment();
  for (const c of (z.cesi || [])) {
    const s = el('span', 'chip'); const i = el('i', 'cz'); i.setAttribute('aria-hidden', 'true'); s.appendChild(i);
    s.append((c.brankar ? 'Chytá ' : '') + c.jmeno); f.appendChild(s);
  }
  return f;
}

// barvy klubů (vzhled VOL2, app-v0.11)
const TYMY_NAZVY = {"ANA": "Anaheim Ducks", "BOS": "Boston Bruins", "BUF": "Buffalo Sabres", "CGY": "Calgary Flames", "CAR": "Carolina Hurricanes", "CHI": "Chicago Blackhawks", "COL": "Colorado Avalanche", "CBJ": "Columbus Blue Jackets", "DAL": "Dallas Stars", "DET": "Detroit Red Wings", "EDM": "Edmonton Oilers", "FLA": "Florida Panthers", "LAK": "Los Angeles Kings", "MIN": "Minnesota Wild", "MTL": "Montréal Canadiens", "NSH": "Nashville Predators", "NJD": "New Jersey Devils", "NYI": "New York Islanders", "NYR": "New York Rangers", "OTT": "Ottawa Senators", "PHI": "Philadelphia Flyers", "PIT": "Pittsburgh Penguins", "SJS": "San Jose Sharks", "SEA": "Seattle Kraken", "STL": "St. Louis Blues", "TBL": "Tampa Bay Lightning", "TOR": "Toronto Maple Leafs", "UTA": "Utah Mammoth", "VAN": "Vancouver Canucks", "VGK": "Vegas Golden Knights", "WSH": "Washington Capitals", "WPG": "Winnipeg Jets"};   // app-v0.37: pro výběr oblíbeného týmu (z generuj.py TYMY)
// Oblíbený tým (app-v0.37, kritika v2: „appka nemá nic appkového“): uložený v telefonu, jeho zápasy nahoře a označené.
function mujTym() { try { return localStorage.getItem('banger-muj-tym') || ''; } catch (e) { return ''; } }
function nastavMujTym(t) { try { t ? localStorage.setItem('banger-muj-tym', t) : localStorage.removeItem('banger-muj-tym'); } catch (e) {} }
const BARVY2 = {"ANA":"#b9975b","BOS":"#111111","BUF":"#ffb81c","CAR":"#111111","CBJ":"#ce1126","CGY":"#f1be48","CHI":"#111111","COL":"#236192","DAL":"#8f8f8c","DET":"#ffffff","EDM":"#041e42","FLA":"#041e42","LAK":"#111111","MIN":"#a6192e","MTL":"#192168","NJD":"#111111","NSH":"#041e42","NYI":"#f47d30","NYR":"#ce1126","OTT":"#111111","PHI":"#111111","PIT":"#111111","SEA":"#001628","SJS":"#ea7200","STL":"#fcb514","TBL":"#ffffff","TOR":"#ffffff","UTA":"#010101","VAN":"#00205b","VGK":"#333f42","WPG":"#041e42","WSH":"#041e42"};   // app-v0.49: druhá barva klubu pro erb
const BARVY = {"ANA":"#f47a38","BOS":"#ffb81c","BUF":"#003087","CAR":"#ce1126","CBJ":"#002654","CGY":"#c8102e","CHI":"#cf0a2c","COL":"#6f263d","DAL":"#006847","DET":"#ce1126","EDM":"#ff4c00","FLA":"#c8102e","LAK":"#a2aaad","MIN":"#154734","MTL":"#af1e2d","NJD":"#ce1126","NSH":"#ffb81c","NYI":"#00539b","NYR":"#0038a8","OTT":"#c52032","PHI":"#f74902","PIT":"#fcb514","SEA":"#99d9d9","SJS":"#006d75","STL":"#002f87","TBL":"#002868","TOR":"#00205b","UTA":"#71afe5","VAN":"#00843d","VGK":"#b4975a","WPG":"#004c97","WSH":"#c8102e"};

// pruh šancí jako na webu: hosté vlevo, domácí vpravo, favorit světlý (app-v0.12)
function duel(z, velky) {
  const ph = Math.round(z.pHome * 100), hf = z.pHome >= 0.5;
  const t = tipKdo(z);
  const d = el('span', 'duel' + (velky ? ' velky' : '') + (hf ? ' hf' : ' af') + (t === z.away ? ' ta' : t === z.home ? ' th' : '')); d.style.setProperty('--w', `${100 - ph}%`);
  const sw = (t) => erbF(t, false);   // app-v0.80: erb F
  const an = el('span', 'an'); an.appendChild(sw(z.away)); an.append(z.awayShort); d.appendChild(an);
  // app-v0.64 (Petr 11. 12.): otazník, když brankář ještě není potvrzený a druhý brankář by šanci změnil
  const q = (b, tm) => { if (!(z.gkNepotvrzen || []).includes(tm)) return b; const a = (z.gkAlt || {})[tm]; const i = el('i', 'gq', '?'); i.title = 'Brankář nepotvrzený' + (a ? ` – když chytá ${a[0]}: ${Math.round(a[1] * 100)}\u00a0%` : ''); i.setAttribute('aria-label', 'brankář nepotvrzený'); b.appendChild(i); return b; };
  d.appendChild(q(el('b', 'ap num', `${100 - ph}\u00a0%`), z.away));
  const bar = el('span', 'bar'); bar.setAttribute('aria-hidden', 'true'); bar.appendChild(el('i', 'a')); bar.appendChild(el('i', 'h')); d.appendChild(bar);
  d.appendChild(q(el('b', 'hp num', `${ph}\u00a0%`), z.home));
  const hn = el('span', 'hn', z.homeShort); hn.appendChild(sw(z.home)); d.appendChild(hn);
  return d;
}

function karta(z, goly) {
  const t = tipKdo(z), hot = hotovo(z);
  const mt = mujTym(), muj = mt && (z.home === mt || z.away === mt);
  const k = el('article', 'm' + (t && !hot ? ' s-tipem' : '') + (z.slug === st.zvyrazni ? ' cil' : '') + (muj ? ' muj' : '')); k.dataset.slug = z.slug; k.dataset.zgid = z.gameId; if (z.start) k.dataset.start = z.start;   // zive-v2.0: karta bez řádku (span.t) živě
  k.style.setProperty('--away', BARVY[z.away] || '#21455c'); k.style.setProperty('--home', BARVY[z.home] || '#21455c');   // barvy klubů VOL2 (app-v0.13)
  k.appendChild(el('span', 't num', hot ? `Konec ${z.awayScore}:${z.homeScore}` : hraje(z) ? "Hraje se" : String(z.cas || "").replace(/^(v noci|ráno) /, "")));   // app-v0.71: „v noci“ je v nadpisu sekce
  if (!t && !hot && z.tipZamceny) k.appendChild(el('span', 'tip zamk', 'Tip připravený · odemknout'));   // app-v0.60 (návrh)
  if (t && !hot) k.appendChild(el('span', 'tip', `Tip ${t}${((t === z.home ? z.pHome : 1 - z.pHome) < 0.5) ? ' (outsider)' : ''}${hraje(z) ? '' : ` · od ${kurz(z.vyplatiOd)}`}`));   // app-v0.71: stejně krátce jako na webu
  if (muj && !t) k.appendChild(el('span', 'muj-stitek', 'Tvůj tým'));
  if (t && hot) { const ok = (z.homeWin ? z.home : z.away) === t; k.appendChild(el('span', ok ? 'ok' : 'ko', ok ? 'Tip vyšel' : 'Tip nevyšel')); }
  const a = el('a', 'duel-a'); a.href = wurl(z.url); a.setAttribute('aria-label', `${z.awayName} – ${z.homeName}, detail zápasu`); a.appendChild(duel(z, false)); k.appendChild(a);
  const x = el('span', 'x'); x.appendChild(cesi(z)); if (x.childNodes.length) k.appendChild(x);
  const g = golyRadek(z, goly, z.slug === st.zvyrazni || z.slug === st.golyCil); if (g) k.appendChild(g);
  let hb0 = null; if (z.slug === st.zvyrazni || z.slug === st.hlidatCil) { hb0 = hlidejTlacitko(z); if (hb0) k.appendChild(hb0); }   // app-v0.23   // app-v0.21: u zápasu, ze kterého člověk přišel odemknout góly, zámek vždy
  if (!g && !hb0) {   // app-v0.73 (kritika R10, DESIGN 6.2): na mobilu jeden řádek 52 px jako na webu – čas | erb ZKR – ZKR erb | stav
    // app-v0.81: řádek jako na webu v8 – hosté (erb, zkratka, šance) | čas nebo skóre (+ tip) | (šance, zkratka, erb) domácí
    const pa = 1 - z.pHome, ph = z.pHome;
    const cl = (tm, p, q) => (t === tm ? 'tp' : p >= q ? 'hi' : '');
    const r = el('a', 'rz8'); r.href = wurl(z.url); r.dataset.gid = z.gameId; if (z.start) r.dataset.start = z.start;   // app-v1.33: živé skóre (zive.js)
    const A = el('span', 'a'); A.appendChild(erbF(z.away, false, true)); { const zs = el('span', '', z.away); if (ERB_ZK_ON) zs.style.color = ERB_ZK[z.away] || ''; A.appendChild(zs); }
    const H = el('span', 'h');
    if (!hot) { const ba = el('b', 'num ' + cl(z.away, pa, ph), String(Math.round(pa * 100))); ba.appendChild(el('small', '', '%')); A.appendChild(ba);
      const bh = el('b', 'num ' + cl(z.home, ph, pa), String(Math.round(ph * 100))); bh.appendChild(el('small', '', '%')); H.appendChild(bh); }
    { const zs = el('span', '', z.home); if (ERB_ZK_ON) zs.style.color = ERB_ZK[z.home] || ''; H.appendChild(zs); } H.appendChild(erbF(z.home, false, true));
    const S = el('span', 'st');
    if (hot) { S.appendChild(el('b', 'num skr', `${z.awayScore}:${z.homeScore}`)); const vit = z.homeWin ? z.home : z.away;
      S.appendChild(el('small', t ? (vit === t ? 'ok' : 'ko') : 'm', t ? (vit === t ? 'tip vyšel' : 'tip nevyšel') : 'Konec')); }
    else { S.append(hraje(z) ? 'Hraje se' : String(z.cas || '').replace(/^(v noci|ráno) /, '')); if (t) S.appendChild(el('small', 'tipm', `tip ${t}`)); }
    r.appendChild(A); r.appendChild(S); r.appendChild(H); k.appendChild(r); k.classList.add('m8');
  }
  return k;
}

// goly-dop-v2.0 (Lukáš 1. 1. 2027 0:24): stejné věty jako web/generator/goly_doporuceni.py (KR_*, H_*) a server goly_doporuceni() – podle živé bilance gólů
const KR_MINUS = 'Góly nám teď nevycházejí – nesázet, sázej Tip dne.', KR_PLUS = 'Góly jsou v plusu, hlavní tip je ale Tip dne.', KR_NIC = 'Na góly teď nesázej, sázej Tip dne.';
const H_MINUS = 'Góly nám teď nevycházejí.', H_PLUS = 'Góly jsou v plusu.', H_NIC = 'Na góly teď nesázej.';
const MES2G = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
// gb = dnes.json golyBilance {tipu, vyslo, kc, od}; tg = test.json goly → {stav, kratka, h, txt}
function golyStav(gb, tg) {
  const s = !gb || !gb.tipu ? 'nic' : (gb.kc || 0) < 0 ? 'minus' : 'plus';
  const odZ = gb && gb.od ? `${+gb.od.slice(8)}.\u00a0${+gb.od.slice(5, 7)}.\u00a0${gb.od.slice(0, 4)}` : null, zp = tg && tg.zisk > 0;
  const txt = s === 'minus' ? (zp ? 'Zpětně jsou v plusu, naše skutečné tipy zatím ne. ' : '') + 'U gólů je víc náhody – dokud se to neotočí, sázej Tip dne.'
    : s === 'plus' ? (zp ? `Zpětně i v našich tipech od ${odZ} ` : `Naše tipy od ${odZ} jsou v plusu. `) + 'U gólů je ale víc náhody, proto je hlavní tip pořád Tip dne.' : 'Hlavní tip je Tip dne.';
  return { stav: s, kratka: { minus: KR_MINUS, plus: KR_PLUS }[s] || KR_NIC, h: { minus: H_MINUS, plus: H_PLUS }[s] || H_NIC, txt };
}
const golyGb = () => (st.data && st.data.golyBilance) || null;
// Řádek gólů: odemčeno → jednoduchá věta; zamčeno → rozmazaný řádek se zlatou výzvou (jediný nákupní prvek na kartě).
function golyRadek(z, goly, zamekOk) {
  if (!z.hasGoals || (!goly && (hotovo(z) || hraje(z)))) return null;   // zamčené tipy se po začátku zápasu už nenabízejí
  if (!goly && !zamekOk) return null;   // app-v0.12: zamčená nabídka jen jednou na stránce (kritika v2), ne u každého zápasu
  if (goly) {
    const d = el('div', 'goly');
    const st3 = goly.strelci || {};   // app-v0.59: Kdo dá gól (schválené balíčky 11. 12.)
    const vsichni = Object.entries(st3).flatMap(([t, hs]) => hs.map(([jm, p]) => [jm, p, t])).sort((a, b) => b[1] - a[1]).slice(0, 3);
    if (vsichni.length) {
      const kg = el('div', 'kg-app'); kg.appendChild(el('b', '', 'Kdo dá gól: '));
      vsichni.forEach(([jm, p], i) => { if (i) kg.append(', '); kg.append(jm.split(' ').slice(-1)[0] + ' '); kg.appendChild(el('b', 'num', pct(p))); });
      d.appendChild(kg);
    }
    d.appendChild(el('b', '', 'Góly (zkušebně): '));
    const v = (goly.sance_vic_nez || {})['5.5'];
    if (v != null) {
      const s = el('span', '', v >= 0.5 ? 'Spíš víc než 5,5 gólu, ' : 'Spíš méně než 5,5 gólu, ');
      s.appendChild(el('b', 'num', pct(v >= 0.5 ? v : 1 - v))); d.appendChild(s);
    }
    if (goly.ocekavane_goly != null) { const s = el('span', '', 'čekáme '); s.appendChild(el('b', 'num', cislo(goly.ocekavane_goly))); s.append(' gólu'); d.appendChild(s); }
    if (!hotovo(z) && !hraje(z)) d.appendChild(el('p', 'gd-p', golyStav(golyGb()).kratka));   // goly-dop-v2.0; app-v5.8 (nove-stranky-v1.8): doporučení jen u budoucích zápasů
    return d;
  }
  const b = balikNaDen(z.gameDate);
  const btn = el('button', 'lock'); btn.type = 'button';
  btn.innerHTML = ZAMEK;   // jen pevná ikona, žádná data
  btn.appendChild(el('span', '', innerWidth <= 340 ? 'Střelci' : 'Kdo dá gól'));
  let text = 'Vyzkoušet zdarma';
  if (st.ja) text = st.ja.premium ? 'Zobrazit' : st.ja.credits > 0 ? `Odemknout za ${b ? b.price_credits : 1} kr.` : 'V předplatném';   // stavy-v1.0
  btn.appendChild(el('span', 'go', text));
  btn.setAttribute('aria-label', `Kdo dá gól ${z.awayShort} – ${z.homeShort}: ${text}`);
  btn.addEventListener('click', () => odemkniDen(z, btn));
  return btn;
}

async function odemkniDen(z, btn) {
  if (!st.ja) { st.cil = z.slug; st.golyCil = z.slug; prepni('ucet'); nastavRezim('register'); return; }   // app-v0.24: po registraci góly rovnou odemknout (dřív se vrátil na kartu bez zámku)
  const b = balikNaDen(z.gameDate);
  if (!b) { btn.querySelector('.go').textContent = CHYBY.not_found; return; }
  btn.disabled = true;
  const r = await api('unlock.php', { slug: b.slug });
  btn.disabled = false;
  if (!r.ok) { btn.querySelector('.go').textContent = chyba(r); if (r.error === 'not_enough_credits') { st.zpet = z.slug; setTimeout(() => prepni('ucet'), 1200); } return; }
  st.baliky[b.slug] = r.pack; st.cil = z.slug;
  kresli(); nactiMe();
}

// ---------- hlídání brankářů (app-v0.23, server-v0.11) ----------
function obaPotvrzeni(z) { const b = z.brankari || {}; return b[z.home]?.stav === 'confirmed' && b[z.away]?.stav === 'confirmed'; }

function hlidejTlacitko(z) {
  if (hotovo(z) || hraje(z) || obaPotvrzeni(z)) return null;
  const on = !!st.ja?.hlidam?.includes(z.slug);
  const vyp = st.emailyVyp;   // app-v5.10: bez e-mailů jen „Upozornit na brankáře“ a klepnutí řekne „Upozornění spouštíme brzy“
  const b = el('button', 'hlidat' + (on && !vyp ? ' on' : ''), on && !vyp ? (innerWidth <= 340 ? 'Hlídám brankáře' : 'Hlídám brankáře, pošlu e-mail') : (innerWidth <= 340 || vyp ? 'Upozornit na brankáře' : 'Upozornit na brankáře e-mailem')); b.type = 'button';
  b.setAttribute('aria-pressed', on ? 'true' : 'false');
  b.addEventListener('click', () => hlidej(z, b));
  return b;
}

async function hlidej(z, b) {
  if (st.emailyVyp) { const t0 = b.dataset.t0 || b.textContent; b.dataset.t0 = t0; b.textContent = 'Upozornění spouštíme brzy'; clearTimeout(b._t); b._t = setTimeout(() => { b.textContent = t0; }, 2600); return; }   // app-v5.10
  if (!st.ja) {
    st.cil = z.slug; st.hlidatCil = z.slug; prepni('ucet'); nastavRezim('register');
    const p = $('#loginUvod'); p.hidden = false; p.textContent = `Založ si účet zdarma a pošleme ti e-mail, jakmile budou u zápasu ${z.awayShort} – ${z.homeShort} potvrzení brankáři.`;
    return;
  }
  const on = !st.ja.hlidam?.includes(z.slug);
  b.disabled = true;
  const r = await api('watch.php', { slug: z.slug, on });
  b.disabled = false;
  if (!r.ok) { if (r.error === 'premium_required') { prepni('ucet'); return; }   // app-v2.25: hlídání brankářů jen v předplatném
    b.textContent = r.error === 'already_confirmed' ? 'Brankáři už jsou potvrzení' : r.error === 'too_many' ? 'Hlídáš už 20 zápasů' : chyba(r); return; }
  st.ja.hlidam = r.hlidam || []; kresli();
}

function ukazCil() {
  const k = document.querySelector(`.m[data-slug="${CSS.escape(st.cil)}"]`);
  if (!k || $('#v-zapasy').hidden) return;
  st.zvyrazni = st.cil; st.cil = null;
  kresli();   // app-v0.24: znovu vykreslit, ať zvýrazněná karta má zámek gólů a hlídání brankářů
  const k2 = document.querySelector(`.m[data-slug="${CSS.escape(st.zvyrazni)}"]`) || k;
  k2.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

// ---------- placené sady ----------

async function nactiBaliky() {
  const r = await api('packs.php');
  st.nabidka = r.ok ? r.packs : [];
  // app-v2.30 (27. 12.): předplatitel dostane sady (doporučení u každého zápasu, góly) rovnou – dřív až po klepnutí, takže tipy neviděl
  for (const b of st.nabidka.filter((x) => x.unlocked || (st.ja && st.ja.premium))) {
    if (st.baliky[b.slug]) continue;
    const u = await api('unlock.php', { slug: b.slug });
    if (u.ok) st.baliky[b.slug] = u.pack;
  }
  kresli();
}

// ---------- účet ----------

async function nactiMe() {
  const r = await api('me.php');
  st.emailyVyp = !!(r && r.emaily === false);   // app-v5.10 (noc-NC): e-maily na serveru vypnuté – nic nesmí slibovat e-mail
  st.ja = r.ok && r.email && r.prihlasen !== false ? r : null;   // app-v5.11 (noc-NC): nepřihlášený (prihlasen:false / email null) nikdy jako účet
  if (!st.ja) { st.zkouska = false; st.poZkousce = false; }   // stavy-v1.0 (server-v0.60): nepřihlášený dostane 200 bez e-mailu (dřív 401 = červená chyba v konzoli)
  if (st.ja && st.ja.neomezene) st.ja.zaplaceno = true;   // app-v3.9 ucet-neomezene-v1.0: neomezené členství = předplatitel
  $('#prihlasen').hidden = !st.ja; $('#loginForm').hidden = !!st.ja;
  $('#hdrUcet').textContent = st.ja ? 'Účet' : 'Přihlásit';   // app-v0.36: delší text se na 360 px nevešel vedle loga
  if (st.ja) {
    $('#uEmail').textContent = st.ja.email; $('#uKredit').textContent = vecery(st.ja.credits);
    st.zkouska = !!(st.ja.premium && st.ja.zaplaceno === false);   // app-v2.47 (Lukáš 30. 12. 10:12 + kritik 8. kolo): zkoušející není předplatitel – vidí konec zkoušky a cestu k předplatnému
    const doKdy = st.ja.premium_until ? kdyUtc(st.ja.premium_until).toLocaleDateString('cs-CZ') : '';
    st.poZkousce = !st.ja.premium && !st.ja.neomezene;   // stavy-v1.0: i doběhlé předplatné (bývalý předplatitel) – dřív viděl „Odemknout Premium“   // app-v5.6 (noc-NC): zkušební dny skončily (jako web ucet.js „konec“)
    $('#uPremium').textContent = st.ja.neomezene ? 'Neomezené členství' : st.zkouska ? ('zkouška do\u00a0' + doKdy).trim() : (st.ja.premium && doKdy ? (st.ja.zruseno ? 'zrušené, doběhne ' : 'aktivní do ') + doKdy : 'zdarma (jen Tip dne)');   // stavy-v1.0: zrušené předplatné   // app-v5.6: stejné texty jako Účet webu
    $('#zrusit').hidden = !st.ja.premium || st.zkouska || !!st.ja.neomezene || !!st.ja.zruseno;   // stavy-v1.0
    // app-v2.30 (Lukáš 27. 12.: obrazovky po registraci): předplatitel nevidí řádek „Střelci a góly zbývají na 0 večerů“ (má je v Premium)
    // ani ceník s tlačítkem Koupit na to, co už má
    $('#uKredit').closest('.row').hidden = true;   // app-v5.6 (noc-NC): kredity „večerů“ už neexistují (jen předplatné 249 Kč) – řádek „0 večerů“ mátl po zkoušce
    $('#tipEmail').checked = !!st.ja.tip_dne_email;
    { const sm = document.querySelector('label[for="tipEmail"] small'); if (sm) { if (sm.dataset.puv == null) sm.dataset.puv = sm.textContent; sm.textContent = st.ja.emaily === false ? 'Spouštíme brzy, pak ti začne chodit sám.' : sm.dataset.puv; } }   // stavy-v1.0: e-maily na serveru zatím vypnuté (me.php emaily)
    $('#aiCenaText').textContent = st.ja.ai_free_left > 0 ? `Máš ${st.ja.ai_free_left === 1 ? 'první dotaz' : st.ja.ai_free_left + ' dotazy'} zdarma, pak jeden dotaz = 1 kredit.` : 'Jeden dotaz = 1 kredit.';
  }
  { const c = $('#produkty').closest('section'); if (c) c.hidden = !!(st.ja && ((st.ja.premium && !st.zkouska) || st.zkouska || st.poZkousce)); }   // app-v2.30; app-v5.6: zkoušející a po zkoušce mají místo ceníku blok „o co přijdeš“ s jedním tlačítkem (#ucZkS)
  nastavNabidku(); vipBlok(); ucetZk(); heroAkce(); requestAnimationFrame(heroVejdi); zkusKoupit();   // app-v5.6: ucetZk po vipBlok – blok konce zkoušky může jít nad Telegram
}

// app-v2.18 (Lukáš 18. 12. 2026): BANGER VIP – nákup přes odkaz ze stránky VIP (?koupit=vip_month), pro členy vstup do Telegram kanálu.
// Ostatním se nic nezobrazí – vzhled zůstává zamčený.
try { const k = new URLSearchParams(location.search).get('koupit'); if (k && /^[a-z_]{2,30}$/.test(k)) sessionStorage.setItem('koupit', k); } catch (e) { }
function zkusKoupit() {
  let k = null; try { k = sessionStorage.getItem('koupit'); } catch (e) { }
  if (!k || V_APLIKACI || !st.produkty) return;
  if (!st.ja) { prepni('ucet'); return; }   // nejdřív přihlásit / založit účet, pak se nákup otevře sám
  try { sessionStorage.removeItem('koupit'); } catch (e) { }
  if (st.produkty.some((p) => p.product === k)) zaplat(k);
}
function vipBlok() {   // app-v2.38 (Lukáš + Petr 29. 12.): VIP zrušeno – Telegram je v předplatném 249 Kč i ve zkušebních 3 dnech
  // app-v5.11 (noc-NC, kritik celku): stejně jako Účet webu (ucet.js ucVipR/ucTgR) – nepropojený „Propojit Telegram s účtem“, propojený řádek „Telegram · připojený · Klub ›“
  const stary = $('#vipBlok'); if (stary) stary.remove();
  document.querySelectorAll('.jen-pred').forEach((a) => { a.hidden = !(st.ja && (st.ja.premium || st.ja.telegram)); });   // Bankroll v menu jen s předplatným
  const r0 = $('#uTgR'); if (r0) r0.hidden = true;
  if (!st.ja || !st.ja.premium || !st.ja.telegram) return;
  if (st.ja.vip_telegram) {
    const s2 = $('#uTgS'); s2.textContent = ''; const a = el('a', 'lnk', 'připojený · Klub ›'); a.href = KOREN + 'telegram.html'; s2.appendChild(a); r0.hidden = false; return;
  }
  const b = el('button', 'btn-line uc-tg', 'Propojit Telegram s účtem'); b.type = 'button'; b.id = 'vipBlok';
  b.addEventListener('click', async () => { b.textContent = 'Chvíli…'; const r = await api('vip-pozvanka.php', {}); const cil = r && (r.propojit_url || r.url); if (cil) location.href = cil; else b.textContent = 'Telegram teď neodpovídá, zkus to za minutu'; });
  $('#prihlasen .ucet-info').after(b);
}

// app-v5.4 konec-zkousky-v1.0 (Lukáš 1. 1. 2027 3:02): zkoušející vidí v nabídce, o co VŠECHNO přijde – stejný seznam jako Účet na webu
// (šablona #ucZkT v index.html = postav.py zk_ztraty_html z PREDPLATNE). Nadpis s dnem a časem konce, 3 hlavní ztráty, zbytek rozbalitelně.
function zkZtraty(kdy, cil) {
  const t = document.getElementById('ucZkT'), nab = cil || $('#nabidka'); if (!t || !t.content || !nab) return false;
  const stary = nab.querySelector('.zk'); if (stary) stary.remove();
  if (kdy === 'konec') { const z = t.content.firstElementChild.cloneNode(true); z.querySelectorAll('.zk-b, .zk-z, .zk-dk').forEach((x) => x.remove());   // app-v5.6: po zkoušce (web #ucKonec)
    z.querySelector('.zk-k').textContent = st.ja && st.ja.zaplaceno ? 'Předplatné skončilo' : 'Zkušební dny skončily'; z.querySelector('.zk-h').textContent = 'Pokračuj s celým BANGERem';
    const pp = nab.querySelector('.pp-app'); if (pp) pp.hidden = true; const g = nab.querySelector('.pozn.gar'); if (g) g.hidden = true;
    nab.insertBefore(z, nab.querySelector('.btn-gold')); return true; }
  const dd = kdyUtc(kdy), ted = new Date(), zb = dd - ted; if (!(zb > 0)) return false;
  const d0 = new Date(ted.getFullYear(), ted.getMonth(), ted.getDate()), d1 = new Date(dd.getFullYear(), dd.getMonth(), dd.getDate());
  const dny = Math.round((d1 - d0) / 864e5), c = dd.getHours() + ':' + ('0' + dd.getMinutes()).slice(-2);
  const den = ['v neděli', 'v pondělí', 'v úterý', 've středu', 've čtvrtek', 'v pátek', 'v sobotu'][dd.getDay()], kr = zb < 864e5;
  const z = t.content.firstElementChild.cloneNode(true);
  z.querySelectorAll('.zk-b, .zk-z, .zk-dk').forEach((x) => x.remove());   // tlačítko a poznámka jsou v nabídce aplikace
  z.classList.toggle('zk-posl', kr);
  z.querySelector('.zk-k').textContent = kr ? 'Poslední den zkoušky' : 'Zkouška končí ' + den + ' ' + dd.getDate() + '.\u00a0' + (dd.getMonth() + 1) + '. v\u00a0' + c;
  z.querySelector('.zk-h').textContent = (dny <= 0 ? 'Dnes v\u00a0' + c : dny === 1 ? 'Zítra v\u00a0' + c : 'Za ' + dny + (dny < 5 ? ' dny' : ' dní')) + ' ti zmizí';
  const pp = nab.querySelector('.pp-app'); if (pp) pp.hidden = true;
  nab.insertBefore(z, nab.querySelector('.btn-gold'));
  const g = nab.querySelector('.pozn.gar'); if (g) g.hidden = true;   // „Bez karty“ platí jen pro zkoušku, ne pro předplatné
  return true;
}

function nastavNabidku() {
  const btn = $('#hlavniTlacitko'), pozn = $('#hlavniPozn');
  { const n = $('#nabidka'), z = n && n.querySelector('.zk'), pp = n && n.querySelector('.pp-app'), g = n && n.querySelector('.pozn.gar'); if (z) z.remove(); if (pp) pp.hidden = false; if (g) g.hidden = false; }   // app-v5.3
  $('#nabidka-s').hidden = !!(st.ja && st.ja.premium && !st.zkouska);   // app-v1.29: i s nadpisem; app-v2.47: zkoušející nabídku vidí
  if (!st.ja) {
    btn.textContent = 'Vyzkoušet 3 dny zdarma';   // app-v5.6: stejně jako web
    pozn.textContent = 'Po 3 dnech se nic samo nezaplatí.';   // app-v2.38: zkušební doba jsou 3 dny (server-v0.32)   // app-v1.15: v aplikaci bez ceny (platí se jen na webu – Lukáš 12. 12.)
  } else if (st.zkouska) {
    btn.textContent = 'Pokračovat za 249\u00a0Kč měsíčně';   // app-v5.6 (noc-NC): jednotně s webem a e-mailem ke konci zkoušky
    pozn.textContent = st.ja.premium_until ? 'Zkoušku máš do ' + kdyUtc(st.ja.premium_until).toLocaleDateString('cs-CZ') + '. Pak se všechno zase zamkne.' : 'Po zkoušce se všechno zase zamkne.';
    if (st.ja.premium_until && zkZtraty(st.ja.premium_until)) pozn.textContent = 'Zrušíš kdykoli jedním klepnutím.';   // app-v5.4 konec-zkousky-v1.0
  } else if (st.poZkousce) {   // app-v5.6 (noc-NC): po zkoušce jasně říct, co skončilo, a jedno tlačítko jako web
    btn.textContent = 'Pokračovat za 249\u00a0Kč měsíčně';
    pozn.textContent = 'Zrušíš kdykoli jedním klepnutím.'; zkZtraty('konec');
  } else {
    btn.textContent = 'Odemknout Premium';
    pozn.textContent = 'Zrušíš kdykoli jedním klepnutím.';   // app-v5.6: dřív „Střelci a góly každý den.“ (kredity už nejsou)
  }
}

const PLANY = { den: 'Jen na dnešek', mesic: 'Doporučujeme', sezona: 'Vyjde nejlevněji' };   // app-v0.21: „Nejvíc lidí volí“ nebyla pravda (zatím nikdo nekupoval)
async function nactiProdukty() {
  const r = await api('products.php');
  if (!r.ok) return;
  st.produkty = r.products.filter((p) => p.product === 'premium_month'); st.platbyZapnute = r.payments_enabled;
  if (r.welcome_credits != null) { st.uvitaci = r.welcome_credits; $('#uvitaciKredity').textContent = r.welcome_credits; $('#loginUvod').hidden = !(r.welcome_credits > 0); }
  const box = $('#produkty'); box.textContent = '';
  if (V_APLIKACI) {   // app-v0.76: v aplikaci žádný ceník ani tlačítko Koupit – předplatné se kupuje na webu, tady se jen odemkne po přihlášení
    box.appendChild(el('p', 'text', 'Předplatné si aktivuješ na webu BANGER. Po přihlášení stejným e-mailem se ti tady všechno odemkne.'));
    if (!PRO_OBCHOD) { const a = el('a', 'btn-line', 'Otevřít web'); a.href = WEB_NAKUP; a.target = '_blank'; a.rel = 'noopener'; box.appendChild(a); }
    $('#plat-info').textContent = '';
    nastavNabidku(); return;
  }
  for (const p of st.produkty.filter((x) => x.plan !== 'vip')) {   // app-v2.18: VIP se prodává jen na stránce BANGER VIP (ceník zůstává beze změny)
    const d = el('div', 'plan' + (p.plan === 'mesic' ? ' doporuc' : ''));
    if (PLANY[p.plan]) d.appendChild(el('span', 'stit', PLANY[p.plan]));
    d.appendChild(el('b', '', p.title));
    // app-v0.47: cena velkým písmem (dřív drobný šedý text), období malé vedle, ukotvení ceny na dalším řádku
    const c = el('span', 'c num', p.price_czk > 0 ? `${p.price_czk.toLocaleString('cs-CZ')} Kč` : 'cenu doplníme');
    if (p.monthly) c.appendChild(el('small', '', ' měsíčně'));
    d.appendChild(c);
    if (p.zakladatel && p.cena_pozdeji) d.appendChild(el('span', 'ukotv', `cena pro prvních 200 navždy, pak ${p.cena_pozdeji} Kč`));   // app-v1.41 (Lukáš 14. 12. 20:03): 249 Kč navždy pro první předplatitele
    if (p.plan === 'sezona' && p.price_czk > 0) d.appendChild(el('span', 'ukotv', `vychází na ${Math.round(p.price_czk / 8).toLocaleString('cs-CZ')} Kč měsíčně`));   // ukotvení ceny (kritika D2), sezóna ≈ 8 měsíců
    const btn = el('button', p.plan === 'mesic' ? 'btn-gold maly' : 'btn-line', 'Koupit'); btn.type = 'button';   // app-v0.21: doporučený plán zlatě (zlatá = nákup)
    btn.disabled = !(p.price_czk > 0);   // app-v5.6 (predplatne-v1.6 jako web): tlačítko vidět vždy stejně, bez placení klepnutí ukáže „Platby spouštíme brzy“
    btn.addEventListener('click', () => kupit(btn, p.product));
    d.appendChild(btn); box.appendChild(d);
  }
  $('#plat-info').textContent = 'Platba kartou, Apple Pay, Google Pay nebo převodem přes GoPay.';   // app-v5.6: dřív „Platby zatím nejsou zapnuté.“
  nastavNabidku(); zkusKoupit();
}

// app-v5.6 (noc-NC): nákup jedním klepnutím – dokud GoPay nejede, jen krátká hláška „Platby spouštíme brzy“ místo poznámky pod tlačítkem (výška se drží, nic se nehne)
function brzy(b) {
  let t = null; for (let n = b && b.nextElementSibling; !t && n; n = n.nextElementSibling) if (n.matches('p.pozn') && n.getClientRects().length && !n.children.length) t = n;
  if (!t) { const pi = $('#plat-info'); if (pi && pi.getClientRects().length) t = pi; }
  if (!t) { t = $('#plBrzyApp') || document.body.appendChild(Object.assign(document.createElement('p'), { id: 'plBrzyApp', className: 'pl-brzy-app' })); t.setAttribute('role', 'status'); t.textContent = 'Platby spouštíme brzy'; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2600); return; }
  if (t._brzy == null) { t._brzy = t.textContent; t.style.minHeight = t.getBoundingClientRect().height + 'px'; t.setAttribute('role', 'status'); }
  t.textContent = 'Platby spouštíme brzy'; t.classList.add('pl-brzy-t'); clearTimeout(t._brzyT);
  t._brzyT = setTimeout(() => { t.textContent = t._brzy; t._brzy = null; t.classList.remove('pl-brzy-t'); t.style.minHeight = ''; }, 2600);
}
function kupit(b, produkt) {
  if (!st.ja) { prepni('ucet'); nastavRezim('register'); return; }
  if (!st.platbyZapnute) { brzy(b); return; }
  if (V_APLIKACI) {   // app-v5.6: nainstalovaná appka neplatí sama – nákup na webu ve stejném účtu (Účet webu umí ?koupit=), verze pro obchody jen řekne, kde
    if (PRO_OBCHOD) { const t = b && b.nextElementSibling; if (t && t.matches('p.pozn')) t.textContent = 'Předplatné si aktivuješ na webu BANGER.'; return; }
    window.open(KOREN + 'ucet.html?koupit=' + (produkt || 'premium_month'), '_blank', 'noopener'); return;
  }
  zaplat(produkt || 'premium_month');
}
// app-v5.6 (noc-NC): Účet zkoušejícího a po zkoušce – místo ceníku blok „o co přijdeš“ (šablona #ucZkT jako Účet webu) a jedno tlačítko
function ucetZk() {
  const s = $('#ucZkS'), box = $('#ucZk'); if (!s || !box) return;
  const kdy = st.ja && (st.zkouska ? st.ja.premium_until : st.poZkousce ? 'konec' : null);
  box.textContent = ''; s.hidden = true;
  if (!kdy || !zkZtraty(kdy, box)) return;
  const z = box.querySelector('.zk'), b = el('button', 'btn-gold', 'Pokračovat za 249\u00a0Kč měsíčně'); b.type = 'button';
  const p = el('p', 'pozn', 'Zrušíš kdykoli jedním klepnutím.');
  b.addEventListener('click', () => kupit(b, 'premium_month')); z.appendChild(b); z.appendChild(p);
  s.hidden = false;
  const info = $('#prihlasen .ucet-info'), nahoru = st.poZkousce || z.classList.contains('zk-posl');
  if (nahoru) { $('#prihlasen').prepend(s); if (z.classList.contains('zk-posl')) requestAnimationFrame(() => vejdiZk(z)); }   // app-v5.11: přesun ztrát do „A k tomu…“ jen posledních 24 h (web ucet.js vejdi), jinak stejný seznam jako web   // po zkoušce a posledních 24 h úplně nahoru (nad Telegram) a celý nad lištou – jako web
  else if (info) { const po = $('#vipBlok') || info; if (po.nextElementSibling !== s) po.after(s); }   // app-v5.11: pod účtem a Propojit Telegram (pořadí jako web)
}
// jako web ucet.js vejdi(): dokud blok nekončí nad spodní lištou, přesune poslední hlavní ztrátu do „A k tomu N dalších věcí“ (aspoň 2 zůstanou)
function vejdiZk(z) {   // jeden-seznam-v1.0 (NB, kritik celku): „A k tomu N dalších nástrojů“ všude stejné N – nic se nepřesouvá, při nedostatku místa jen zmizí šedé přínosy
  const kar = $('#ucZkS'); if (!kar || $('#v-ucet').hidden) return;
  const lista = document.querySelector('nav.tabbar'), dno = lista && lista.getClientRects().length ? lista.getBoundingClientRect().top + scrollY : innerHeight + scrollY;
  const sm = [...z.querySelectorAll('ul.zk-l:not(.zk-l2) > li small')].reverse();
  for (let i = 0; i < sm.length && kar.getBoundingClientRect().bottom + scrollY > dno; i++) sm[i].hidden = true;
  if (kar.getBoundingClientRect().bottom + scrollY > dno) z.classList.add('zk-komp');
}

// Shrnutí před platbou (kritika D5): co kupuju, za kolik, jak zruším – a zákonný souhlas s okamžitým dodáním.
function zaplat(produkt) {
  if (V_APLIKACI) { prepni('ucet'); setTimeout(() => $('#produkty').scrollIntoView({ block: 'center' }), 60); return; }   // app-v0.76: v aplikaci se neplatí
  if (!st.ja) { prepni('ucet'); return; }
  const p = st.produkty.find((x) => x.product === produkt); if (!p) return;
  st.nakup = p;
  const prem = !!(p.monthly || p.plan === 'sezona' || p.plan === 'mesic');
  $('#nakupNazev').textContent = p.title;
  $('#nakupCena').textContent = `${p.price_czk.toLocaleString('cs-CZ')} Kč` + (p.monthly ? ' měsíčně' : '');
  $('#nakupPozn').textContent = p.monthly ? (p.zakladatel ? 'Cena pro první předplatitele – zůstane ti navždy. ' : '') + 'Obnovuje se každý měsíc. Zrušíš kdykoli v Účtu jedním klepnutím, další platba se pak už nestrhne.'
    : p.plan === 'sezona' ? `Jednorázová platba, nic se neobnovuje. Vychází zhruba na ${Math.round(p.price_czk / 8).toLocaleString('cs-CZ')} Kč měsíčně.`
    : 'Jednorázová platba, nic se neobnovuje.';
  $('#hnedText').textContent = prem ? 'Chci Premium hned po zaplacení. Když do 14 dnů odstoupím, vrátíte mi poměrnou část.'
    : 'Chci tipy hned po zaplacení a beru na vědomí, že tím ztrácím právo odstoupit do 14 dnů.';
  $('#hnedSouhlas').checked = false; $('#nakupPlatit').disabled = true;
  $('#nakupPlatit').textContent = `Zaplatit ${p.price_czk.toLocaleString('cs-CZ')} Kč`;
  $('#nakup').hidden = false; $('#hnedSouhlas').focus();
}
function zavriNakup() { $('#nakup').hidden = true; st.nakup = null; }
async function potvrdNakup() {
  if (!st.nakup || !$('#hnedSouhlas').checked) return;   // zákon: výslovná žádost o okamžité dodání
  $('#nakupPlatit').disabled = true;
  const r = await api('pay.php', { product: st.nakup.product, digital_now: true, zpet: st.zpet || undefined });
  if (r.ok && r.gw_url) { location.href = r.gw_url; return; }
  zavriNakup(); $('#plat-info').textContent = chyba(r);
}

function nastavRezim(rezim) {
  st.rezim = rezim;
  document.querySelectorAll('.tabs2 button').forEach((x) => x.classList.toggle('on', x.dataset.rezim === rezim));
  $('#loginBtn').textContent = rezim === 'login' ? 'Přihlásit' : 'Založit účet zdarma';
  $('#hesloHint').hidden = true;   // app-v0.36: nápověda je v placeholderu, šetří místo na malém telefonu
  $('#heslo').placeholder = rezim === 'login' ? 'Heslo' : 'Heslo, aspoň 8 znaků';   // app-v0.94: popisky jen pro čtečky, placeholder říká, co patří do pole
  $('#regTipBox').hidden = rezim === 'login';
  $('#regSouhlasBox').hidden = rezim === 'login';
  $('#regSouhlas').required = rezim !== 'login';
  $('#loginUvod').hidden = rezim === 'login' || !(st.uvitaci > 0);
  $('#heslo').autocomplete = rezim === 'login' ? 'current-password' : 'new-password';
}

function nastavLogin() {
  document.querySelectorAll('.tabs2 button').forEach((b) => b.addEventListener('click', () => nastavRezim(b.dataset.rezim)));
  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault(); $('#loginErr').textContent = '';
    const nova = st.rezim === 'register';
    const telo = { email: $('#email').value, password: $('#heslo').value };
    if (nova) Object.assign(telo, { adult: $('#regSouhlas').checked, terms: $('#regSouhlas').checked });
    const r = await api(nova ? 'register.php' : 'login.php', telo);
    if (!r.ok) { $('#loginErr').textContent = chyba(r); return; }
    $('#heslo').value = '';
    if (nova && $('#regTip').checked) await api('email-prefs.php', { tip_dne: true });   // souhlas jen zaškrtnutím, nikdy předvyplněný
    await nactiMe(); await nactiBaliky();
    const u = $('#uvitani');
    if (nova && r.welcome_credits > 0) { u.hidden = false; $('#uvitaniText').textContent = `Vítej! Máš střelce a góly na ${vecery(r.welcome_credits)} zdarma.`; }   // app-v0.27: tlačítko rovnou k tipům
    if (st.cil) prepni('zapasy');
    if (nova && st.hlidatCil) {   // app-v0.23: registrace z „Dát vědět“ → hlídání rovnou zapnout
      const z = (st.data?.zapasy || []).find((x) => x.slug === st.hlidatCil);
      if (z) { const r2 = await api('watch.php', { slug: z.slug, on: true }); if (r2.ok) st.ja.hlidam = r2.hlidam; st.cil = z.slug; prepni('zapasy'); kresli(); u.hidden = true; }
    }
    if (nova && st.golyCil) {   // app-v0.21: přišel z webu „Odemknout góly“ → po registraci rovnou ukázat góly toho zápasu
      const z = (st.data?.zapasy || []).find((x) => x.slug === st.golyCil); st.golyCil = null;
      if (z) { st.cil = z.slug; prepni('zapasy'); }
      if (z && !hotovo(z) && !hraje(z)) { const b = document.createElement('button'); b.appendChild(el('span', 'go', '')); await odemkniDen(z, b); u.hidden = true; }
    }
  });
  $('#uvitaniBtn').addEventListener('click', () => { $('#uvitani').hidden = true; prepni('zapasy'); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  $('#hnedSouhlas').addEventListener('change', (e) => { $('#nakupPlatit').disabled = !e.target.checked; });
  $('#nakupPlatit').addEventListener('click', potvrdNakup);
  $('#nakupZpet').addEventListener('click', zavriNakup);
  $('#nakup').addEventListener('click', (e) => { if (e.target.id === 'nakup') zavriNakup(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#nakup').hidden) zavriNakup(); });
  // oblíbený tým (app-v0.37)
  const sel = $('#mujTym');
  for (const [k, n] of Object.entries(TYMY_NAZVY)) { const o = el('option', '', n); o.value = k; sel.appendChild(o); }
  sel.value = mujTym();
  sel.addEventListener('change', () => { nastavMujTym(sel.value); kresli(); });
  $('#tipEmail').addEventListener('change', async (e) => {
    const r = await api('email-prefs.php', { tip_dne: e.target.checked });
    if (!r.ok) { e.target.checked = !e.target.checked; $('#plat-info').textContent = chyba(r); }
  });
  $('#odhlasit').addEventListener('click', async () => { await api('logout.php', {}); st.baliky = {}; try { sessionStorage.removeItem('banger_ja'); sessionStorage.removeItem('banger_tg'); } catch (e) { } $('#uvitani').hidden = true; await nactiMe(); kresli(); });
  $('#zrusit').addEventListener('click', async () => {
    if (!potvrd()) return;
    const r = await api('premium-cancel.php', {});
    $('#plat-info').textContent = r.ok ? 'Další platby jsou zrušené. Premium ti doběhne do konce zaplaceného období.' : chyba(r);
  });
  $('#hlavniTlacitko').addEventListener('click', () => {
    if (!st.ja) { prepni('ucet'); nastavRezim('register'); return; }
    st.zpet = st.zvyrazni || null;
    if (st.zkouska || st.poZkousce) { kupit($('#hlavniTlacitko'), 'premium_month'); return; }   // app-v5.6: jedno klepnutí = nákup (shrnutí), bez GoPay „Platby spouštíme brzy“
    prepni('ucet'); setTimeout(() => $('#produkty').scrollIntoView({ block: 'center' }), 60);   // platba vždy přes ceník a shrnutí
  });
}
// Potvrzení bez blokujícího okna prohlížeče: první klepnutí jen ukáže výzvu, druhé potvrdí.
function potvrd() {
  const b = $('#zrusit');
  if (b.dataset.potvrd === '1') { b.dataset.potvrd = ''; b.textContent = 'Zrušit předplatné'; return true; }
  b.dataset.potvrd = '1'; b.textContent = 'Opravdu zrušit? Klepni znovu'; return false;
}

// ---------- asistent ----------

async function zeptejSe(q) {
  if (!q) return;
  if (!st.ja) { prepni('ucet'); nastavRezim('register'); return; }
  const chat = $('#chat');
  chat.appendChild(el('div', 'msg q', q)); $('#otazka').value = '';
  const cekej = el('div', 'msg a', 'Přemýšlím…'); chat.appendChild(cekej);
  const r = await api('ai.php', { question: q, history: st.historie.slice(-2) });   // poslední 2 výměny, ať jde navázat
  cekej.className = 'msg ' + (r.ok ? 'a' : 'e'); cekej.textContent = r.ok ? r.answer : chyba(r);
  if (r.ok) st.historie.push({ q, a: r.answer });
  nactiMe();
}
function nastavAsistent() {
  $('#askForm').addEventListener('submit', (e) => { e.preventDefault(); zeptejSe($('#otazka').value.trim()); });
  document.querySelectorAll('#vzory .chip').forEach((b) => b.addEventListener('click', () => zeptejSe(b.textContent)));
}

// ---------- app-v0.61: záložka Výsledky v appce ----------
let vysNacteno = false;
// app-v0.97 (pořadník 4a-5): čísla ze zpětného testu z /data/test.json (obnovuje se při každém nasazení), jinak poslední známá
const zze = (n) => { const t = String(n); return [12, 13, 14, 17].includes(+n) || '2347'.includes(t[0]) || (n >= 100 && n < 200) ? 'ze' : 'z'; };   // app-v1.07 kritik 12: „ze 4“, „z 5“
const gol = (n) => `${n} ${n === 1 ? 'gól' : n >= 2 && n <= 4 ? 'góly' : 'gólů'}`;
const TEST0 = { zapasu: 8831, vitez: { zapasu: 8831, tipu: 1921, vyslo: 1064, zisk: 2728, od: '2019-10' } };   // app-v5.6: záloha = test.json 30. 12. (vítěz od 2019, Lukáš 30. 12. 19:23); dřív 2021
const MES2 = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
const odMes = (o, zal) => { const x = (o && o.od) || zal; return `${MES2[+x.slice(5, 7) - 1]} ${x.slice(0, 4)}`; };   // app-v2.53 (backtest-od): „října 2023“ z test.json
const tis = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
async function nactiTest() { try { const r = await fetch('../data/test.json', { cache: 'no-cache' }); if (r.ok) { const d = await r.json(); if (d && d.vitez && d.zapasu > 1000) return d; } } catch (e) {} return TEST0; }
// app-v1.12 (kritik 17): tipy po dnech s nadpisem a denním součtem jako web
const DNY_T = ['Neděle', 'Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota'];
function poDnech(list, radek, souhrn) {
  const out = []; const dny = [...new Set(list.map((z) => z.gameDate))];
  for (const d of dny) { const rr = list.filter((z) => z.gameDate === d); const g = d.split('-'); const dt = new Date(d + 'T12:00:00');
    const h = el('div', 'sec-h den'); h.appendChild(el('h2', null, `${DNY_T[dt.getDay()]} ${+g[2]}.\u00a0${+g[1]}.`)); h.appendChild(el('span', 'meta', souhrn(rr)));
    const k = el('div', 'skup'); rr.forEach((z) => k.appendChild(radek(z))); out.push(h, k); }
  return out;
}
async function nactiVysledky() {
  const TE = await nactiTest(), TV = TE.vitez, Tpres = TV.vyslo % 10 ? `přes ${tis(Math.floor(TV.vyslo / 10) * 10)}` : `${tis(TV.vyslo)}`;
  if (vysNacteno) return;
  const box = $('#vys-obsah');
  let d;
  try { const r = await fetch('../data/tipy.json', { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status); d = await r.json(); }
  catch (e) { box.replaceChildren(el('p', 'pozn', navigator.onLine === false ? 'Jsi bez připojení. Výsledky se načtou, jakmile budeš zase online.' : 'Výsledky se nepodařilo načíst. Zkus to za chvíli.')); return; }
  vysNacteno = true;
  const hot = (d.tipy || []).filter((z) => z.homeScore != null && z.awayScore != null).sort((a, b) => (a.start === b.start ? 0 : a.start < b.start ? 1 : -1));   // app-v1.12: stabilní řazení jako web
  const tipy = hot.filter((z) => z.tip === 'home' || z.tip === 'away');
  const vysel = (z) => (z.tip === 'home') === !!z.homeWin;
  const nVys = tipy.filter(vysel).length;
  const zisk = Math.round(tipy.reduce((s, z) => s + (z.profit || 0), 0) * 100);
  const fav = hot.filter((z) => (z.pHome >= 0.5) === !!z.homeWin).length;
  // app-v0.86 (Lukáš 12. 12. 10:13): nahoře dlouhodobý test na 8 828 zápasech, živé tipy pod ním
  const t8 = el('section', 'hk8 test8');
  t8.appendChild(el('p', 'kdy', `Zpětný výpočet od ${odMes(TV, '2021-10')} · ${tis(TV.zapasu || TE.zapasu)} zápasů`));
  t8.appendChild(el('p', 'hk8-v num ok', `${TV.zisk > 0 ? '+' : TV.zisk < 0 ? '\u2212' : ''}${tis(Math.abs(TV.zisk))}\u00a0Kč`));
  { const pv = el('p', 'hk8-p'); pv.appendChild(el('span', 'hk-r1', 'zpětný výpočet: 100\u00a0Kč na každý tip')); pv.appendChild(el('span', 'hk-r2', `(${Tpres} ${zze(TV.tipu)} ${tis(TV.tipu)} tipů vyšlo)`)); t8.appendChild(pv); }   // app-v1.35: po řádcích jako Góly
  const tr8 = el('div', 'hk8-r'); const a8 = el('span', null, 'Vítěze trefíme v '); a8.appendChild(el('b', 'num', `${Math.round(TE.trefaModel || 60)}\u00a0%`)); a8.append(' zápasů'); a8.childNodes[a8.childNodes.length - 1].textContent = ' všech zápasů'; tr8.appendChild(a8); t8.appendChild(tr8);   // app-v1.48 (kritik 5. kolo): jedna věta   // app-v1.44 jako web   // app-v1.34 (Lukáš 22:20): přesnost modelu místo 55 % tipů   // app-v0.95 (kritik): 59,9 vs 60,7 mátlo
  const zh = el('div', 'sec-h'); zh.appendChild(el('h2', null, 'Všechny naše tipy')); zh.appendChild(el('span', 'meta', 'od 6.\u00a012.\u00a02026'));
  // app-v0.82: karta živých tipů – zisk/ztráta, křivka, trefeno X z Y
  const s = el('section', 'hk8 zive8');
  const od = tipy.length ? tipy[tipy.length - 1].gameDate.split('-') : null;
  zh.querySelector('.meta').textContent = od ? `od ${+od[2]}.\u00a0${+od[1]}.\u00a0${od[0]}` : '';   // app-v1.08 jako web; rok-od-v1.0 (31. 12.): i s rokem
  s.appendChild(el('p', 'hk8-v num' + (zisk < 0 ? ' ko' : zisk > 0 ? ' ok' : ''), `${zisk > 0 ? '+' : zisk < 0 ? '−' : ''}${Math.abs(zisk)}\u00a0Kč`));
  s.appendChild(el('p', 'hk8-p', `kdybys vsadil 100 Kč na každý tip, který jsme od ${od ? `${+od[2]}.\u00a0${+od[1]}.\u00a0${od[0]}` : '6.\u00a012.\u00a02026'} zveřejnili`));
  const body = [0]; let su = 0; for (const z of [...tipy].reverse()) { su += z.profit || 0; body.push(su); }
  if (body.length > 2) {
    let lo = Math.min(0, ...body), hi = Math.max(0, ...body);   // app-v1.92 (kritik 45. kolo, 6.5): kulatá osa jako web
    let krok = 0.5; for (const kk of [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100, 150, 200, 250, 300, 400, 500, 1000]) { krok = kk; if (Math.ceil(hi / kk - 1e-9) - Math.floor(lo / kk + 1e-9) <= 2) break; }
    hi = Math.ceil(hi / krok - 1e-9) * krok; lo = Math.floor(lo / krok + 1e-9) * krok; const rng = (hi - lo) || 1;
    const pts = body.map((v, i) => `${(i * 300 / (body.length - 1)).toFixed(1)},${(6 + (hi - v) / rng * 40).toFixed(1)}`).join(' ');
    const nL = Math.round((hi - lo) / krok), osa = []; for (let q = 0; q <= nL; q++) { const v = hi - q * krok; osa.push([6 + q * krok / rng * 40, Math.abs(v) < 1e-9 ? 0 : v]); }
    const sv = el('span', 'spark8'); sv.innerHTML = `<svg viewBox="0 0 300 52" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="spg8" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${zisk < 0 ? '#ff6b72' : '#32d17a'}" stop-opacity=".1"/><stop offset="1" stop-color="${zisk < 0 ? '#ff6b72' : '#32d17a'}" stop-opacity=".1"/></linearGradient></defs>${osa.map(([y, v]) => `<line x1="0" y1="${y.toFixed(1)}" x2="300" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,${v === 0 ? '.18' : '.07'})" vector-effect="non-scaling-stroke"/>`).join('')}<polygon points="0,${(6 + (hi - Math.max(lo, Math.min(hi, 0))) / rng * 40).toFixed(1)} ${pts} 300,${(6 + (hi - Math.max(lo, Math.min(hi, 0))) / rng * 40).toFixed(1)}" fill="url(#spg8)" stroke="none"/><polyline points="${pts}" fill="none" stroke="${zisk < 0 ? '#ff6b72' : '#32d17a'}" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;   // app-v2.31 (Lukáš 27. 12. 11:53: „levné“): čára v barvě výsledku + plocha pod ní
    const yk = 6 + (hi - body[body.length - 1]) / rng * 40; const kb = el('i', 'spark8-k ' + (zisk < 0 ? 'ko' : 'ok')); kb.style.top = (yk / 52 * 100).toFixed(1) + '%'; sv.appendChild(kb);
    const kc8 = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Math.round(v * 100)).toLocaleString('cs-CZ')}\u00a0Kč`;
    osa.forEach(([y, v], q) => { const n = el('span', 'spark8-0', q === osa.length - 1 ? kc8(v) : kc8(v).slice(0, -3)); n.style.top = (y / 52 * 100).toFixed(1) + '%'; sv.appendChild(n); });
    s.appendChild(sv);
    const d1 = (g) => { const x = (g || '').split('-'); return x.length === 3 ? `${+x[2]}.\u00a0${+x[1]}.` : ''; };   // app-v0.85: data u grafu jako web
    const sp = el('div', 'spark8-p'); sp.appendChild(el('span', '', d1(tipy[tipy.length - 1].gameDate))); sp.appendChild(el('span', '', '')); sp.appendChild(el('span', '', d1(tipy[0].gameDate))); s.appendChild(sp);
  }
  const rr = el('div', 'hk8-r'); const tr = el('span', null, 'Trefeno '); tr.appendChild(el('b', 'num', `${nVys} ${zze(tipy.length)} ${tipy.length}`)); rr.appendChild(tr); s.appendChild(rr);   // app-v1.60 (Lukáš 15. 12. 18:09): bez „vzorek je zatím malý“
  void fav;
  const radekV = (z) => {
    const t = z.tip === 'home' ? z.home : z.away, ok = vysel(z), kz = z.tip === 'home' ? z.decHome : z.decAway;
    const a = el('a', 'r s-tipem'); a.href = wurl(z.url); a.appendChild(znakEl(t));
    const tt = el('span', 't'); const hh = el('span', 'h', `${z.away} – ${z.home} `); hh.appendChild(el('b', 'num', `${z.awayScore}:${z.homeScore}`)); tt.appendChild(hh);   // app-v1.91 (kritik 44. kolo, bod 29): řádek jako web – skóre u zápasu, pod tím tip a kurz
    const ss = el('span', 's');
    const gd = (z.gameDate || '').split('-');   // app-v0.82: datum hokejového večera jako na webu
    const dp = gd.length === 3 ? `${+gd[2]}.\u00a0${+gd[1]}.` : '';
    ss.appendChild(document.createTextNode(`tip ${t}${kz ? ' · kurz ' + kurz(kz) : ''}`)); tt.appendChild(ss); a.appendChild(tt);
    const v = el('span', 'v'); const zk = Math.round((z.profit || 0) * 100);
    v.appendChild(el('b', 'num ' + (ok ? 'ok' : 'ko'), `${zk >= 0 ? '+' : '−'}${Math.abs(zk)} Kč`)); v.appendChild(el('small', 'vv', ok ? 'vyšel' : 'nevyšel')); a.appendChild(v);   // app-v0.82: jediná barva = částka
    return a;
  };
  const kcS = (n) => `${n > 0 ? '+' : n < 0 ? '\u2212' : ''}${Math.abs(n)}\u00a0Kč`;
  const dnyV = poDnech(tipy, radekV, (rr) => kcS(Math.round(rr.reduce((a, z) => a + (z.profit || 0), 0) * 100)));   // app-v1.12: po dnech jako web
  const gsec = el('section', 'sec gar-s z-prodej'); const gsh = el('div', 'sec-h'); gsh.appendChild(el('h2', '', 'Vyzkoušej to 3 dny zdarma')); gsec.appendChild(gsh); const gk = el('div', 'gar8'); gsec.appendChild(gk);   // app-v1.92 (kritik 45. kolo, bod 4): nadpis nad blokem jako ostatní sekce gk.appendChild(el('p', '', 'Všechny tipy, střelci i góly na tři dny. Bez karty a bez jakéhokoli závazku.'));   // app-v0.94 (Lukáš 11:05)   // app-v0.85
  const MES = ['Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen', 'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec'];   // app-v0.87: měsíc v minusu = důvod ke koupi
  const tm = tipy.length ? tipy[0].gameDate.slice(0, 7) : null;
  if (tm) { const zm = Math.round(tipy.filter((z) => z.gameDate.slice(0, 7) === tm).reduce((a, z) => a + (z.profit || 0), 0) * 100);
    const gm = el('p', 'gar8-m'); gm.append(`${MES[+tm.slice(5, 7) - 1]} je zatím `); gm.appendChild(el('b', 'num ' + (zm < 0 ? 'ko' : zm > 0 ? 'ok' : ''), `${zm > 0 ? '+' : zm < 0 ? '−' : ''}${Math.abs(zm)}\u00a0Kč`));
    gm.append(zm < 0 ? `. Výhoda se ukáže až na stovkách tipů, ne za jeden měsíc.` : '.'); gk.appendChild(gm); }
  // app-v0.87 (Lukáš 10:14): co vychází, je nahoře – živé tipy až při aspoň 50 tipech v plusu, jinak dlouhodobý test
  const pv = el('div', 'vys-panel'); pv.id = 'vys-vitez';
  if (tipy.length) pv.replaceChildren(zh, s, ...dnyV, gsec, t8);   // app-v2.52: živé tipy pohromadě (souhrn + dny), zpětný výpočet až za nimi   // app-v2.51 (Lukáš 30. 12. 12:31: sázkař chce hlavně živý záznam): živé tipy vždy nahoře
  else pv.replaceChildren(t8, gsec, zh, s, ...dnyV);   // app-v1.00: garance pod zeleným číslem jako na webu
  // app-v1.01 (kritik 6–7, bod 29): přepínač Vítěz / Góly jako na webu
  const pg = el('div', 'vys-panel'); pg.id = 'vys-goly'; pg.hidden = true;
  const TG = TE.goly || { zapasu: 4364, tipu: 1634, vyslo: 869, zisk: 6462, od: '2023-10' };   // app-v2.53: góly od sezóny 2023/24
  const tg = el('section', 'hk8 test8');
  tg.appendChild(el('p', 'kdy', innerWidth < 380 ? `Zpětný výpočet od ${odMes(TG, '2020-10')}` : `Zpětný výpočet od ${odMes(TG, '2020-10')} · ${tis(TG.zapasu)} zápasů`));   // app-v1.11: na úzkém mobilu bez „října“, ať je to na 1 řádek
  tg.appendChild(el('p', 'hk8-v num ok', `${TG.zisk > 0 ? '+' : TG.zisk < 0 ? '\u2212' : ''}${tis(Math.abs(TG.zisk))}\u00a0Kč`));
  { const pg = el('p', 'hk8-p'); pg.appendChild(el('span', 'hk-r1', 'zpětný výpočet: 100\u00a0Kč na každý tip')); pg.appendChild(el('span', 'hk-r2', `(${tis(TG.vyslo)} ${zze(TG.tipu)} ${tis(TG.tipu)} tipů vyšlo)`)); tg.appendChild(pg); }   // app-v1.35 (Lukáš 22:26): po řádcích
  { const r = el('div', 'hk8-r'); r.appendChild(el('span', null, 'Tip na víc, nebo míň gólů, než čeká sázkovka')); tg.appendChild(r); }   // app-v1.60 (Lukáš 18:09): stejný styl jako u vítěze
  const gtip = hot.filter((z) => z.golyTip), gok = gtip.filter((z) => z.golyVysel === 1).length;
  const gh = el('div', 'sec-h'); gh.appendChild(el('h2', null, 'Všechny tipy na góly')); gh.appendChild(el('span', 'meta', od ? `od ${+od[2]}.\u00a0${+od[1]}.\u00a0${od[0]}` : ''));   // rok-od-v1.0: i s rokem
  const gs = el('section', 'hk8 zive8');   gs.appendChild(el('p', 'hk8-v num', `${gok} ${zze(gtip.length)} ${gtip.length}`)); gs.appendChild(el('p', 'hk8-p', `tipů vyšlo, to je ${gtip.length ? Math.round(gok / gtip.length * 100) : 0}\u00a0%`));
  const radekG = (z) => {
    const vic = String(z.golyTip).startsWith('vic'), ok = z.golyVysel === 1;
    const a = el('a', 'r'); a.href = wurl(z.url);
    const tt = el('span', 't'); tt.appendChild(el('span', 'h', `${z.away} – ${z.home}`));
    const ln = z.golyHranice || 5.5;   // app-v2.23 (pořadník 0b): tip proti čáře sázkovky
    tt.appendChild(el('span', 's', `tip: ${vic ? Math.round(ln + 0.5) + ' a víc' : Math.round(ln - 0.5) + ' a méně'} gólů${z.golyKurz ? ' · kurz ' + z.golyKurz.toFixed(2).replace('.', ',') : ''}`)); a.appendChild(tt);
    const v = el('span', 'v'); const gz = z.golyZisk;   // app-v2.51 (Lukáš 12:20): Góly stejně jako Vítěz – zisk/ztráta v Kč
    if (gz != null) { const zk = Math.round(gz * 100); v.appendChild(el('b', 'num ' + (ok ? 'ok' : 'ko'), `${zk >= 0 ? '+' : '−'}${Math.abs(zk)} Kč`)); v.appendChild(el('small', 'vv', ok ? 'vyšel' : 'nevyšel')); }
    else { v.appendChild(el('b', 'num ' + (ok ? 'ok' : 'ko'), ok ? 'vyšel' : 'nevyšel')); v.appendChild(el('small', 'vv', 'bez kurzu')); }
    a.appendChild(v);   // app-v2.46 (kritik aplikace 7. kolo): volání bylo omylem v komentáři – u gólových tipů chyběl výsledek; app-v2.01 jako web, app-v1.94 barva jako ve Vítězi, app-v1.04 „7 gólů · nevyšel“
    return a;
  };
  const dnyG = poDnech(gtip, radekG, (rr) => { if (rr.every((z) => z.golyZisk != null)) return kcS(Math.round(rr.reduce((a, z) => a + z.golyZisk, 0) * 100)); const o = rr.filter((z) => z.golyVysel === 1).length; return `vyšlo ${o} ${zze(rr.length)} ${rr.length}`; });
  { const gk = gtip.filter((z) => z.golyZisk != null);   // app-v2.51: souhrn v Kč jen z tipů s kurzem sázkovky (od 21. 12.)
    if (gk.length) { const gzs = Math.round(gk.reduce((a, z) => a + z.golyZisk, 0) * 100), go = gk.filter((z) => z.golyVysel === 1).length, odk = gk[gk.length - 1].gameDate.split('-');
      gs.replaceChildren(el('p', 'hk8-v num' + (gzs < 0 ? ' ko' : gzs > 0 ? ' ok' : ''), kcS(gzs)), el('p', 'hk8-p', `kdybys vsadil 100 Kč na každý tip s\u00a0kurzem sázkovky od ${+odk[2]}.\u00a0${+odk[1]}.\u00a0${odk[0]}`));
      const r2 = el('div', 'hk8-r'); const t2 = el('span', null, 'Trefeno '); t2.appendChild(el('b', 'num', `${go} ${zze(gk.length)} ${gk.length}`)); t2.append(' tipů · zatím malý vzorek'); r2.appendChild(t2); gs.appendChild(r2);
      gh.querySelector('.meta').textContent = innerWidth < 380 ? '' : `od ${+odk[2]}.\u00a0${+odk[1]}.\u00a0${odk[0]}`; } }   // rok-od-v1.0: na úzkém mobilu se datum s rokem do hlavičky nevejde – je hned pod ní ve větě
  // goly-dop-v2.0 (Lukáš 1. 1. 2027 0:24): nahoře tučná věta + obhajoba a obě čísla poctivě (zpětně zeleně, naše tipy šedě), dny s tipy po rozkliknutí – stejně jako web
  const gk3 = gtip.filter((z) => z.golyZisk != null && z.golyVysel != null).sort((a, b) => (a.start || a.gameDate) < (b.start || b.gameDate) ? -1 : 1);
  const gb = golyGb() || (gk3.length ? { tipu: gk3.length, vyslo: gk3.filter((z) => z.golyVysel === 1).length, kc: Math.round(gk3.reduce((a, z) => a + z.golyZisk, 0) * 100), od: gk3[0].gameDate } : null);
  const gst = golyStav(gb, TG), kcT = (n) => `${n > 0 ? '+' : n < 0 ? '\u2212' : ''}${tis(Math.abs(n))}\u00a0Kč`;
  const gd = el('section', 'hk8 gd8'); gd.appendChild(el('p', 'kdy', 'Tipy na góly')); gd.appendChild(el('p', 'gd8-h', gst.h)); gd.appendChild(el('p', 'hk8-pozn', gst.txt));
  { const ci = el('div', 'gd8-c'); const radek = (t, sm, v, zel) => { const r = el('div', 'gd8-r'); const tt = el('span', 'gd8-rt'); tt.appendChild(el('b', '', t)); tt.appendChild(el('small', '', sm)); r.appendChild(tt); r.appendChild(el('b', 'num gd8-rv' + (zel ? ' ok' : ''), v)); ci.appendChild(r); };
    if (TG && TG.od && TG.tipu) radek(`Zpětně od ${MES2G[+TG.od.slice(5, 7) - 1]} ${TG.od.slice(0, 4)}`, `${tis(TG.tipu)} tipů, vyšlo ${tis(TG.vyslo)}`, kcT(TG.zisk), TG.zisk > 0);
    if (gb && gb.tipu) radek(`Naše tipy od ${+gb.od.slice(8)}.\u00a0${+gb.od.slice(5, 7)}.\u00a0${gb.od.slice(0, 4)}`, `vyšlo ${gb.vyslo} z ${gb.tipu}`, kcT(gb.kc), gb.kc > 0);
    if (ci.children.length) gd.appendChild(ci); }
  const gdv = el('details', 'gd8-vse'); { const su = el('summary'); const tt = el('span', 'gd8-st'); tt.appendChild(el('b', '', 'Naše tipy na góly')); tt.appendChild(el('small', '', 'Všechny tipy po dnech a zpětný výpočet')); su.appendChild(tt); gdv.appendChild(su);
    gdv.append(...(gtip.length ? [gh, gs, ...dnyG, tg] : [tg, ...dnyG])); }
  pg.replaceChildren(gd, gdv, ...statOdkazy());   // app-v2.51: živé nahoře   // app-v1.60: jako web – zelené číslo od 2019, pod ním živé tipy na góly   // app-v1.38 (4a-25): Tabulka pod Výsledky
  pv.append(...statOdkazy());
  { const a = el('a', 'r st8'); a.href = 'https://github.com/andellukas/banger-nhl/commits/shadow-data/data/shadow'; a.rel = 'noopener'; const tt = el('span', 't'); tt.appendChild(el('span', 'h', 'Ověř si naše tipy'));
    tt.appendChild(el('span', 's', 'každý tip uložený předem i s časem')); a.appendChild(tt); const v = el('span', 'v'); v.appendChild(el('i', 'chev8')); a.appendChild(v); pv.lastChild.appendChild(a); }   // app-v1.38 (4a-27)   // app-v1.17 (Lukáš 12:47): bez souhrnu „Živé tipy od 6. 12.“ – neprodává
  const seg = el('div', 'seg8'); seg.setAttribute('role', 'tablist');
  [['Vítěz', pv], ['Góly', pg]].forEach(([t, p], i) => { const btn = el('button', '', t); btn.type = 'button'; btn.setAttribute('role', 'tab'); btn.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    btn.addEventListener('click', () => { [...seg.children].forEach((x, j) => x.setAttribute('aria-selected', j === i ? 'true' : 'false')); pv.hidden = i !== 0; pg.hidden = i !== 1; dorovnejVysledky(); }); seg.appendChild(btn); });
  box.replaceChildren(seg, pv, pg);
  requestAnimationFrame(() => dorovnejVysledky());
}
// app-v1.38 (pořadník 4a-25): vstup do Tabulky (Tabulka · Forma · Play-off) až pod Výsledky – na první obrazovce nic nového
const WEB_V8 = /\bnahled\/app\b/.test(location.pathname) ? location.pathname.replace(/nahled\/app\/?.*$/, 'nahled-v8') : '';
function statOdkazy() {
  const h = el('div', 'sec-h'); h.appendChild(el('h2', null, 'Statistiky NHL'));
  const k = el('div', 'skup');
  [['Tabulka NHL', 'pořadí a body', KOREN + 'tabulka.html'], ['Forma týmů', 'kdo je teď nejsilnější', KOREN + 'tabulka.html#forma'], ['Šance na play-off', 'ze simulací zbytku sezóny', KOREN + 'playoff.html']].forEach(([t, s, u]) => {
    const a = el('a', 'r st8'); a.href = u;   // app-v5.6 (noc-NC): u = celá adresa z KOREN – dřív „/nahled-v8/https://…“ → 404 u Tabulky, Formy a Play-off
    const tt = el('span', 't'); tt.appendChild(el('span', 'h', t)); tt.appendChild(el('span', 's', s)); a.appendChild(tt);
    const v = el('span', 'v'); v.appendChild(el('i', 'chev8')); a.appendChild(v); k.appendChild(a); });
  return [h, k];
}
// app-v0.95 (kritik): první obrazovka Výsledků končí celou kartou – když další karta useknutá lištou, první karta se protáhne
// (půlka dovnitř, půlka pod ni) tak, aby nadpis i useknutá karta odjely pod lištu; nejvýš o 140 px, jinak se nechá být
function dorovnejVysledky() {
  if (document.documentElement.classList.contains('v9')) return;   // app-v3.0: přirozené mezery jako web v9
  if (window.BANGER_P2) { if (window.BANGER_P2_FIT) window.BANGER_P2_FIT(); return; }   // app-v1.67
  const box = [...document.querySelectorAll('#vys-obsah .vys-panel')].find((p) => !p.hidden) || document.querySelector('#vys-obsah');   // app-v1.01: aktivní panel
  if (!box) return;
  const k = box.children[0], n = box.children[1], d2 = box.children[2];
  if (!k) return;
  k.style.minHeight = ''; k.style.removeProperty('padding-top'); k.style.removeProperty('padding-bottom'); [...box.children].forEach((e) => e.style.removeProperty('margin-top')); k.querySelectorAll(':scope > .hk8-r').forEach((e) => e.style.removeProperty('margin-top')); const hv0 = k.querySelector('.hk8-v'); if (hv0) { hv0.style.fontSize = ''; hv0.style.whiteSpace = ''; }
  const v = document.querySelector('#v-vysledky');
  if (!window.matchMedia('(max-width:719px)').matches || (v && v.hidden) || window.scrollY > 40) return;
  const lis = document.querySelector('.tabbar'), dno = lis && getComputedStyle(lis).display !== 'none' ? lis.getBoundingClientRect().top : innerHeight;
  if (!n || !d2) { pojistkaObrazovky(v, dno); return; }
  const nt = n.getBoundingClientRect().top, db = d2.getBoundingClientRect().bottom;
  // app-v1.01: blok, který jen vykukuje nad lištou (do 60 px), jde celý pod ni
  for (const e of box.children) { const r = e.getBoundingClientRect(); if (r.top < dno && r.bottom > dno && e !== k) { const pr = e.previousElementSibling; if (pr && pr.classList.contains('sec-h') && pr !== k) { const rp = pr.getBoundingClientRect(); if (dno - rp.top <= 24) { pr.style.setProperty('margin-top', ((parseFloat(getComputedStyle(pr).marginTop) || 0) + dno - rp.top + 12) + 'px', 'important'); } break; } if (dno - r.top > 24) break; e.style.setProperty('margin-top', ((parseFloat(getComputedStyle(e).marginTop) || 0) + dno - r.top + 12) + 'px', 'important'); break; } }   // app-v1.04: první useknutý blok celý pod lištu
  // app-v1.44 (kritik 4. kolo, 390×700 a 412×760): nadpis sekce nesmí zůstat nad lištou sám – první karta se protáhne (obsah na střed), nadpis sjede pod lištu
  for (const e of box.children) { if (!e.classList.contains('sec-h')) continue; const rp = e.getBoundingClientRect(), dal = e.nextElementSibling;
    if (rp.bottom <= dno && rp.top < dno && dal && dal.getBoundingClientRect().top >= dno - 100 && dal.getBoundingClientRect().bottom > dno) { const o = dno - rp.top + 12; if (o > 0 && o <= 140) { const cs = getComputedStyle(k); let zb = o;
      const kr = k.querySelector(':scope > .hk8-r'); if (kr) { const dz = Math.min(zb, 56); kr.style.setProperty('margin-top', (parseFloat(getComputedStyle(kr).marginTop) + dz) + 'px', 'important'); zb -= dz; }   // app-v1.60: volné místo nad spodní řádek karty, ne prázdné okraje (jako web)
      k.style.setProperty('padding-top', (parseFloat(cs.paddingTop) + zb / 2) + 'px', 'important'); k.style.setProperty('padding-bottom', (parseFloat(cs.paddingBottom) + zb / 2) + 'px', 'important'); } break; } }
  pojistkaObrazovky(v, dno);
}
// app-v1.15 (Lukáš 13. 12.: „první obrazovka elegantně“): žádný řádek useknutý lištou – useknutý řádek i se svým blokem celý pod lištu
let pojPosunute = [];
function pojistkaObrazovky(koren, dno) {
  return;   // app-v1.16 (Lukáš 13. 12. 10:21): vypnuto – posouvání bloků pod lištu dělalo prázdné místo
  pojPosunute.forEach((e) => e.style.removeProperty('margin-top')); pojPosunute = [];
  if (!koren || koren.hidden || window.scrollY > 40) return;
  const posun = (el, cil) => { pojPosunute.push(el); for (let k = 0; k < 3; k++) { const d = cil - el.getBoundingClientRect().top; if (d <= 0.5) return; el.style.setProperty('margin-top', ((parseFloat(getComputedStyle(el).marginTop) || 0) + d) + 'px', 'important'); } };
  for (let i = 0; i < 4; i++) {
    const l = [...koren.querySelectorAll('*')].find((e) => { const b = e.getBoundingClientRect(); if (b.height <= 0 || b.height > 140 || b.bottom <= dno + 1 || b.top >= dno - 1) return false;
      return e.tagName === 'svg' || e.tagName === 'IMG' || [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); });
    if (!l) break;
    let cil = null, a = l; while (a && a !== koren) { if (dno - a.getBoundingClientRect().top <= 120) cil = a; else break; a = a.parentElement; }
    if (!cil) break;
    const pr = cil.previousElementSibling; if (pr && pr.matches('h2, h3, .sec-h') && dno - pr.getBoundingClientRect().top <= 150) cil = pr;
    posun(cil, dno + 12);
  }
  for (let j = 0; j < 3; j++) {   // karta, ze které nad lištou kouká jen kousek (do 200 px), jde celá pod lištu
    const karta = [...koren.querySelectorAll('*')].find((e) => { const b = e.getBoundingClientRect(); if (b.top >= dno - 1 || b.bottom <= dno + 1 || b.height < 40 || dno - b.top > 200) return false;
      const st = getComputedStyle(e); return st.backgroundColor !== 'rgba(0, 0, 0, 0)' && parseFloat(st.borderTopLeftRadius) >= 4; });
    if (!karta) break;
    const pk = karta.previousElementSibling; posun(pk && pk.matches('h2, h3, .sec-h') && dno - pk.getBoundingClientRect().top <= 240 ? pk : karta, dno + 12);
  }
}
window.addEventListener('resize', () => { clearTimeout(dorovnejVysledky.t); dorovnejVysledky.t = setTimeout(dorovnejVysledky, 150); });


// ---------- app-v2.35 (Lukáš 27. 12. 19:13: „buď jsem v aplikaci, nebo na stránkách“) ----------
// Každý odkaz na stránku webu (detail zápasu, Proč, tabulka, Jak to funguje…) se otevře ve vrstvě uvnitř aplikace,
// bez hlavičky webu, s tlačítkem Zpět. Účet a nákup ze stránky přepnou na Účet aplikace.
function vAplikaciOdkaz(a) {
  if (!a || !a.href || a.target === '_blank' || a.hasAttribute('download')) return false;
  let u; try { u = new URL(a.href, location.href); } catch (e) { return false; }
  if (u.origin !== location.origin) return false;
  if (u.pathname.indexOf('app' + String.fromCharCode(47)) >= 0 && u.pathname.indexOf('nahled') >= 0) return false;   // samotná aplikace
  if (u.pathname.indexOf(String.fromCharCode(47) + 'api' + String.fromCharCode(47)) === 0) return false;
  return true;
}
function otevriWeb(url) {
  let v = $('#webv');
  if (!v) {
    v = el('div', 'webv'); v.id = 'webv'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true');
    const h = el('div', 'webv-h'); const b = el('button', 'webv-z', 'Zpět'); b.type = 'button'; b.addEventListener('click', () => history.back());
    const t = el('span', 'webv-t', 'BANGER'); h.appendChild(b); h.appendChild(t);
    const f = document.createElement('iframe'); f.className = 'webv-f'; f.title = 'Detail';
    f.addEventListener('load', () => { try { t.textContent = (f.contentDocument.title || 'BANGER').split(' – ')[0].split(' | ')[0]; } catch (e) { } });
    v.appendChild(h); v.appendChild(f); document.body.appendChild(v);
  }
  v.querySelector('iframe').src = url; v.hidden = false; document.documentElement.classList.add('webv-on');
  if (!history.state || !history.state.webv) history.pushState({ webv: 1 }, '');
}
function zavriWeb() { const v = $('#webv'); if (!v || v.hidden) return; v.hidden = true; document.documentElement.classList.remove('webv-on'); v.querySelector('iframe').src = 'about:blank'; }
window.addEventListener('popstate', () => zavriWeb());
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey) return;
  if (!vAplikaciOdkaz(a)) return;
  e.preventDefault(); otevriWeb(a.href);
});
window.addEventListener('message', (e) => {
  if (e.origin === location.origin && e.data && e.data.banger === 'zpet') { if (history.state && history.state.webv) history.back(); else zavriWeb(); return; }
  if (e.origin !== location.origin || !e.data || e.data.banger !== 'ucet') return;
  try { const u = new URL(e.data.href); const k = u.searchParams.get('koupit'); if (k && /^[a-z_]{2,30}$/.test(k)) sessionStorage.setItem('koupit', k); const z = u.searchParams.get('zapas'); if (z && /^[a-z0-9-]{5,80}$/.test(z)) st.cil = z; } catch (x) { }
  if (history.state && history.state.webv) history.back(); else zavriWeb();
  setTimeout(() => { prepni('ucet'); zkusKoupit(); }, 60);
});

// ---------- přepínání obrazovek ----------

function prepni(v) {
  for (const k of ['zapasy', 'vysledky', 'asistent', 'ucet']) $('#v-' + k).hidden = k !== v;
  if (v === 'ucet') requestAnimationFrame(() => { const z = $('#ucZk .zk'), zs = $('#ucZkS'); if (z && zs && !zs.hidden && z.classList.contains('zk-posl') && zs === $('#prihlasen').firstElementChild) vejdiZk(z); });   // app-v5.6
  if (v === 'vysledky') nactiVysledky();   // app-v0.61: Výsledky přímo v appce (dřív odkaz ven na web)
  document.querySelectorAll('.menu [data-view], .tabbar [data-view]').forEach((a) => a.classList.toggle('on', a.dataset.view === v));
  if (location.hash !== '#' + v) history.replaceState(null, '', location.pathname + location.search + '#' + v);
  window.scrollTo(0, 0);
  if (v === 'zapasy' && st.cil) setTimeout(ukazCil, 50);
}
function nastavMenu() {
  document.querySelectorAll('[data-view]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    if (!$('#v-' + a.dataset.view).hidden && window.scrollY > 0) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }   // app-v0.40: klepnutí na otevřenou záložku = nahoru
    prepni(a.dataset.view);
  }));
  const h = location.hash.slice(1);
  const q = new URLSearchParams(location.search).get('zapas');   // odkaz z veřejné stránky: /app/?zapas=<slug>#goly
  if (q && /^[a-z0-9-]{5,80}$/.test(q)) { st.cil = q; if (h === 'goly' || h === 'strelci') st.golyCil = q; if (h === 'brankari') st.hlidatCil = q; }
  prepni(h === 'ucet' || h === 'vysledky' ? h : 'zapasy');   // app-v0.17: asistent skrytý, dokud nebude klíč k AI
}

// ---------- start ----------

document.addEventListener('DOMContentLoaded', async () => {
  nastavMenu(); nastavLogin(); nastavAsistent(); nastavRezim('register');
  await Promise.all([nactiZapasy(), nactiMe(), nactiProdukty()]);
  await nactiBaliky();
  if (new URLSearchParams(location.search).has('platba')) {   // návrat z GoPay: rovnou na zápas, u kterého člověk kupoval
    const dekuj = 'Děkujeme. Platbu ověřujeme u GoPay, tipy se odemknou do minuty.';
    if (st.zvyrazni || st.cil) $('#stav').textContent = dekuj; else { prepni('ucet'); $('#plat-info').textContent = dekuj; }
    for (const ms of [3000, 8000, 20000]) setTimeout(async () => { await nactiMe(); await nactiBaliky(); }, ms);
  }
  if (st.golyCil && !st.ja) {   // app-v0.21: z webu „Odemknout góly“ bez účtu → rovnou registrace s jasným důvodem
    const z = (st.data?.zapasy || []).find((x) => x.slug === st.golyCil);
    prepni('ucet'); nastavRezim('register');
    if (z) { const p = $('#loginUvod'); p.hidden = false; p.textContent = `Založ si účet zdarma a hned uvidíš, kdo nejspíš dá gól v zápase ${z.awayShort} – ${z.homeShort}. Střelce a góly máš na ${vecery(st.uvitaci || 3)} zdarma, bez karty.`; }
  } else if (st.golyCil) { st.cil = st.golyCil; prepni('zapasy'); }
  if (st.hlidatCil) {   // app-v0.23: z webu „Dát mi vědět“ – bez účtu registrace s důvodem, s účtem rovnou k zápasu s tlačítkem
    const z = (st.data?.zapasy || []).find((x) => x.slug === st.hlidatCil);
    if (!st.ja && z) { prepni('ucet'); nastavRezim('register'); const p = $('#loginUvod'); p.hidden = false; p.textContent = st.emailyVyp ? `Založ si účet zdarma – 3 dny uvidíš u zápasu ${z.awayShort} – ${z.homeShort} tip, rozbor i brankáře.` : `Založ si účet zdarma a pošleme ti e-mail, jakmile budou u zápasu ${z.awayShort} – ${z.homeShort} potvrzení brankáři.`; }   // app-v5.10
    else if (z) { st.cil = z.slug; prepni('zapasy'); kresli(); }
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('../app/sw.js').catch(() => {});
  setInterval(async () => { await nactiZapasy(); }, 5 * 60 * 1000);   // data se mění po každém běhu modelu
});
