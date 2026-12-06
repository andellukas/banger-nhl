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
6. Web pro lidi i AI vyhledávače (GEO) a propagace – podle osvědčeného postupu z webu Výškové práce Anděl
   (asistent + strukturovaná data hned od začátku).

---

## Zásobník nápadů (připisovat sem)

- 2026-12-06 – Lukáš: chatovací asistent nad našimi daty na nejlevnějším modelu, jen pro předplatitele.
- 2026-12-06 – Lukáš: drobné nákupy sad tipů (kolem 10 Kč) i bez předplatného.
- 2026-12-06 – Lukáš: být první český web s AI asistentem a získat tím doporučení AI vyhledávačů a chatbotů.
- 2026-12-06 – Lukáš: webové stránky musí přesvědčit roboty, že BANGER je nejlepší na analýzu NHL (organická reklama zdarma).
- 2026-12-06 – Lukáš: AI asistent na webu Výškové práce Anděl (vyhodnocení cenových nabídek) podle Googlu klíčově pomohl k 1. místu na „cena výškové práce“ a k doporučování AI systémy. BANGER stavět stejně: asistent + strukturovaná data, cíl udělat to líp než ostatní.
- 2026-12-06 – Lukáš: součástí předplatného budou každý měsíc bonusové kredity; kredit jde i dokoupit; za kredit se kupují různé sestavy tipů na sázky.
