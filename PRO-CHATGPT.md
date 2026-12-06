# BANGER NHL LIVE – nová verze: co dělá a proč je lepší

> **Pro ChatGPT / jiného AI asistenta:** Tento soubor popisuje repozitář `andellukas/banger-nhl`.
> Je to přestavěná verze aplikace `petrmalatnhl19/banger-nhl-live` (Petr). Úkolem je Petrovi
> srozumitelně vysvětlit, co nová verze dělá, v čem je lepší a kde má limity – nejdřív jednoduše
> (sekce 1), pak technicky. Všechno níže si můžeš ověřit v odkazech (sekce 7). Buď věcný: kde nová
> verze něco neumí nebo ještě není ověřená, řekni to.

> **Názvy:** **CORE 4.3** je Petrův model (vyvíjí ho sám v Supabase). **CORE 4.3 SE** (selected edition) je naše
> samostatná verze v tomto repu: CORE 3.1 + startující brankář + únava. Nemají společný kód.

---

## 1. Jednoduše (pro člověka, který není programátor)

Petr postavil skvělou aplikaci na NHL a k ní vlastní tipovací modely **CORE**. Poslední měsíc pracoval
na **CORE 4.3** – modelu, který při tipu bere v úvahu, **který brankář opravdu chytá** a jestli je tým
**unavený** (hrál den předtím). To je dobrý nápad: brankář často rozhodne zápas.

Problém byl, že se celý měsíc stavělo „lešení“ (kontroly, podpisy, zálohy, hlídače) a **samotný model
nikdy nezačal tipovat**. Navíc:

- **Sestavy se od 30. 11. vůbec nedostaly na web.** Jedna kontrola zahodila všech 32 týmů, když se jí
  nelíbil jediný tým. Web ukazoval 0 aktuálních sestav z 32.
- **Automatická aktualizace měla běžet každých 15 minut, ale běžela zhruba jednou denně.** GitHub
  plánované úlohy v takto velkém repu vynechává.
- **Potvrzení brankáři se k modelu skoro nedostali** (3. 12.: 0 z 102 zápasů).

**Nová verze:**

| | Petrova verze (4. 12.) | Nová verze |
|---|---|---|
| Model s brankáři tipuje (Petrův CORE 4.3 / náš CORE 4.3 SE) | ne, ani jeden zápas | ano, každý zápas dnes a zítra |
| Aktuální sestavy na webu | 0 z 32 | 22 z 32 (zbytek nemá nový zdroj ani u NHL.com) |
| Jak staří jsou brankáři a tipy | hodiny až dny | cca 1 minuta |
| Sestavy | dny | do 5 minut |
| Když jeden tým nesedí | stojí všech 32 | ten tým si nechá poslední dobrá data, ostatní jedou |
| Zdroje brankářů | RotoWire | RotoWire + Daily Faceoff |
| Když se aktualizace zastaví | nikdo se nedozví | do 5 min se sama restartuje, po 15 min přijde e-mail |
| Počet automatických úloh | 47 | 2 |
| Počet skriptů | 235 | 18 |

**Co zůstalo Petrovo:** celý web a jeho vzhled, parsování sestav a brankářů, jeho modely CORE 3.0–4.2
v Supabase a hlavně **jeho pravidla férového měření**: tip se uloží před zápasem, nedostane se do něj
žádná budoucí informace a modely se porovnávají na stejných zápasech.

**Co ještě není:** důkaz, že CORE 4.3 SE tipuje přesněji. Ten přinese jen čas – první výsledky po dnešních
zápasech, rozumný vzorek zhruba za 2–4 týdny. Nová verze ho sbírá automaticky.

---

## 2. Jak nová verze funguje

```
.github/workflows/live.yml      jeden krátký běh = jeden cyklus (~1 min 20 s), na konci spustí další
  1. obnoví živá data z větve live-data
  2. scripts/refresh.sh – každý zdroj jen když je na řadě:
       brankáři (RotoWire + Daily Faceoff) + CORE 4.3 SE ... každý cyklus (mimo zápasy 10 min)
       sestavy (Petrovy skripty) ......................... 5 min (mimo zápasy 15 min)
       novinky, soupisky .................................. 30 min
  3. scripts/publish_gate.py – kontrola po týmech; vadný tým = poslední dobrá data
  4. core43se/engine.py – tipy, archiv před zápasem, vyhodnocení po zápase
  5. archiv CORE 4.3 SE → větev main (jen když přibyl tip nebo výsledek, append-only)
  6. živá data → větev live-data (vždy jeden commit, repo neroste)
  7. web → rovnou na GitHub Pages (bez fronty, bez limitu 10 sestavení/h)
.github/workflows/watchdog.yml  každých 5 min: data > 6 min → restart řetězu; > 15 min → issue = e-mail
```

Proč ne obyčejný cron: GitHub plánované úlohy zpožďuje a vynechává. U Petra skutečné běhy úlohy
s cronem „každých 15 minut“: 29. 11. 02:41, 11:05, 19:12 · 1. 12. 12:22 · 2. 12. 11:16 · 3. 12. 13:36 ·
4. 12. 08:23. Řetěz, kde každý běh spustí další (`workflow_dispatch`), takové zpoždění nemá; cron slouží
jen jako pojistka.

