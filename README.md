# BANGER NHL LIVE – refaktorovaná verze (větev `banger-nhl`)

Kopie aplikace [petrmalatnhl19/banger-nhl-live](https://github.com/petrmalatnhl19/banger-nhl-live) (commit 5e628f4)
zjednodušená tak, aby data chodila spolehlivě a **CORE 4.3 skutečně tipoval**. Petrovo repo zůstalo beze změny.
Co bylo špatně a proč: [AUDIT.md](AUDIT.md).

## Jak to funguje

```
každé 3 min  .github/workflows/data.yml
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

## Provoz

- **Repo:** `andellukas/banger-nhl`, web `https://andellukas.github.io/banger-nhl/`, tipy `…/core43.html`.
- **Aktualizace každé 3 minuty:** jedna úloha `BANGER live data + CORE 4.3` běží nepřetržitě, po 5 h 40 min
  sama spustí nástupce. Na plánovač GitHubu nespoléhá (ten u Petra běžel zhruba jednou denně).
- **Pojistka:** cron každých 20 minut jen zkontroluje, že řetěz běží, a když ne, spustí ho znovu.
- **Nový kód:** po pushi do `main` běžící úloha do 3 minut předá štafetu nové verzi.
- **Zastavení:** Actions → BANGER live data + CORE 4.3 → … → Disable workflow.

## Testy

```bash
python -m unittest core43.test_engine scripts.test_publish_gate scripts.test_lineup_name_matching
```
