# Tip dne 70 % – zpětná analýza (analyza70-v1.0, 31. 12. 2026)

**Pro Lukáše jednoduše:**
1. **70 % jde – a v plusu.** Když Tip dne nebude „zápas s největší výhodou“, ale **nejjistější favorit dne podle našeho modelu (šance aspoň 64 %)**, trefuje zpětně **74–76 %** místo dnešních 61 % a vychází v plusu ve všech 8 sezónách od 2019.
2. **Cena za to:** kurz je nízký (průměr 1,38), takže výhra dá jen +38 Kč ze 100 Kč a zisk je malý – asi **+2 až +5 Kč ze 100 Kč**. Česká sázkovka (vyšší marže) z toho ukrojí asi 1–2 Kč.
3. **Je to poctivé:** pravidlo jsme vybírali jen podle starších sezón a zkoušeli na novějších, které „neviděl“ – i tak drží **74 %** a plus. Když se naopak zkouší stovky složitých kombinací, výsledek se rozpadne (70 % a skoro nula) – proto jen jednoduchá pravidla.
4. **Doporučuji pustit stínově (4–6 týdnů):** R2 = nejjistější favorit dne ≥ 64 %, kromě týmu, který hraje 2. den po sobě; vedle toho R3 (navíc musí souhlasit Elo, model gólů i sázkovky). Tip dne až po potvrzení brankářů.
5. **Handicap a góly proti čáře sázkovky:** kurzy na ně zpětně máme a spočítali jsme je – náš model tam sázkovky neporáží (v 7 z 8 sezón v minusu), **neprodávat**. Na „góly týmu“ zpětně kurzy nemáme; od 28. 12. se už tiše ukládají (Betano CZ, Pinnacle).

Nic se nezměnilo na webu ani v živém modelu. Vždy 100 Kč na tip, závěrečné kurzy (jako backtest a `scripts/tip_dne_zpetne.py`), model CORE 4.3 SE v2.5 (`core43se_v2_5_sestavy`, backtest běh 20).

---

## 1. Data a jak se počítalo

- Podklady: workflow **„BANGER analýza 70 % – podklady“** (`.github/workflows/analyza70-data.yml`, jen ruční spuštění) → `scripts/analyza70_data.py` → větev **`analyza-70-data`** (jde kdykoli smazat). Výpočet: `python scripts/analyza70.py <podklady> docs/analyza/tip_dne_70.json`.
- 8 989 zápasů základní části 2019/20–2026/27 (do 30. 12. 2026), z toho **8 831 se závěrečným kurzem** na vítěze, **7 008 i s otevíracím kurzem** (pohyb kurzu).
- Kontrola: dnešní Tip dne vyšel přesně jako ve `tip_dne_zpetne.py` (908 tipů, 60,8 %, +1 655 Kč).
- Doplněné údaje (vše jen z dat před zápasem):
  - **únava:** 2. zápas za 30 hodin (b2b), dny odpočinku, cesta od minulého zápasu (km mezi arénami);
  - **brankář:** startující brankář vs. „jednička“ týmu (nejčastější startér v sezóně do té doby). *Pozor:* zpětně známe jen skutečného startéra (= jako potvrzený). Odhad vs. potvrzení zpětně v datech **není**;
  - **fáze sezóny:** pořadí zápasu týmu, měsíc;
  - **domácí efekt týmu:** rozdíl úspěšnosti doma − venku v minulé sezóně;
  - **shoda:** CORE × Elo × model gólů × trh (férová cena bez marže ze závěrečného kurzu; historický Pinnacle nemáme, sázkovky v datech: SBR 2019–22, Caesars/ESPN BET/DraftKings);
  - **pohyb kurzu** od otevření do zápasu.
- Tip dne = za hrací den jeden tip: ze zápasů, které projdou filtrem, ten s **nejvyšší šancí modelu**; když neprojde žádný, den bez Tipu dne.

## 2. Hlavní výsledek – pravidla po sezónách

Trefa / zisk při 100 Kč / počet tipů.