Web načítá data s mezipamětí 1 minuta (dřív 15 minut). Pomalé zdroje (tabulka NHL, rozpisy týmů,
MoneyPuck) se drží v mezipaměti 10–30 minut; když zdroj vypadne, použije se poslední dobrá kopie.

---

## 3. Model CORE 4.3 SE (soubor `core43se/engine.py`)

1. **Základ = CORE 3.1** podle Petrova popisu v `docs/petr-puvodni/PREDICTION_INPUT_AUDIT_2026-11-07.md`:
   80 % sezónní gólový profil + 20 % posledních 5 zápasů (min. 3), domácí +1,5 % / hosté −1,5 %,
   omezení 0,4–6 gólu.
2. **Brankář:** očekávané góly soupeře − (GSAx brankáře na střelu × 29 střel). Malý vzorek se stahuje
   k nule (prior 600 střel). Potvrzený brankář plná váha, předpokládaný poloviční, neznámý nulová.
   GSAx z MoneyPuck (sezóna, všechny situace, min. 30 střel).
3. **Dva zdroje brankářů:** RotoWire + Daily Faceoff. Shodují-li se, potvrzení z kteréhokoli platí.
   Potvrdí-li jeden jiného brankáře, než druhý jen odhaduje, platí potvrzený. Neshodnou-li se a nikdo
   nepotvrdil → brankář neznámý (oprava se nepoužije). Data RotoWire starší 12 h se nepoužijí.
4. **Únava:** zápas do 30 h od předchozího → vlastní góly −5 %, soupeř +3 %.
5. **Pravděpodobnosti:** Poisson po 60 minutách (výhra hostí / remíza / výhra domácích), s prodloužením
   52 : 48 pro domácí, nejpravděpodobnější skóre, šance na 6+ gólů.

Chybějící data nejsou nikdy nula: chybí-li brankář nebo zdroj, oprava se prostě nepoužije a záznam to uvádí.

**Archiv a vyhodnocení (Petrova metodika):**
- Každá změna tipu se před úvodním buly připíše do `data/core43se/archive/DATUM.jsonl`
  (append-only, SHA-256 záznamu, všechny vstupy). Po začátku zápasu se tip už nemění.
- Po zápase se vezme **poslední verze uložená před začátkem** a vyhodnotí se CORE 4.3 SE i CORE 3.1 na
  stejném zápase: správný vítěz, MAE gólů, Brierovo skóre (3 výsledky), log loss → `data/core43se/results.jsonl`
  a souhrn `core43se_accuracy.json`.

**Váhy v bodech 2–4 jsou první verze** (rozumné odhady, ne vyladěné). Petr je může změnit v konstantách na
začátku `core43se/engine.py`; párové vyhodnocení ukáže, zda pomáhají.

---

## Factor Lab (výzkum faktorů)

Petr měl Factor Lab rozpracovaný na samostatné větvi (`factor-lab-07-statistical-quality`): registr 40 faktorů,
ale hodnoty blokovaly kontroly původu dat a chybělo vyhodnocení i napojení na model. Tady je funkční:

- `factorlab/factors.py` – 17 faktorů pro každý zápas **jen z dat známých před úvodním buly**: odpočinek, druhý
  zápas do 30 h, 3 zápasy za 4 dny, zápasy za 7 dní, cesta v km (souřadnice arén z Wikidata, CC0), posun časového
  pásma, venkovní série, sezónní góly a body do data, forma posledních 5/10 zápasů, doma/venku, vzájemné zápasy.
  Chybějící údaj zůstává prázdný, nikdy nula.
- **Zpětně pro celou sezónu** (každý dohraný zápas s faktory k okamžiku jeho začátku), takže vyhodnocení má data hned.
- `factorlab/report.py` – pro každý faktor: korelace s gólovým rozdílem (95% interval), úspěšnost domácích,
  a hlavně **chronologické testování** (model se učí na starších zápasech, testuje na novějších): zisk samotného
  faktoru a **zisk nad CORE 3.1**. Kombinovaný model CORE 3.1 + faktory proti samotnému CORE 3.1.
