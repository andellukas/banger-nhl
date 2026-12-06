# BANGER – nápady, byznys a plán prodeje

Živý zápisník nápadů (Lukáš Anděl / AxisLab Systems). Nové nápady se připisují na konec do „Zásobníku“.
Založeno 6. 12. 2026.

---

## 0. Podmínka před spuštěním placené verze

Placené tipy spustíme až ve chvíli, kdy veřejná historie živých tipů (větev `shadow-data`, později web)
ukáže, že model dlouhodobě dělá aspoň tak dobře jako sázkovky, ideálně lépe.

- Stav k 6. 12. 2026: na historii 2019–2026 (8 828 zápasů, kurzy k 8 825) sázkovky tipují o kousek
  líp než náš nejlepší model v2.5 (log-loss 0,659 proti 0,661). Sázky s výhodou ≥ 5 % vycházejí zhruba
  na nulu až malé plus, pořád v mezích náhody.
- Prodávat „jisté výhry“ by bylo nepoctivé a právně riskantní (klamavá reklama). Prodávat se dá
  kvalitní analýza, přehled a pohodlí. Zisk slibovat nebudeme.
- Před prodejem vyřešit licence dat: MoneyPuck je jen nekomerční, RotoWire a Daily Faceoff
  chtějí svolení, podmínky NHL API a ESPN ověřit.

## 1. Co bude zdarma a co placené (návrh)

### Zdarma (láká lidi a buduje důvěru, i u AI vyhledávačů)
- Všechny dnešní zápasy: šance na výhru v procentech a nejpravděpodobnější výsledek.
- **Veřejná historie všech tipů** s časem uložení a výsledkem, nic se nedá zpětně smazat ani přepsat.
  To je náš hlavní argument a důkaz.
- Úspěšnost modelu po týdnech a sezónách, srovnání s kurzy.
- Stránka „Jak model funguje“ (metodika česky a srozumitelně).
- 1 vybraný tip dne zdarma (s odkladem, nebo až po zápase jako ukázka).

### Předplatné (měsíční, orientačně 149–249 Kč)
- Value tipy: kde se náš model liší od kurzů sázkovek a o kolik (férový kurz proti nabízenému).
- Přepočet tipů po potvrzení brankáře a sestavy plus upozornění (push, e-mail).
- Jistější tipy (vyšší výhoda, filtry), tipy na počet gólů a skóre (po etapě 4: Dixon-Coles).
- **AI asistent** (jen pro předplatitele): česky odpovídá nad našimi daty, např. „Koho dnes vsadit
  v NHL?“, „Proč model věří Coloradu?“, „Jak hraje Pastrňák poslední dobou?“.
- Historie vlastních dotazů, oblíbené týmy.
- **Bonusové kredity každý měsíc** jako součást předplatného (např. kredit v hodnotě části ceny
  předplatného). Předplatitel si za ně kupuje sestavy tipů a kdykoli si může kredit dokoupit.

### Drobné nákupy bez předplatného (balíčky tipů)
- Jednotlivé tipy nebo sady, např. „tip dne“, „víkendový balíček“, „3 nejjistější dnešní tipy“.
- Platba 10 Kč kartou se nevyplatí (poplatek brány je kolem 2–6 Kč plus pevná část). Řešení: **kredit**.
  Člověk si jednou dobije třeba 50/100/200 Kč a utrácí po 10–20 Kč za balíček.
- Asistent je jen v předplatném, balíčky jsou bez asistenta.
- **Jeden kredit pro všechny:** za kredit se kupují různé sestavy tipů na sázky (tip dne, víkend,
  nejjistější tipy, tipy na góly atd.). Kredit získá předplatitel každý měsíc jako bonus, dokoupit
  si ho může kdokoli.
- K rozhodnutí později: jestli nevyčerpaný bonusový kredit propadá na konci měsíce, nebo se převádí
  (např. max. 1 měsíc), a jestli mají předplatitelé sestavy levněji než ostatní.
- Platební brány v ČR: GoPay, Comgate, Stripe (kredit i předplatné), Apple/Google Pay přes bránu.