| Pravidlo | 2019/20 | 2020/21 | 2021/22 | 2022/23 | 2023/24 | 2024/25 | 2025/26 | 2026/27* | Celkem |
|---|---|---|---|---|---|---|---|---|---|
| Dnešní Tip dne (výhoda ≥ 5 b., z toho nejvyšší šance) | 58,0 % / +1 265 / 100 | 44,2 % / −1 051 / 95 | 60,5 % / −1 030 / 152 | 69,7 % / +518 / 142 | 62,9 % / −224 / 124 | 61,7 % / +1 380 / 128 | 66,1 % / +1 325 / 127 | 50,0 % / −528 / 40 | **60,8 % / +1 655 Kč / 908** (ROI 1,8 %, kurz Ø 1,91) |
| **R1** nejjistější favorit dne, šance ≥ 64 % | 70,6 % / +79 / 109 | 71,1 % / +15 / 90 | 74,8 % / +421 / 159 | 74,5 % / +32 / 161 | 75,8 % / +347 / 157 | 75,2 % / +290 / 145 | 74,8 % / +925 / 127 | 72,9 % / +6 / 48 | **74,1 % / +2 113 Kč / 996** (ROI 2,1 %, kurz Ø 1,38) |
| **R2** = R1 + náš tým nehraje 2. den po sobě | 73,3 % / +497 / 105 | 72,8 % / +214 / 81 | 76,6 % / +839 / 154 | 76,9 % / +586 / 156 | 76,4 % / +445 / 148 | 75,9 % / +451 / 145 | 74,6 % / +857 / 126 | 72,9 % / +6 / 48 | **75,4 % / +3 896 Kč / 963** (ROI 4,0 %, kurz Ø 1,39) |
| **R3** = R2 + souhlasí Elo, model gólů i trh | 76,0 % / +839 / 96 | 78,5 % / +768 / 79 | 76,6 % / +812 / 154 | 76,9 % / +586 / 156 | 76,4 % / +445 / 148 | 76,6 % / +596 / 145 | 74,4 % / +793 / 125 | 72,9 % / +6 / 48 | **76,2 % / +4 845 Kč / 951** (ROI 5,1 %, kurz Ø 1,38) |
| R2 + ne náhradní brankář | 71,2 % / +225 / 80 | 76,1 % / +533 / 67 | 76,8 % / +984 / 138 | 75,8 % / +391 / 132 | 78,4 % / +967 / 134 | 74,6 % / +346 / 126 | 71,7 % / +409 / 99 | 72,5 % / −28 / 40 | **75,1 % / +3 826 Kč / 816** (ROI 4,7 %) |
| Srovnání: nejjistější favorit podle **sázkovky** ≥ 64 % | 69,7 % / −267 / 99 | 72,6 % / −15 / 95 | 72,7 % / −468 / 150 | 72,9 % / −672 / 155 | 77,7 % / +308 / 148 | 75,3 % / +143 / 146 | 68,0 % / −672 / 100 | 75,5 % / +153 / 49 | **73,2 % / −1 490 Kč / 942** (ROI −1,6 %) |

\* 2026/27 jen do 30. 12. 2026.

Další údaje (od 2019):

| Pravidlo | Dny s Tipem dne | Nejhorší propad | Nejdelší série proher |
|---|---|---|---|
| Dnešní Tip dne | 74 % hracích dnů | −3 378 Kč | 7 |
| R1 | 82 % | −786 Kč | 4 |
| R2 | 79 % | −875 Kč | 4 |
| R3 | 78 % | −875 Kč | 4 |
| R2 + ne náhradní brankář | 67 % | −739 Kč | 3 |

Co z toho plyne:
- 70 % se nedá „koupit“ jen sázením na velké favority – **favorit podle sázkovky** trefuje 73 %, ale **prodělává** (−1 490 Kč). Zisk dělá to, že **náš model lépe vybere, který favorit je opravdu jistý** (R1 +2 113 Kč proti −1 490 Kč u trhu).
- Počet tipů zůstává skoro stejný jako dnes (~125–160 za celou sezónu), propady jsou menší.
- Práh 64 % není ostrý vrchol: 62 % (+1 770 Kč, 73,0 %) a 66 % (+1 687 Kč, 74,5 %) dopadají podobně; od 68 % výš zisk klesá (kurzy už jsou moc nízké).

## 3. Poctivá zkouška (walk-forward) a přeučení

Pro každou testovací sezónu se pravidlo vybralo **jen podle starších sezón** (podmínka: trefa ≥ 70 %, plus, aspoň 60 tipů za sezónu; z toho nejvyšší zisk) a pak se změřilo na sezóně, kterou výběr neviděl.

