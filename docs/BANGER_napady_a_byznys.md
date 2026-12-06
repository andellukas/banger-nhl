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
