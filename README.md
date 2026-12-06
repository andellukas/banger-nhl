# BANGER NHL LIVE – refaktorovaná verze (větev `banger-nhl`)

Kopie aplikace [petrmalatnhl19/banger-nhl-live](https://github.com/petrmalatnhl19/banger-nhl-live) (commit 5e628f4)
zjednodušená tak, aby data chodila spolehlivě a **náš model CORE 4.3 SE skutečně tipoval**. Petrovo repo zůstalo beze změny.
Co bylo špatně a proč: [AUDIT.md](AUDIT.md). Vysvětlení pro ChatGPT / laiky: [PRO-CHATGPT.md](PRO-CHATGPT.md).

> **Názvy:** **CORE 4.3** je Petrův model (vyvíjí ho sám v Supabase). **CORE 4.3 SE** (selected edition) je naše
> samostatná verze v tomto repu: CORE 3.1 + startující brankář + únava. Nemají společný kód.

## Jak to funguje

```
.github/workflows/live.yml   jeden krátký běh = jeden cyklus (~1–1,5 min), na konci spustí další
  ├─ obnoví živá data z větve live-data
  ├─ scripts/refresh.sh   každý zdroj podle potřeby:
  │     brankáři (RotoWire + Daily Faceoff) + CORE 4.3 SE   každý cyklus (mimo zápasy 10 min)
  │     sestavy                                            5 min (mimo zápasy 15 min)
  │     novinky, soupisky                                  30 min
  ├─ scripts/publish_gate.py   vadný tým si nechá poslední dobrá data, nic neblokuje
  ├─ archiv CORE 4.3 SE → main (jen když přibyl tip nebo výsledek)
  ├─ živá data → větev live-data (vždy jeden commit, repo neroste)
  └─ web → rovnou GitHub Pages (bez fronty a bez limitu 10 sestavení/h)
.github/workflows/watchdog.yml   každých 5 min: data starší 6 min → restart, 15 min → issue = e-mail
```

Web načítá data s mezipamětí 1 minuta (dřív 15). Pomalé zdroje (tabulka NHL, rozpisy, MoneyPuck) se drží
v mezipaměti 10–30 min; když zdroj spadne, použije se poslední dobrá kopie.

| Soubor | Obsah |
|---|---|
| `core43se_today.json` | dnešní a zítřejší tipy CORE 4.3 SE i CORE 3.1 (větev live-data / web) |
| `core43se_accuracy.json` | přesnost obou modelů na stejných dohraných zápasech |
| `data/core43se/archive/DATUM.jsonl` | každá verze tipu uložená před zápasem (append-only, SHA-256, main) |
| `data/core43se/results.jsonl` | vyhodnocené zápasy (main) |
| `core43se.html` | stránka s tipy pro mobil |

## CORE 4.3 SE – model

1. **Základ = CORE 3.1** (Petrův popsaný vzorec): 80 % sezónní góly + 20 % posledních 5 zápasů, domácí +1,5 % / hosté −1,5 %, omezení 0,4–6.
2. **Brankář** (RotoWire + Daily Faceoff; když se zdroje neshodnou a nikdo nepotvrdil, brankář = neznámý): soupeřovy góly − GSAx na střelu × 29 střel, malý vzorek stažený k nule (prior 600 střel).
   Potvrzený brankář plná váha, předpokládaný poloviční, neznámý žádná.
3. **Únava:** tým hrající do 30 h od minulého zápasu −5 % gólů, soupeř +3 %.
4. Pravděpodobnosti Poisson po 60 min; prodloužení 52 : 48 pro domácí.

Váhy v bodech 2–3 jsou první verze. Rozhodne párové vyhodnocení proti CORE 3.1 – přesně podle Petrovy metodiky.

## Provoz

- Web `https://andellukas.github.io/banger-nhl/`, tipy `…/core43se.html`.
- Zastavení: Actions → BANGER live → Disable workflow (a totéž u BANGER watchdog).
- Upozornění: když data zestárnou o víc než 15 minut, vznikne issue „Data BANGER jsou stará“ a GitHub pošle e-mail.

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

## Testy

```bash
python -m unittest core43se.test_engine scripts.test_publish_gate scripts.test_lineup_name_matching scripts.test_rotowire_confirmed factorlab.test_factorlab
```