| Rodina pravidel | 2021/22 | 2022/23 | 2023/24 | 2024/25 | 2025/26 | 2026/27* | Celkem (mimo vzorek) |
|---|---|---|---|---|---|---|---|
| F1 jen práh šance (10 pravidel) | 73,4 % / +211 / 169 | 74,0 % / +171 / 173 | 72,9 % / +18 / 177 | 73,9 % / +107 / 153 | 74,8 % / +925 / 127 | 72,9 % / +6 / 48 | **73,7 % / +1 438 Kč / 847** |
| F2 práh + bez 2. dne po sobě (20) | 75,0 % / +630 / 164 | 76,2 % / +891 / 172 | 73,4 % / +270 / 173 | 71,7 % / +1 / 173 | 74,6 % / +857 / 126 | 72,9 % / +6 / 48 | **74,1 % / +2 655 Kč / 856** |
| F3 práh + shoda + 2. den (80) | 74,0 % / +713 / 177 | 75,7 % / +682 / 169 | 73,5 % / +251 / 170 | 72,5 % / +104 / 171 | 74,4 % / +793 / 125 | 72,9 % / +6 / 48 | **73,9 % / +2 549 Kč / 860** |
| F4 práh × výhoda (60) | 71,5 % / +205 / 144 | 75,8 % / +722 / 153 | 69,9 % / +76 / 136 | 72,4 % / +830 / 127 | 67,9 % / +528 / 134 | 61,4 % / −383 / 44 | 71,0 % / +1 978 Kč / 738 |
| F5 všechny kombinace (1 920 pravidel) | 74,0 % / +713 / 177 | 69,2 % / −322 / 133 | 69,6 % / +22 / 135 | 72,1 % / +482 / 165 | 64,8 % / −509 / 142 | 61,9 % / −360 / 42 | **69,8 % / +26 Kč / 794** |
| *pro srovnání dnešní Tip dne (stejné sezóny)* | | | | | | | *63,4 % / +1 441 Kč / 713* |

- **Jednoduchá pravidla (F1–F3) drží mimo vzorek 74 % a plus** ve všech testovaných sezónách.
- **Složité kombinace (F5) jsou přeučené** – na minulosti vypadají skvěle, na nové sezóně spadnou na 70 % a nulu. Proto doporučuji jen pravidla s 1–3 podmínkami.
- Podmínka „výhoda proti kurzu“ (F4) 70 % nedrží – výhoda táhne k outsiderům.

## 4. Jednotlivé úhly – přidává faktor něco navíc k modelu?

Všechny zápasy, tip = favorit modelu. „Čeká“ = průměrná šance modelu, rozdíl = skutečnost − model (záporný = model tam přeceňuje).

| Faktor | Tipů | Čeká model | Čeká trh | Trefa | Rozdíl | ROI |
|---|---|---|---|---|---|---|
| všechny tipy | 8 831 | 60,7 % | 59,3 % | 59,9 % | −0,8 | −2,6 % |
| náš tým hraje 2. den po sobě | 934 | 59,3 % | 59,1 % | 59,0 % | −0,3 | −2,9 % |
| soupeř hraje 2. den po sobě | 1 716 | 62,8 % | 60,1 % | 63,3 % | +0,5 | +1,6 % |
| náš tým dlouhá cesta > 1 500 km | 1 109 | 60,8 % | 58,9 % | 58,5 % | −2,3 | −4,8 % |
| **náš brankář = náhradník** | 3 251 | 60,8 % | 59,1 % | 58,5 % | **−2,3** | −4,6 % |
| soupeřův brankář = náhradník | 3 705 | 61,5 % | 60,3 % | 60,6 % | −0,9 | −3,0 % |
| začátek sezóny (≤ 10. zápas) | 1 337 | 59,3 % | 58,0 % | 60,1 % | +0,8 | +0,3 % |
| říjen–listopad | 2 556 | 59,4 % | 58,1 % | 58,4 % | −1,0 | −2,7 % |
| březen–duben | 2 532 | 62,0 % | 60,6 % | 61,5 % | −0,5 | −2,5 % |
| **trh má opačného favorita** | 744 | 52,6 % | 46,8 % | 46,6 % | **−6,0** | −4,3 % |
| shoda model + Elo + model gólů + trh | 5 960 | 63,2 % | 62,0 % | 63,0 % | −0,2 | −2,1 % |
| tipujeme domácí | 5 359 | 61,7 % | 60,6 % | 61,0 % | −0,7 | −3,0 % |
| tipujeme hosty | 3 472 | 59,1 % | 57,2 % | 58,1 % | −1,0 | −1,9 % |
| domácí s velkým domácím efektem loni (> +10 b.) | 1 985 | 62,0 % | 60,8 % | 61,3 % | −0,7 | −3,1 % |
| domácí s malým domácím efektem loni (< 0) | 1 184 | 61,7 % | 60,7 % | 61,4 % | −0,3 | −2,6 % |
| kurz se do zápasu pohnul k nám (≥ 2 b.) | 2 070 | 60,7 % | 60,4 % | 60,3 % | −0,4 | −3,6 % |
| **kurz se pohnul proti nám (≥ 2 b.)** | 1 496 | 59,3 % | 56,4 % | 54,9 % | **−4,4** | −6,4 % |

