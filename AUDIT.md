# Audit BANGER NHL LIVE (repo petrmalatnhl19/banger-nhl-live, stav 4. 12. 2026, commit 5e628f4)

> **Názvy:** **CORE 4.3** je Petrův model (vyvíjí ho sám v Supabase). **CORE 4.3 SE** (selected edition) je naše
> samostatná verze v tomto repu: CORE 3.1 + startující brankář + únava. Nemají společný kód.

## Co Petr staví a proč

**BANGER NHL LIVE** je česká fanouškovská webová aplikace k NHL (GitHub Pages): zápasy, statistiky, sestavy, brankáři,
video, hlasový komentář. Jejím jádrem jsou **predikční modely CORE**:

| Model | Co počítá |
|---|---|
| CORE 3.0 | sezónní góly týmu a inkasované góly soupeře, domácí ±1,5 % |
| CORE 3.1 | 80 % sezóna + 20 % posledních 5 zápasů |
| CORE 3.2 / 3.3 | 3.1 + forma brankářů / přesilovky |
| CORE 4.0–4.2 | vážená kombinace xG, brankářů, speciálních týmů a formy |
| **CORE 4.3** | **cíl posledního měsíce:** přidat *potvrzeného startujícího brankáře* (GSAx), únavu a absence – a **férově prokázat**, že je to přesnější |

Petrova metodika je správná a přísná: predikce se musí uložit **před** zápasem, nesmí se do ní dostat budoucí informace,
modely se porovnávají na stejných zápasech. Problém je, jak to staví.

## Jak to staví – a kde to padá

### Kritické (proto „to nefunguje“)
1. **CORE 4.3 za měsíc nevydal ani jednu predikci.** Repo obsahuje ~65 skriptů `core43_*`, podpisy Ed25519, „ledger“,
   SQLite rezervace, „shadow capture“, failover worker – ale žádná část neskládá vstupy, nepočítá tip a neukládá ho.
   Vlastní dokumentace to přiznává: *„Not yet implemented: automatic upstream data assembly, scheduled pregame capture…“*.
   Jen 4. 12. přibylo 109 commitů další infrastruktury („disabled by default“).
2. **Sestavy se nedostanou na web od 30. 11.** Kontrola `lineups_reliability.py` zahodí aktualizaci všech 32 týmů, když
   jediný tým nesedí (běhy #656–#660 všechny selhaly). Web ukazuje 0/32 aktuálních sestav.
3. **Plánovač GitHubu běží zhruba jednou denně místo každých 15 minut.** Úloha sestav má cron `7,22,37,52 * * * *`,
   ale skutečné běhy: 29. 11. 02:41, 11:05, 19:12 · 1. 12. 12:22 · 2. 12. 11:16 · 3. 12. 13:36 · 4. 12. 08:23.
   GitHub plánované úlohy v repu s 18 cron workflowy masivně vynechává. Na „co nejaktuálnější data“ nepoužitelné.
4. **Potvrzení brankáři se do modelu skoro nedostanou.** Potvrzení z RotoWire se přijme jen s článkem v přesném znění
   (regulární výrazy) → 3. 12.: 0 potvrzených z 102.
5. **Kód modelů CORE 3.0–4.2 není v repu.** Běží jen jako Supabase Edge Functions (`nhl-prediction-collect`,
   `-finalize`). Žádná historie verzí, nejde zkontrolovat ani obnovit.

### Vážné
6. **Data jdou přes pull request → testy → auto-merge (vlastní cron) → build Pages.** Dva nespolehlivé plánovače za sebou,
   26 otevřených PR. Desítky minut až hodiny zpoždění.
7. **Samomodifikující se kód:** `integrate_goalies_ui.py` (790 řádků) při každém běhu přepisuje zdrojový `index.html`
   hledáním řetězců – a jiný krok to hned vrací (`git restore index.html`).
8. **Ručně zadrátované výjimky pro konkrétní hráče** (`update_lineups.py`: Trey Taylor, Artem Duda, John Leonard…) s
   vlastními diagnostickými skripty v každém běhu. Příznak toho, že validace sestav proti soupisce je příliš přísná.
9. **47 workflowů, 235 skriptů, 106 testovacích souborů** – většina testuje infrastrukturu, která nic neprodukuje.
   CI na jeden PR spouští 5–6 workflowů.
10. **„BANGER ANALYST PRO“ na webu** (hlavní tipy pro uživatele) je Poisson bez domácí výhody a bez brankářů – i když
    má Petr lepší modely.
11. **CORE 4.1 a 4.2 mají na 132 společných zápasech identické výsledky** (60,6 %, MAE 1,428) – 4.2 buď nic nemění,
    nebo se nepočítá. Stojí za ověření v Supabase.

### Drobnosti
12. `index.html` má 610 kB a 26 skriptů – těžko udržovatelné, ale funguje; nechal jsem.
13. Diagnostické JSONy (`dallas_game_roster_diagnostic.json`, `tampa_source_excerpt.json`…) commitované v kořeni webu.
14. Node 20 akce (`actions/checkout@v4`) – GitHub hlásí deprecation.

## Co jsem udělal ve větvi `banger-nhl` (repo andellukas/kilometry)

| Problém | Řešení |
|---|---|
| 1 CORE 4.3 SE nic nevydává | `core43se/engine.py` – jeden soubor: vstupy → tip → archiv před zápasem → vyhodnocení po zápase. Párově s CORE 3.1 |
| 2 vše-nebo-nic kontrola | `scripts/publish_gate.py` – kontrola po týmech, vadný tým si nechá poslední dobrou verzi, ostatní projdou |
| 3+6 plánovač, PR cesta | jeden nepřetržitě běžící workflow, obnova každé 3 min, commit přímo bez PR; cron jen jako pojistka |
| 4 brankáři | CORE 4.3 SE bere stav RotoWire přímo: potvrzený = plná váha, předpokládaný = poloviční |
| 7 samomodifikace | odstraněno z běhu (`index.html` už úpravy obsahuje) |
| 8, 9, 13 balast | 47 → 1 workflow, 235 → 17 skriptů, diagnostiky pryč |
| 10 tipy na webu | samostatná stránka `core43se.html` (mobil) s tipy CORE 4.3 SE a průběžnou přesností; Petrův web beze změny |

Petrovy principy zůstaly: predikce se ukládá jen před úvodním buly (append-only `data/core43se/archive/*.jsonl` + SHA-256),
vyhodnocuje se poslední verze uložená před zápasem, CORE 4.3 SE a CORE 3.1 na stejných zápasech, chybějící data ≠ nula.

**Co jsem neměnil:** modely CORE 3.0–4.2 v Supabase (nejsou v repu), frontend kromě odkazů, parsování sestav.