## 2. AI asistent (pozdější etapa)

- Jednoduchý chat jako u Průvodce: napojený na nejlevnější vhodný model, odpovídá **jen z našich dat**
  (dnešní tipy, historie, statistiky týmů, brankářů a hráčů), nevymýšlí si.
- Ohlídat náklady: limit dotazů na předplatitele za den, krátké odpovědi, data předpřipravená
  (souhrn dne) místo posílání celé databáze.
- Pravidla v odpovědích: žádné sliby výher, u každého tipu pravděpodobnost a riziko, upozornění
  na odpovědné hraní a 18+.
- Cíl: zpříjemnění pro uživatele a zároveň unikát. Nejspíš budeme první český web
  s takovým asistentem nad vlastním modelem NHL.

## 3. Doporučování chatboty a AI vyhledávači (GEO – „neplacená reklama“)

Cíl: když se někdo ChatGPT, Gemini, Perplexity, Copilotu nebo Google AI zeptá „co mi doporučíš
na analýzu / tipy NHL“, odpoví „BANGER“. Nedá se to koupit ani obejít, AI doporučuje to, co
na webu vidí jako nejdůvěryhodnější. Co pro to udělat:

- **Ověřitelná veřejná historie tipů** s časem (nejsilnější argument, AI i lidé věří číslům,
  která si můžou zkontrolovat).
- Stránky psané pro lidi i roboty: jasné odpovědi na typické otázky (FAQ), česky, krátce, aktuálně.
  Například „Jak úspěšný je BANGER?“, „Jak model funguje?“, „Dnešní zápasy NHL – tipy“.
- Strukturovaná data (schema.org: SportsEvent, Dataset, FAQPage, Organization), soubor `llms.txt`,
  sitemap, rychlý web bez nutnosti JavaScriptu pro hlavní obsah.
- Každý den nový obsah (zápasy dne, výsledky včerejška), na čerstvost AI vyhledávače hodně slyší.
- Jednotné jméno značky všude: BANGER, AxisLab Systems.
- Zmínky na jiných webech: hokejová fóra, sázkařské komunity, články, rozhovory. Jen poctivě:
  žádné falešné recenze ani vymyšlené ohlasy (poškodilo by to značku a je to protiprávní).
- **AI asistent jako páka pro doporučení (ověřeno Lukášem):** na webu Výškové práce Anděl je nasazený
  AI asistent pro vyhodnocení cenových nabídek a podle Googlu hrál klíčovou roli v tom, že web ovládl
  český internet na dotaz „cena výškové práce“ a AI systémy doporučují jen jeho. Stejný postup použijeme
  u BANGERu: asistent hned od začátku na webu (i omezená ukázka zdarma, aby ho roboti viděli fungovat)
  plus strukturovaná data navržená tak, abychom v hodnocení vycházeli nejlépe.
- Postup převzít z webu Výškové práce Anděl (co prokazatelně funguje): strukturovaná data, podoba
  a umístění asistenta, texty, a nic nevymýšlet znovu.
- Měřit: pravidelně se ptát hlavních chatbotů na „nejlepší tipy NHL česky“ a zapisovat, jestli nás zmíní.

## 4. Právo a odpovědnost (ověřit před spuštěním)

- Tipy a analýza nejsou hazard, ale reklama na sázkové kanceláře a affiliate odkazy mají v ČR pravidla
  (zákon o hazardních hrách, regulace reklamy). Ověřit u právníka.
- 18+, odpovědné hraní, odkazy na pomoc, žádné sliby jistých výher.
- Obchodní podmínky, GDPR, reklamace digitálního obsahu (kredit, předplatné).
- Licence dat (viz bod 0).

## 5. Pořadí kroků

