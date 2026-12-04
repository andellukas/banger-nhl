# BANGER NHL LIVE – refaktorovaná verze (větev `banger-nhl`)

Kopie aplikace [petrmalatnhl19/banger-nhl-live](https://github.com/petrmalatnhl19/banger-nhl-live) (commit 5e628f4)
zjednodušená tak, aby data chodila spolehlivě a **CORE 4.3 skutečně tipoval**. Petrovo repo zůstalo beze změny.
Co bylo špatně a proč: [AUDIT.md](AUDIT.md). Vysvětlení pro ChatGPT / laiky: [PRO-CHATGPT.md](PRO-CHATGPT.md).

## Jak to funguje

```
.github/workflows/live.yml   jeden krátký běh = jeden cyklus (~1–1,5 min), na konci spustí další
  ├─ obnoví živá data z větve live-data
  ├─ scripts/refresh.sh   každý zdroj podle potřeby:
  │     brankáři (RotoWire + Daily Faceoff) + CORE 4.3   každý cyklus (mimo zápasy 10 min)
  │     sestavy                                            5 min (mimo zápasy 15 min)
  │     novinky, soupisky                                  30 min
  ├─ scripts/publish_gate.py   vadný tým si nechá poslední dobrá data, nic neblokuje
  ├─ archiv CORE 4.3 → main (jen když přibyl tip nebo výsledek)
  ├─ živá data → větev live-data (vždy jeden commit, repo neroste)
  └─ web → rovnou GitHub Pages (bez fronty a bez limitu 10 sestavení/h)
.github/workflows/watchdog.yml   každých 5 min: data starší 6 min → restart, 15 min → issue = e-mail
```

Web načítá data s mezipamětí 1 minuta (dřív 15). Pomalé zdroje (tabulka NHL, rozpisy, MoneyPuck) se drží
v mezipaměti 10–30 min; když zdroj spadne, použije se poslední dobrá kopie.

| Soubor | Obsah |
|---|---|
| `core43_today.json` | dnešní a zítřejší tipy CORE 4.3 i CORE 3.1 (větev live-data / web) |
| `core43_accuracy.json` | přesnost obou modelů na stejných dohraných zápasech |
| `data/core43/archive/DATUM.jsonl` | každá verze tipu uložená před zápasem (append-only, SHA-256, main) |
| `data/core43/results.jsonl` | vyhodnocené zápasy (main) |
| `core43.html` | stránka s tipy pro mobil |

## CORE 4.3 – model

1. **Základ = CORE 3.1** (Petrův popsaný vzorec): 80 % sezónní góly + 20 % posledních 5 zápasů, domácí +1,5 % / hosté −1,5 %, omezení 0,4–6.
2. **Brankář** (RotoWire + Daily Faceoff; když se zdroje neshodnou a nikdo nepotvrdil, brankář = neznámý): soupeřovy góly − GSAx na střelu × 29 střel, malý vzorek stažený k nule (prior 600 střel).
   Potvrzený brankář plná váha, předpokládaný poloviční, neznámý žádná.
3. **Únava:** tým hrající do 30 h od minulého zápasu −5 % gólů, soupeř +3 %.
4. Pravděpodobnosti Poisson po 60 min; prodloužení 52 : 48 pro domácí.

Váhy v bodech 2–3 jsou první verze. Rozhodne párové vyhodnocení proti CORE 3.1 – přesně podle Petrovy metodiky.

## Provoz

- Web `https://andellukas.github.io/banger-nhl/`, tipy `…/core43.html`.
- Zastavení: Actions → BANGER live → Disable workflow (a totéž u BANGER watchdog).
- Upozornění: když data zestárnou o víc než 15 minut, vznikne issue „Data BANGER jsou stará“ a GitHub pošle e-mail.

## Testy

```bash
python -m unittest core43.test_engine scripts.test_publish_gate scripts.test_lineup_name_matching
```