Závěry:
- **Brankář:** když chytá náhradník našeho týmu, model přeceňuje o 2,3 b. → Tip dne až po potvrzení brankářů, při náhradníkovi tip vyměnit (R2 + brankář: 75,1 %, propad jen −739 Kč).
- **Pohyb kurzu proti nám** je nejsilnější varování (−4,4 b.). Zpětně sázíme za závěrečný kurz, takže je to už v ceně; v živém provozu (tip ráno) ale platí: **když se kurz do zápasu pohne proti nám o 2+ b., Tip dne zrušit/vyměnit** – změřit stínově.
- **Neshoda s trhem** (trh má jiného favorita) = model se plete (−6 b.) → podmínka „trh má stejného favorita“ (je v R3).
- Domácí efekt podle týmu, fáze sezóny a dlouhé cesty **nic spolehlivého nepřidávají** (rozdíly v rámci náhody) – nebrat.
- Únava: náš tým na b2b model zhruba odhaduje správně; v pravidle „nejjistější favorit dne“ ale vyřazení b2b pomáhá (R2 proti R1 +1 783 Kč a drží i mimo vzorek, F2).

## 5. Kalibrace – platí „70 %“ od modelu?

| Šance modelu | Období | Tipů | Čeká | Trefa |
|---|---|---|---|---|
| 50–55 % | 2019–22 / 2023–26 | 1 314 / 1 266 | 52,5 / 52,5 % | 51,7 / 52,2 % |
| 55–60 % | 2019–22 / 2023–26 | 1 057 / 1 145 | 57,4 / 57,4 % | 57,7 / 56,2 % |
| 60–65 % | 2019–22 / 2023–26 | 830 / 824 | 62,3 / 62,4 % | 62,2 / 59,6 % |
| 65–70 % | 2019–22 / 2023–26 | 607 / 543 | 67,3 / 67,2 % | 67,7 / 64,6 % |
| 70–75 % | 2019–22 / 2023–26 | 400 / 350 | 72,3 / 72,2 % | 72,0 / 71,4 % |
| 75–100 % | 2019–22 / 2023–26 | 286 / 209 | 79,1 / 78,5 % | 76,6 / 79,9 % |

Model je dobře kalibrovaný; od 2023 je v pásmu 60–70 % lehce optimistický (o 2–3 b.). Přepočet šancí by Tip dne nezměnil (vybírá se pořadí, ne přesná hodnota), na webu ale u šancí 60–70 % neslibovat víc, než vychází.

## 6. Úkol B – další trhy (handicap, góly)

### Jaká historická data kurzů máme

| Trh | Zdroj | Období | Zápasů | Pozn. |
|---|---|---|---|---|
| Vítěz (vč. prodl.) – závěrečný | SBR archiv 2019–22, ESPN (Caesars, ESPN BET, DraftKings) | 2019/20– | 8 831 | používá backtest |
| Vítěz – otevírací (pohyb kurzu) | SBR 2019, 2021, 2022 (část), ESPN 2023– | 2019/20– | 7 008 | 2020/21 jen z ESPN |
| **Handicap ±1,5** | SBR, ESPN (Unibet, ESPN BET, DraftKings) | 2019/20– | **8 755** | u ±1,5 je jedno, jestli 60 min nebo celý zápas (v prodloužení se vyhrává vždy o 1) |
| **Celkové góly proti čáře** | SBR, ESPN (Unibet, ESPN BET, DraftKings) | 2019/20– | **8 819** | Unibet 2020–23 možná jen 60 min (u čar 4,5/6,5 nejisté) |
| Góly týmu | – | – | **0** | v ESPN ani SBR nejsou |
| Pinnacle, české sázkovky | OddsPapi (Betano CZ + Pinnacle) | od 28. 12. 2026 | desítky | surové snímky na shadow-data `data/shadow/kurzy_cz/` (vč. handicapu, gólů týmu) |
| Celkové góly (evropské sázkovky) | The Odds API | od 21. 12. 2026 | desítky | ve stínových záznamech |