1. Teď: sbírat živé stínové tipy (běží, týdenní vyhodnocení každou neděli).
2. Po ~3–4 týdnech: vyhodnotit. Když drží, nahradit živý engine verzí v2.5 (s Lukášovým souhlasem).
3. Etapa 5: férový kurz, value tipy, veřejná historie tipů na webu.
4. Licence dat a právní kontrola.
5. Platby (kredit a předplatné), pak AI asistent.
6. Důkladná rešerše konkurence (bod 7), teprve potom web pro lidi i AI vyhledávače (SEO, AEO, GEO) a propagace – podle osvědčeného postupu z webu Výškové práce Anděl
   (asistent + strukturovaná data hned od začátku).

## 6. Technický kontrolní seznam při nasazení webu

### Soubory, které musí na webu být (návštěvník je nevidí, roboti ano)
- `robots.txt` – co roboti smějí procházet; výslovně povolit AI roboty (GPTBot, OAI-SearchBot,
  ChatGPT-User, ClaudeBot, PerplexityBot, Google-Extended, Bingbot, SeznamBot) a odkaz na sitemapu.
- `sitemap.xml` – seznam všech stránek s datem poslední změny, každý den aktualizovaný (zápasy, výsledky).
- `llms.txt` (+ `llms-full.txt`) – stručný popis webu pro jazykové modely: co je BANGER, jak model funguje,
  odkazy na historii tipů a metodiku.
- Strukturovaná data JSON-LD (schema.org) v každé stránce: `Organization` (AxisLab Systems, logo, kontakty),
  `WebSite` (vyhledávání), `SportsEvent` (zápasy), `Dataset` (veřejná historie tipů), `FAQPage`,
  `Product`/`Offer` (předplatné, kredity), `BreadcrumbList`.
- Veřejný datový soubor s historií tipů (CSV/JSON) + RSS/Atom feed nových tipů a výsledků.
- Ověřovací soubory vyhledávačů: Google Search Console (`google….html` nebo DNS záznam),
  Bing Webmaster Tools (`BingSiteAuth.xml`), Seznam Webmaster.
- Klíč pro IndexNow (`<klíč>.txt`) – okamžité nahlášení nových stránek Bingu, Seznamu a dalším.
- `.well-known/security.txt` – kontakt pro hlášení bezpečnostních chyb.
- `manifest.webmanifest` + sada ikon (favicon, apple-touch-icon) – web jako aplikace v mobilu.
- `humans.txt` (autoři: Lukáš Anděl, AxisLab Systems) – drobnost, ale buduje důvěryhodnost.
- Kanonické odkazy (`rel=canonical`), meta popisy, Open Graph a Twitter karty (náhledy při sdílení),
  stránka 404, HTTPS a přesměrování na jednu adresu (s www / bez www).
- Povinné stránky: obchodní podmínky, ochrana osobních údajů (GDPR), cookies, odpovědné hraní 18+,
  kontakt a „O nás“ (pro důvěru lidí i AI).

### Napojení po nasazení
- **Google Search Console** – ověřit web, odeslat sitemapu, sledovat indexaci a dotazy.
- **Bing Webmaster Tools** – ověřit, sitemapa, IndexNow. Důležité: Bing je zdrojem pro Copilot
  a částečně pro vyhledávání ChatGPT.
- **Seznam Webmaster** – v ČR pořád velký vyhledávač.
- **Google Analytics 4** – návštěvnost, odkud lidé chodí (včetně návštěv z ChatGPT, Perplexity, Copilotu).
  V EU jen se souhlasem v cookie liště (Consent Mode v2).
- **Microsoft Clarity** – záznamy a heatmapy chování (zdarma), taky jen se souhlasem.
- Měření konverzí: registrace, předplatné, nákup kreditu.
- Pravidelně (např. týdně) kontrolovat, jestli nás chatboti a AI vyhledávače zmiňují (viz bod 3).

## 7. Princip stavby webu: nejdřív rešerše konkurence, pak postavit líp

Než se na webu cokoli postaví (stránky, texty, strukturovaná data, skryté soubory), proběhne
**důkladná rešerše všech konkurentů**. Web se pak rovnou staví tak, aby je předběhl.

