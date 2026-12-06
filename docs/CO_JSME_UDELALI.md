# BANGER – co udělal Lukáš Anděl (se Claudem)

Stav k 6. 12. 2026. Záznam pro Lukáše a Petra. Nové věci se připisují s datem.

## K čemu je tento záznam

Záznam shrnuje, co na projektu BANGER udělal Lukáš Anděl (Slávek) spolu s Claudem.

- Vše se děje v Lukášově repu **andellukas/banger-nhl** pod značkou AxisLab Systems. Do Petrova repa a Supabase Lukáš jen nahlíží, nic tam nemění.
- Lukášova verze modelu se jmenuje **CORE 4.3 SE** (Slávek edition); Petrův CORE 4.3 zůstává jeho.
- Každá změna má vlastní číslo verze a commit podepsaný „Lukáš Anděl“, takže jde dohledat i vrátit.

## 4. 12. 2026 – vlastní spolehlivá verze appky

Lukáš založil vlastní repo a rozjel v něm BANGER NHL LIVE se stejným vzhledem jako u Petra, ale se spolehlivým během dat.

| Co | Výsledek |
| --- | --- |
| Refaktor BANGER NHL LIVE | funkční CORE 4.3 a spolehlivá data |
| Nepřetržitá aktualizace | běh dokola místo nespolehlivého časovače GitHubu |
| Brankáři | doplněný parser, zachovaný stav „Confirmed“ z RotoWire, zastaralé stavy se ignorují |
| Nasazení webu | druhý pokus při chybě GitHubu, web vrácen přesně do podoby jako u Petra |
| Factor Lab | funkční výzkum faktorů s přepočtem po změně kódu |
| PRO-CHATGPT.md | vysvětlení nové verze pro AI asistenty i laiky |

## 6. 12. 2026 – model CORE 4.3 SE a zpětné testy

Nejlepší kandidát je v2.5 se silou sestavy: 59,9 % trefených vítězů na 8 828 zápasech od 2019, lepší než v2 v 7 z 8 sezón. Sázkovky jsou zatím o kousek přesnější (60,7 %).

| Verze | Co přidala | Výsledek na 8 828 zápasech |
| --- | --- | --- |
| backtest-v1 | historie NHL, CORE 4.3 SE v1.0, Elo, srovnání s kurzy | v1.0 57,5 % |
| backtest-v2 | vlastní xG ze všech střel, síla týmů z xG, brankář GSAx | v2 59,4 % (log-loss 0,662) |
| v2.1 | predikce po zápasech (srovnání s Petrovým archivem) | na Petrových 148 zápasech v2 57,4 %, CORE 4.2 62,2 % (rozdíl v mezích náhody) |
| v2.2 | forma na 5 zápasů, aktuální výhoda domácích | bez zlepšení |
| v2.3 | párování herních stylů (Petrův dotaz) | bez zlepšení |
| v2.4 | kurzy sázkovek k 8 825 zápasům (ESPN, Caesars, ESPN BET) | trh 60,7 %, log-loss 0,659 |
| **v2.5** | **síla sestavy: kdo opravdu nastoupí, hodnota hráče z xG** | **59,9 %, log-loss 0,661** |
| v2.6 | odehrané minuty útočníků a obránců | stejné jako v2.5 |

Další kroky téhož dne: Supabase účet přes GitHub, přijetí Petrovy pozvánky, export jeho archivu (255 zápasů) a porovnání zápas po zápase.

## 6. 12. 2026 – stínové živé tipy

Od 6. 12. si model v2.5 sám ukládá tipy dopředu, s časem a kurzem, takže úspěšnost půjde doložit naostro.

- **shadow-v1.0:** každé 2 hodiny tipy v2 a v2.5 na dnešní a zítřejší zápasy, se sestavami z NHL.com, brankáři z RotoWire a kurzem z ESPN; ukládá se na větev shadow-data, nic se nepřepisuje; po zápase se doplní výsledek a zisk.
- **shadow-v1.1:** v herním okně přepočet každých 15 minut (potvrzený brankář, změna sestavy).
- **Týdenní vyhodnocení:** každou neděli ve 20:33 shrnutí pro Lukáše a jednoduchá zpráva Petrovi; první 13. 12. 2026.
- Živou appku ani Petrův projekt to nemění.

## 6. 12. 2026 – byznys a rešerše

Lukášovy nápady na prodej a vzor z jeho webů jsou sepsané v [BANGER_napady_a_byznys.md](BANGER_napady_a_byznys.md).

- Předplatné s bonusovými kredity každý měsíc, kredity na sady tipů, AI asistent jen pro předplatitele.
- Web postavený tak, aby BANGER doporučovaly AI vyhledávače a chatboti (SEO, AEO, GEO), skryté soubory, napojení na Google, Bing a Seznam.
- Rozbor Lukášova ekosystému (vyskovepraceandel.cz, sluzbyhorolezcu.cz, vyskove-prace-skoleni.cz s VERTIQ) a srovnání s konkurencí výškových prací.
- První kolo rešerše konkurence BANGERu: nhltipy.cz, slyx.cz, statsniper.com, tomtomtipy.cz, ruik.cz.

## Kde najít důkazy

| Co | Kde |
| --- | --- |
| Kód a commity Lukáše Anděla | větev main (38 commitů do 6. 12. 2026) |
| Výsledky zpětných testů | větev backtest-results, SUMMARY.md a runs/ |
| Živé stínové tipy | větev shadow-data, data/shadow/ |
| Nápady a plán prodeje | docs/BANGER_napady_a_byznys.md |