### Handicap ±1,5 (náš model gólů goals-v1.1, sázka při očekávaném zisku ≥ X %)

| Pravidlo | 2019/20 | 2020/21 | 2021/22 | 2022/23 | 2023/24 | 2024/25 | 2025/26 | 2026/27 | Celkem |
|---|---|---|---|---|---|---|---|---|---|
| EV ≥ 3 % | −1 821 / 809 | −798 / 653 | −4 071 / 1 041 | −3 587 / 901 | −3 202 / 873 | −4 583 / 887 | +1 842 / 705 | −3 505 / 277 | 59,1 % / **−19 726 Kč** / 6 146 |
| EV ≥ 5 % | −1 016 / 705 | −275 / 594 | −3 387 / 935 | −2 382 / 779 | −2 506 / 768 | −3 955 / 757 | +912 / 537 | −2 943 / 212 | 58,7 % / **−15 552 Kč** / 5 287 |
| EV ≥ 8 % | −1 083 / 534 | +491 / 489 | −2 378 / 798 | −1 085 / 611 | −1 326 / 596 | −2 583 / 586 | +1 672 / 324 | −2 533 / 137 | 57,8 % / **−8 825 Kč** / 4 075 |

- Přesnost (log-loss, nižší = lepší): model je horší než sázkovka v 7 z 8 sezón (např. 2024/25 0,687 vs. 0,668). Zkoušená i varianta „šance CORE × podíl výher o 2+ góly“ – zhruba jako trh, bez zisku.
- Tip dne R1 jako −1,5 místo vítěze: 50,1 % / −1 918 Kč; −1,5 jen při kurzu na vítěze < 1,40: −717 Kč. **Tip dne jako handicap nepomáhá.**

### Celkové góly proti čáře sázkovky

| Pravidlo | 2019/20 | 2020/21 | 2021/22 | 2022/23 | 2023/24 | 2024/25 | 2025/26 | 2026/27 | Celkem |
|---|---|---|---|---|---|---|---|---|---|
| EV ≥ 3 % | −1 676 / 586 | −1 540 / 498 | −1 443 / 469 | −1 351 / 471 | −863 / 704 | +4 235 / 540 | −738 / 357 | −1 651 / 170 | 48,0 % / **−5 028 Kč** / 3 795 |
| EV ≥ 5 % | −2 316 / 461 | +158 / 415 | −82 / 338 | −1 940 / 316 | −1 082 / 595 | +3 363 / 395 | +189 / 224 | −932 / 111 | 47,5 % / **−2 641 Kč** / 2 855 |
| EV ≥ 8 % | −1 592 / 298 | +3 711 / 305 | +489 / 182 | −1 667 / 182 | −1 527 / 442 | +4 517 / 211 | −1 646 / 108 | −281 / 66 | 47,4 % / +2 006 Kč / 1 794 |

- Model gólů je přesnější než sázkovka jen v 1 sezóně z 8. Plus u EV ≥ 8 % dělají jen dvě sezóny (2020/21, 2024/25), ostatní jsou v minusu → náhoda. **Neprodávat** (souhlasí s dřívějším závěrem „góly zatím neprodávat“).

### Co nejde a tiché sbírání
- **Góly týmu:** historické kurzy nemáme → zpětně nejde. **Pinnacle / české sázkovky zpětně:** nejde.
- Surové snímky OddsPapi (Betano CZ + Pinnacle, max. každých 8 h) **už od 28. 12. obsahují handicap, celkové góly i góly týmu** – stačí je dál ukládat (to se děje) a doplnit malý převod do denního archivu: kurz prvního snímku dne a posledního před zápasem pro vítěze, handicap ±1,5, celkové góly a góly týmu. Po ~500 zápasech (cca 5–6 týdnů) jde poctivě vyhodnotit i góly týmu a „closing line value“ (jestli naše tipy porážejí závěrečný kurz Pinnacle).
- Kurzy DraftKings z ESPN (vítěz, handicap, góly, otevírací i závěrečný) jdou dotáhnout i zpětně – sbírat je není nutné.