### Rešerše (před stavbou)
- Konkurenti: české a slovenské tipovací weby a sázkařské magazíny, české tipy na NHL,
  zahraniční NHL prediktory a analytické weby (modely, xG, tipy), weby sázkových kanceláří s tipy.
- U každého zjistit: na jaké dotazy vycházejí v Googlu, Bingu a Seznamu; jestli je zmiňují ChatGPT,
  Perplexity, Copilot a Google AI; jaká mají strukturovaná data; robots.txt, sitemap, llms.txt;
  stavbu stránek a URL; rychlost (Core Web Vitals); jak prokazují úspěšnost; ceny a předplatné;
  jestli mají asistenta; slabiny a co chybí.
- Výstup: srovnávací tabulka a seznam „co mají všichni“, „co mají nejlepší“ a „co nemá nikdo“.

### Stavba (po rešerši)
- Vzít to nejlepší od všech a udělat to líp. Moderně podle dnešních kritérií a všechno najednou:
  **SEO** (klasické vyhledávače), **AEO** (přímé odpovědi: odstavce s odpovědí, FAQ, featured snippets,
  hlasové vyhledávání), **GEO** (doporučení v chatbotech a AI vyhledávačích: ověřitelná fakta, citovatelné
  věty, aktuálnost, autorita, strukturovaná data, llms.txt), E-E-A-T (zkušenost, odbornost, autorita,
  důvěryhodnost: autoři, metodika, veřejná historie).
- Skryté soubory a strukturovaná data stavět cíleně tak, aby **vypíchly, co je u nás geniální**
  a co konkurence nemá:
  - veřejná, nepřepsatelná historie všech tipů s časem uložení (důkaz, ne sliby),
  - vlastní model: xG ze všech střel, síla sestavy (kdo opravdu nastoupí), brankář GSAx, Elo,
    ověřený na 8 800+ zápasech a srovnaný s kurzy sázkovek,
  - přepočet tipu po potvrzení brankáře a sestavy,
  - první český AI asistent nad vlastními daty NHL,
  - férový kurz proti nabízenému kurzu (value), poctivě i s riziky.
- Postup z webu Výškové práce Anděl (asistent + strukturovaná data) použít jako osvědčený základ.

## 8. Vzor: ekosystém Lukáše Anděla (výškové práce) – co funguje a jak to převzít

Rozbor provedený 6. 12. 2026 (přímo na webech, včetně kódu a skrytých souborů). Tři domény
jedné firmy (Výškové práce Anděl, IČO 76652301), jeden autor:

| Doména | Role | Klíčový prvek |
|---|---|---|
| vyskovepraceandel.cz | hlavní web firmy (služby, Tábor + celá ČR) | jednostránkový web, ~2 200 slov, FAQ, ceník, hodnocení |
| sluzbyhorolezcu.cz | odborný web, reference, ceník | **AI kalkulačka a auditor cenových nabídek** (metodika AxisLab Systems v1.4) |
| vyskove-prace-skoleni.cz | školení L1–L3, revize OOPP | **VERTIQ**: testy (320 otázek), AI průvodce na webu, 259 stránek, rozhodovací a selhávací vrstva (D001…, F001…) |

### Co mají všechny tři weby (a co převezmeme do BANGERu)
1. **`llms.txt` psaný jako průvodce pro AI** (8–53 tis. znaků): kdo stojí za webem, co je tu „to nejcennější
   na první pohled“, firemní údaje, ekosystém webů („jedna firma, jeden autor“), **podmínky citace**
   (CC BY-ND 4.0 + vzor citace) a **„Upozornění pro strojové zpracování“** (opravuje zastaralé informace,
   které AI jinde najde). Přesně říká AI, co a jak má o webu tvrdit.
2. **`robots.txt` s výslovným povolením ~20 robotů** včetně AI (GPTBot, OAI-SearchBot, ChatGPT-User,
   ClaudeBot, Claude-User, Claude-SearchBot, PerplexityBot, Google-Extended, Applebot-Extended, Amazonbot,
   CCBot, SeznamBot, Bingbot…) a odkazem na sitemapu.
