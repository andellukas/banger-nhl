# BANGER NHL LIVE – refaktorovaná verze (větev `banger-nhl`)

Kopie aplikace [petrmalatnhl19/banger-nhl-live](https://github.com/petrmalatnhl19/banger-nhl-live) (commit 5e628f4)
zjednodušená tak, aby data chodila spolehlivě a **CORE 4.3 skutečně tipoval**. Petrovo repo zůstalo beze změny.
Co bylo špatně a proč: [AUDIT.md](AUDIT.md).

## Jak to funguje

```
každých 10 min  .github/workflows/data.yml
  ├─ novinky, soupisky, sestavy, brankáři (RotoWire)     – každý krok smí selhat samostatně
  ├─ scripts/publish_gate.py   kontrola po týmech, vadné týmy si nechají poslední dobrá data
  ├─ core43/engine.py          CORE 4.3 tipy → archiv před zápasem → vyhodnocení po zápase
  └─ commit do větve           → GitHub Pages zobrazí nová data
```

| Soubor | Obsah |
|---|---|
| `core43_today.json` | dnešní a zítřejší tipy CORE 4.3 i CORE 3.1 |
| `core43_accuracy.json` | přesnost obou modelů na stejných dohraných zápasech |
| `data/core43/archive/DATUM.jsonl` | každá verze tipu uložená před zápasem (append-only, SHA-256) |
| `data/core43/results.jsonl` | vyhodnocené zápasy |
| `core43.html` | stránka s tipy pro mobil |

## CORE 4.3 – model

1. **Základ = CORE 3.1** (Petrův popsaný vzorec): 80 % sezónní góly + 20 % posledních 5 zápasů, domácí +1,5 % / hosté −1,5 %, omezení 0,4–6.
2. **Brankář:** soupeřovy góly − GSAx na střelu × 29 střel, malý vzorek stažený k nule (prior 600 střel).
   Potvrzený brankář plná váha, předpokládaný poloviční, neznámý žádná.
3. **Únava:** tým hrající do 30 h od minulého zápasu −5 % gólů, soupeř +3 %.
4. Pravděpodobnosti Poisson po 60 min; prodloužení 52 : 48 pro domácí.

Váhy v bodech 2–3 jsou první verze. Rozhodne párové vyhodnocení proti CORE 3.1 – přesně podle Petrovy metodiky.

## Spuštění naplno (5 minut)

Plánované spouštění (cron) GitHub pouští **jen na hlavní větvi repa**. Ve větvi `banger-nhl` repa *kilometry* proto běží
jen po pushi. Pro provoz každých 10 minut:

1. Na GitHubu založ prázdné veřejné repo, např. `andellukas/banger-nhl`.
2. `git push https://github.com/andellukas/banger-nhl.git banger-nhl:main`
3. V novém repu: **Settings → Pages → Deploy from branch → `main` / root**.
4. **Settings → Actions → General → Workflow permissions → Read and write**.
5. **Actions → BANGER data + CORE 4.3 → Run workflow** (první běh ručně).

Web pak bude na `https://andellukas.github.io/banger-nhl/`, tipy na `…/core43.html`.

## Testy

```bash
python -m unittest core43.test_engine scripts.test_publish_gate scripts.test_lineup_name_matching
```