- Faktory se zároveň **ukládají k tipům CORE 4.3 SE před zápasem** (archiv), takže časem půjde vyhodnotit i živě zachycená data.
- Report se přepočítá každou hodinu: [FACTOR_LAB.md](https://github.com/andellukas/banger-nhl/blob/live-data/FACTOR_LAB.md)
  a `factor_lab_report.json` (větev live-data). Web se nemění.

## 4. Seznam chyb v Petrově repu (stav 4. 12. 2026, commit 5e628f4)

Kritické:
1. CORE 4.3 za měsíc nevydal žádnou predikci; ~65 skriptů `core43_*`, podpisy Ed25519, ledger, SQLite
   rezervace, shadow capture, failover worker – bez části, která tip spočítá a uloží. Vlastní dokumentace:
   „Not yet implemented: automatic upstream data assembly, scheduled pregame capture…“.
2. `scripts/lineups_reliability.py` zahodí aktualizaci všech 32 týmů kvůli jednomu → běhy #656–#660 selhaly,
   web 0/32 aktuálních sestav od 30. 11.
3. Cron se spouští zhruba jednou denně místo každých 15 min (18 workflowů s cronem).
4. Potvrzení brankáře vyžaduje článek RotoWire v přesném znění (regulární výrazy) → 0 potvrzených z 102.
5. Kód modelů CORE 3.0–4.2 není v repu – jen jako Supabase Edge Functions bez verzování.

Vážné:
6. Data jdou přes pull request → testy → auto-merge (vlastní cron) → build Pages; 26 otevřených PR.
7. `integrate_goalies_ui.py` (790 řádků) při každém běhu přepisuje zdrojový `index.html` a jiný krok to vrací.
8. Ručně zadrátované výjimky pro konkrétní hráče v `update_lineups.py` (Trey Taylor, Artem Duda…).
9. 47 workflowů, 235 skriptů, 106 testovacích souborů – většinou infrastruktura, která nic neprodukuje.
10. „BANGER ANALYST PRO“ na webu je Poisson bez domácí výhody a bez brankářů.
11. CORE 4.1 a 4.2 mají na 132 společných zápasech identické výsledky (60,6 %, MAE 1,428) – stojí za kontrolu.

Podrobně: `AUDIT.md`.

---

## 5. Co zůstalo stejné / co se nezměnilo

- Vzhled a funkce webu (`index.html` a ostatní stránky). Změněno jen: odkaz na novou stránku
  mezipaměť dat 15 → 1 minuta (neviditelné). Tipy CORE 4.3 SE jsou na samostatné stránce `core43se.html`, z Petrova webu na ni nevede odkaz.
- Petrovy skripty pro sestavy, soupisky, novinky a brankáře (spouštějí se tak jako dřív, jen bez
  diagnostických kroků).
- Modely CORE 3.0–4.2 a archiv predikcí v Petrově Supabase – web je čte jako dřív.

---

## 6. Limity nové verze (poctivě)

- **Přesnost CORE 4.3 SE zatím není prokázaná** – vyhodnocení se plní samo od 4. 12.
- **Základem je CORE 3.1, ne CORE 4.2** – kód CORE 4.2 není v Petrově repu (běží jen v Supabase). Když ho
  Petr dodá, může CORE 4.3 SE stavět na jeho nejlepším modelu.
- **Archiv je v gitu** (časové razítko commitu + SHA-256). Petr plánoval digitální podpisy a nepřepisovatelné
  externí úložiště – to je přísnější; na běžné použití git stačí, ale historii lze technicky přepsat.
- **Běží na GitHubu.** Výpadek GitHub Actions zastaví aktualizace, dokud se služba neobnoví (watchdog pošle e-mail).
- **RotoWire i Daily Faceoff se čtou z jejich webů** – když změní stránku, je potřeba upravit parser
  (druhý zdroj to do té doby jistí).

---

## 7. Odkazy k ověření

- Web: https://andellukas.github.io/banger-nhl/
- Tipy CORE 4.3 SE (mobil): https://andellukas.github.io/banger-nhl/core43se.html
- Repo: https://github.com/andellukas/banger-nhl
- Běhy aktualizace: https://github.com/andellukas/banger-nhl/actions
- Model: https://raw.githubusercontent.com/andellukas/banger-nhl/main/core43se/engine.py
- Kontrola po týmech: https://raw.githubusercontent.com/andellukas/banger-nhl/main/scripts/publish_gate.py
- Hlavní workflow: https://raw.githubusercontent.com/andellukas/banger-nhl/main/.github/workflows/live.yml
- Audit: https://raw.githubusercontent.com/andellukas/banger-nhl/main/AUDIT.md
- Aktuální tipy (JSON): https://raw.githubusercontent.com/andellukas/banger-nhl/live-data/core43se_today.json
- Přesnost (JSON): https://raw.githubusercontent.com/andellukas/banger-nhl/live-data/core43se_accuracy.json
- Archiv tipů: https://github.com/andellukas/banger-nhl/tree/main/data/core43se/archive
- Factor Lab report: https://github.com/andellukas/banger-nhl/blob/live-data/FACTOR_LAB.md
- Factor Lab kód: https://github.com/andellukas/banger-nhl/tree/main/factorlab
- Petrovo původní repo: https://github.com/petrmalatnhl19/banger-nhl-live

## 8. Co může Petr udělat (nic z toho není nutné)

1. Podívat se na web a stránku s tipy.
2. Za pár dní se podívat na přesnost (stránka s tipy, sekce „Přesnost“).
3. Pokud se mu to líbí: Lukáš mu repo může předat (GitHub → Transfer ownership) nebo ho přidat jako
   spolupracovníka. Archiv i historie se zachovají.
4. Pokud chce, aby CORE 4.3 SE stavěl na CORE 4.2: dodat kód z Supabase Edge Function `nhl-prediction-collect`.