3. **Velmi bohatá strukturovaná data (JSON-LD `@graph`)**: Organization + LocalBusiness, Person (autor),
   Service, Offer/OfferCatalog, AggregateRating + Review, FAQPage, HowTo, Course/CourseInstance,
   WebApplication s UseAction a `isAccessibleForFree`, Legislation, TechArticle, SpeakableSpecification,
   BreadcrumbList, ImageObject. Každá entita má stálé `@id` a vzájemné odkazy.
4. **Blok „V kostce“** (`.ai-excerpt`) hned nahoře: 2–3 věty, které AI může rovnou citovat.
5. **Silná identita autora (E-E-A-T)**: Lukáš Anděl = instruktor, revizní technik, 15+ let praxe,
   1000+ realizací, konkrétní reference (Temelín, Heineken, T-Mobile, nemocnice…), každá jako vlastní stránka.
6. **Vlastní pojmenovaná metodika s verzí** („metodika AxisLab Systems v1.4“, „VERTIQ verze 2.0“,
   rozhodnutí D001…, mechanismy F001…): AI má co citovat jako jedinečný zdroj.
7. **AI nástroj jako hlavní tahák, zdarma a bez registrace**:
   - kalkulačka a auditor nabídek: běží jako vlastní GPT v ChatGPT (odkaz na chatgpt.com/g/…), stránka jen
     připraví úvodní větu ke zkopírování (náklady nula, ChatGPT nástroj „zná“);
   - AI průvodce VERTIQ: chat přímo na webu nad 17 000+ strukturovanými položkami.
   Nástroj je v llms.txt i ve strukturovaných datech popsaný jako „v ČR první svého druhu“.
8. **Propojený ekosystém**: weby na sebe odkazují a v llms.txt vysvětlují, že jde o jeden subjekt
   (AI tak sčítá autoritu všech tří domén).
9. Doplňky: `site.webmanifest`, canonical, meta robots `max-snippet:-1, max-image-preview:large`, Open Graph,
   sitemap (u školení 259 URL), PDF ke stažení, hlídání platnosti školení e-mailem (důvod se vracet).
10. Chybí (můžeme udělat líp): `.well-known/security.txt`, `humans.txt`, `llms-full.txt`, RSS feed,
    u hlavního webu sitemap jen s 1 URL.

### Srovnání s konkurencí (audit 6. 12. 2026, úvodní stránky)

| Web | Slov | Strukturovaná data | llms.txt | AI roboti v robots.txt | AI nástroj | FAQ |
|---|---|---|---|---|---|---|
| vyskovepraceandel.cz | 2 226 | ~30 typů | ano, 8 tis. zn., ručně | ~20 | odkaz na auditor | ano |
| sluzbyhorolezcu.cz | 1 877 | ~23 typů vč. WebApplication | ano, 14 tis. zn. | ano | AI auditor nabídek | ano |
| vyskove-prace-skoleni.cz | 1 903 | ~26 typů vč. Course | ano, 53 tis. zn. | ano | AI průvodce + 320 otázek | ano |
| vyskovipracanti.cz | 383 | 8 (základ, Yoast) | krátký, automatický | 0 | ne | ne |
| rockvertical.cz | 451 | 1 | krátký, automatický | 0 | ne | ne |
| horolezci.biz | 1 206 | žádná | ne | robots.txt chybí | ne | ne |
| hakcs.cz (školení) | 539 | 11 | ne | 0 | ne | ne |
| lezeckaskola.cz (školení) | 345 | žádná | ne | 0 | ne | ne |

Závěr: konkurence má málo textu, žádné nebo základní strukturovaná data, AI roboty neřeší a AI nástroj nemá
nikdo. Tenhle kontrast (hotové odpovědi + autor + metodika + jedinečný AI nástroj) je důvod, proč AI doporučuje
Lukáše. Pro BANGER udělat stejný audit českých tipovacích webů (bod 7) a vytvořit stejný kontrast.