## 7. Doporučení pro stínový běh (4–6 týdnů, bez změny webu)

1. **R2 (hlavní):** Tip dne = zápas s nejvyšší šancí CORE, jen když šance ≥ 64 % a tipovaný tým nehraje 2. den po sobě; jinak den bez Tipu dne.
2. **R3 (souběžně):** R2 + favorita musí stejně vidět Elo, model gólů i sázkovka.
3. **Pojistky v živém provozu:** vybírat až po potvrzení brankářů (náhradník našeho týmu → vzít další zápas); zapisovat kurz v čase tipu i těsně před zápasem a když se pohne proti nám o 2+ b., zaznamenat „zrušeno“ (změřit, jestli to pomáhá).
- Měřit vedle sebe: dnešní Tip dne vs. R2 vs. R3 – trefa, zisk při 100 Kč za kurz Betano CZ i za férovou cenu. Rozhodnout až po ≥ 80 tipech; 70 % v jednom měsíci může vyjít i 60 % náhodou (± 5 b. při 80 tipech).

## 8. Omezení (poctivě)
- Zpětně sázíme za **závěrečné kurzy amerických sázkovek** (marže 2,3–4,3 %); Betano CZ má 5,3 % (Pinnacle 2,5 %, snímky 28.–31. 12.). Při kurzu ~1,38 to sníží zisk o ~1–2 Kč ze 100 Kč → R1 by byl skoro na nule, R2/R3 stále v malém plusu.
- Zpětně známe **skutečného** startujícího brankáře; v živém provozu bývá jen odhad → živě může být trefa o něco nižší, proto pojistka „až po potvrzení“.
- Práh 64 % jsme viděli v datech; poctivá čísla jsou ta z walk-forwardu (kap. 3): **73,7–74,1 %, +1 438 až +2 655 Kč za 6 sezón**.
- 2026/27 je zatím jen 48 tipů (72,9 %, +6 Kč) – málo na závěr.

## 9. Stínový běh (stin-tipdne-v1.0, od 31. 12. 2026)
Tiše, web ani živý Tip dne se nemění. Každý stínový běh (`shadow.yml`, krok „Stínový Tip dne“) spustí `python -m backtest.stin_tipdne`; plný běh navíc zapíše podklady (Elo, „jednička“ brankářů, časy zápasů). Zápis na větev `shadow-data`, složka `data/shadow/tip_dne_stin/`:
- `souhrn.json` – průběžný souhrn od 31. 12. (jen uzavřené dny): R2, R3 a pro srovnání dnešní pravidlo T0; varianty **zaver** (hlavní: poslední záznam před zápasem = po potvrzení brankářů), **brankar** (při náhradníkovi tipovaného týmu další zápas), **rano** (výběr v 10:00 New York); počet, trefa %, zisk Kč za závěrečný kurz, za kurz v čase tipu, za Betano CZ; „zrušeno“ (kurz proti nám ≥ 2 b.) a „bez zrušených“; `dnes` = dnešní výběry vedle sebe; `rozhodnuti.chybi` = kolik tipů R2 zbývá do 80.
- `RRRR-MM-DD.json` – hrací den: všechny zápasy (šance, Elo, model gólů, trh, b2b, brankář vs. jednička, kurzy v čase tipu a před zápasem), výběry a výsledky.
- `prubeh.jsonl` – kdy se během dne výběr změnil.
- `kurzy/RRRR-MM-DD.json` – denní archiv OddsPapi (Betano CZ, Pinnacle): nejstarší snímek, první snímek dne, poslední před zápasem – vítěz, 1X2, handicap, celkové góly, góly domácích a hostů (všechny čáry), kurzy na vítěze ze všech snímků.
- Rozdíl proti analýze: model gólů je živý `goals_v1` (analýza `goals_v1_1`), sázkovka = ESPN/DraftKings ze stínového záznamu.
- Kontrola: `python -m unittest backtest.test_stin_tipdne`.