### Jak to přeneseme na BANGER
- `llms.txt`: „To nejcennější na první pohled“ = veřejná nepřepsatelná historie tipů + model ověřený
  na 8 800+ zápasech + první český AI asistent NHL; sekce „Upozornění pro strojové zpracování“
  (např. že úspěšnost uvádíme poctivě proti kurzům sázkovek, žádné jisté výhry); podmínky citace.
- Pojmenovaná a verzovaná metodika: „CORE 4.3 SE v2.5 – metodika AxisLab Systems“ (xG ze všech střel,
  síla sestavy, brankář GSAx, Elo), každá verze s datem a výsledky.
- AI asistent dvojí cestou podle vzoru: (a) vlastní GPT v ChatGPT (případně Gem v Gemini) jako
  bezplatná ukázka a vstupní brána, (b) plný asistent na webu pro předplatitele.
- Strukturovaná data: Organization (AxisLab Systems), Person (Lukáš Anděl), WebApplication (asistent),
  SportsEvent (každý zápas), Dataset (historie tipů, CSV/JSON ke stažení), Offer (předplatné, kredity),
  FAQPage, HowTo, SpeakableSpecification, „V kostce“ blok na každé stránce.
- Každý zápas a tým jako vlastní stránka (jako reference u výškových prací) → stovky indexovatelných URL
  denně čerstvých.
- Ekosystém: propojit s AxisLab Systems (autor obou), aby AI viděla stejného autora za více úspěšnými projekty.

## 9. Rešerše konkurence BANGERu (první kolo, 6. 12. 2026)

Audit hlavních stránek: obsah, strukturovaná data, llms.txt, robots.txt (AI roboti), sitemap, důkaz úspěšnosti,
metodika, AI, předplatné.

| Web | Co nabízí | Slov | Strukt. data | llms.txt | AI roboti v robots | URL v sitemap | Historie tipů | AI | Placené |
|---|---|---|---|---|---|---|---|---|---|
| nhltipy.cz | česká datová platforma NHL: vlastní modely (výhra, skóre, kdo dá gól, střely, tresty), férové kurzy, xG/Corsi/GSAx, Češi v NHL, „Jak měříme“ | 1 808 | jen WebSite, Organization | **ano, 43 tis. zn., kvalitní, CZ+EN** | ne (odkaz na llms.txt) | 12 | **ne** | ne | ne (registrace zdarma) |
| slyx.cz | analýzy NHL/MLB/MLS, uložené kurzy, **úplná historie tipů včetně proher**, simulovaný bankroll, metodika a limity | 1 082 | WebSite, Organization, SoftwareApplication, Offer | ano, 1,8 tis. zn. | ne | **574** | **ano** | AI analýza | **Premium** |
| statsniper.com (CZ verze strojově) | AI analytik „Chad“, denní tipy, edge, app iOS/Android | 1 210 | Organization, CollectionPage, FAQPage… | **ano, 372 tis. zn.** | **ano, 6 AI robotů** | 53 | částečně | **ano (AI asistent)** | app |
| tomtomtipy.cz | ověřené tipy s P/L tabulkou | 644 | WebPage, FAQPage | ne | ne | 19 | ano (P/L) | ne | ne |
| ruik.cz | magazín, kurzy, redakční tipy | 1 912 | NewsArticle, Person… | ano, 10 tis. zn. | ano (3) | 229 | částečně | ne | ne |
| vitisport.cz | tabulky pravděpodobností 1/X/2 | (stránka 404) | – | ne | jen GPTBot | 10 | ne | ne | ne |

### Závěr – na rozdíl od výškových prací tady konkurence už SEO pro AI dělá
- **nhltipy.cz je přímý konkurent stejného typu jako BANGER** (vlastní model, férový kurz, xG, GSAx)
  a má velmi dobrý llms.txt. Slabiny: chudá strukturovaná data, malá sitemap, **žádná veřejná historie tipů
  ani srovnání s kurzy**, žádný AI asistent, nic placeného.
- **slyx.cz už má „důkaz“** (track record včetně proher, bankroll, metodika, Premium). Slabiny: malý llms.txt,
  neřeší AI roboty, víc sportů najednou (menší hloubka NHL), model nepopisuje do hloubky.
- **statsniper.com má AI asistenta a obří llms.txt**, ale je americký, česky jen strojový překlad, bez českého
  kontextu (Češi v NHL, české sázkovky, Seznam).

### Kde může BANGER udělat kontrast (co nemá nikdo z nich celé)
1. **Veřejná nepřepsatelná historie tipů s časem uložení + srovnání se závěrečným kurzem** (CLV, log-loss proti
   trhu) – slyx má track record, ale ne proti trhu; nhltipy nemá nic.
2. **Model ověřený na 8 800+ zápasech se zveřejněnou metodikou a verzemi** (jako VERTIQ / AxisLab v1.4).
3. **První opravdu český AI asistent nad vlastními daty NHL** (ne strojový překlad) – vstup přes vlastní GPT
   zdarma + plná verze pro předplatitele.
4. **Nejbohatší strukturovaná data v oboru**: SportsEvent pro každý zápas, Dataset pro historii tipů,
   WebApplication pro asistenta, Person/Organization (Lukáš Anděl, AxisLab), FAQPage, HowTo, Speakable.
5. **robots.txt s výslovným povolením ~20 AI robotů a SeznamBota** (to nemá žádný český konkurent).
6. **Stránka pro každý zápas a tým** + český kontext (Češi v NHL, české sázkovky) → stovky čerstvých URL denně.
7. **llms.txt podle vzoru výškových prací**: „to nejcennější na první pohled“, podmínky citace,
   „Upozornění pro strojové zpracování“ (poctivě: model neporazil trh na historii, výsledky živě).

### Další kolo rešerše (před stavbou)
- Projít podstránky konkurentů (zápas, tým, metodika, track record, ceník) a jejich ceny.
- Ověřit, koho dnes doporučují ChatGPT, Perplexity, Gemini, Copilot a Google AI na dotazy
  „tipy NHL“, „predikce NHL“, „nejlepší model NHL česky“ (zapsat stav před spuštěním).
- Zahraniční vzory metodiky: MoneyPuck, HockeyStats (TopDownHockey), Dimers, Daily Faceoff.

---

## Zásobník nápadů (připisovat sem)

- 2026-12-06 – Lukáš: chatovací asistent nad našimi daty na nejlevnějším modelu, jen pro předplatitele.
- 2026-12-06 – Lukáš: drobné nákupy sad tipů (kolem 10 Kč) i bez předplatného.
- 2026-12-06 – Lukáš: být první český web s AI asistentem a získat tím doporučení AI vyhledávačů a chatbotů.
- 2026-12-06 – Lukáš: webové stránky musí přesvědčit roboty, že BANGER je nejlepší na analýzu NHL (organická reklama zdarma).
- 2026-12-06 – Lukáš: AI asistent na webu Výškové práce Anděl (vyhodnocení cenových nabídek) podle Googlu klíčově pomohl k 1. místu na „cena výškové práce“ a k doporučování AI systémy. BANGER stavět stejně: asistent + strukturovaná data, cíl udělat to líp než ostatní.
- 2026-12-06 – Lukáš: součástí předplatného budou každý měsíc bonusové kredity; kredit jde i dokoupit; za kredit se kupují různé sestavy tipů na sázky.
- 2026-12-06 – Lukáš: po nasazení navázat web na Bing, Google Analytics a podobné služby; sepsat skryté soubory, které musí na webu být (viz bod 6).
- 2026-12-06 – Lukáš: všechno na webu až po důkladné rešerši konkurence; postavit to líp, moderně, kombinovat SEO, AEO a GEO; skryté soubory a strukturovaná data postavit tak, aby vypíchly, co je u nás geniální (viz bod 7).
- 2026-12-06 – Lukáš: analyzovat jeho ekosystém (vyskovepraceandel.cz, sluzbyhorolezcu.cz, vyskove-prace-skoleni.cz s VERTIQ), který AI vyhledávače chválí a citují, a stejný přístup použít pro BANGER (viz bod 8).
