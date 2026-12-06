# Factor Lab – vyhodnocení faktorů

Aktualizováno 2026-12-06 17:04 UTC · 459 dohraných zápasů (2026-09-29 – 2026-12-03).

Faktory se počítají jen z dat známých před úvodním buly. Vyhodnocení je chronologické (model se učí na starších zápasech a testuje na novějších, 5 bloků). Zisk = pokles log-loss na zápas v testu; 'nad CORE 3.1' = model CORE 3.1 + faktor proti samotnému CORE 3.1.

| Faktor | Zápasů | Korelace s gól. rozdílem (95% CI) | Domácí vyhráli, když měli víc / míň | Zisk samotný (+ = lepší) | Zisk nad CORE 3.1 (+ = lepší) | Verdikt |
|---|---:|---|---|---:|---:|---|
| Gólový rozdíl doma/venku (sezóna) | 398 | +0,145 (+0,048 až +0,240) | 55,5 % (238) / 43,1 % (153) | +0,0063 | +0,0007 | souvisí s výsledkem, CORE 3.1 ho už pokrývá |
| Obdržené góly na zápas (sezóna) | 404 | -0,201 (-0,293 až -0,106) | 46,0 % (202) / 55,1 % (198) | +0,0078 | +0,0006 | souvisí s výsledkem, CORE 3.1 ho už pokrývá |
| Vstřelené góly, posl. 5 zápasů | 374 | +0,148 (+0,047 až +0,246) | 53,9 % (180) / 46,8 % (171) | +0,0066 | +0,0004 | souvisí s výsledkem, CORE 3.1 ho už pokrývá |
| Gólový rozdíl na zápas (sezóna) | 404 | +0,187 (+0,091 až +0,279) | 58,0 % (205) / 42,2 % (192) | +0,0056 | -0,0016 | souvisí s výsledkem, CORE 3.1 ho už pokrývá |
| Bodová úspěšnost (sezóna) | 404 | +0,192 (+0,097 až +0,285) | 59,0 % (188) / 42,6 % (202) | +0,0059 | -0,0016 | souvisí s výsledkem, CORE 3.1 ho už pokrývá |
| Bodová úspěšnost, posl. 10 zápasů | 290 | +0,166 (+0,051 až +0,276) | 55,5 % (128) / 40,0 % (145) | +0,0031 | -0,0062 | souvisí s výsledkem, CORE 3.1 ho už pokrývá |
| Vstřelené góly na zápas (sezóna) | 404 | +0,102 (+0,004 až +0,197) | 54,2 % (203) / 45,6 % (193) | +0,0002 | +0,0001 | slabá souvislost |
| Druhý zápas do 30 h | 404 | -0,024 (-0,121 až +0,074) | 61,5 % (13) / 57,4 % (54) | -0,0012 | -0,0009 | bez prokázaného vlivu |
| Cesta z minulého místa zápasu (km) | 397 | +0,072 (-0,026 až +0,170) | 50,5 % (101) / 51,7 % (286) | -0,0003 | -0,0015 | bez prokázaného vlivu |
| Posun časového pásma od minulého zápasu (h) | 404 | -0,078 (-0,174 až +0,020) | 50,9 % (106) / 50,6 % (85) | +0,0004 | -0,0016 | bez prokázaného vlivu |
| Gólový rozdíl ve vzájemných zápasech (sezóna) | 117 | +0,131 (-0,052 až +0,305) | 48,4 % (62) / 48,1 % (52) | -0,0025 | -0,0029 | bez prokázaného vlivu |
| Odehrané zápasy | 404 | -0,026 (-0,124 až +0,071) | 50,0 % (122) / 50,9 % (169) | -0,0059 | -0,0039 | bez prokázaného vlivu |
| Dny volna před zápasem | 404 | +0,000 (-0,098 až +0,098) | 52,8 % (127) / 45,6 % (57) | -0,0012 | -0,0040 | bez prokázaného vlivu |
| Obdržené góly, posl. 5 zápasů | 374 | -0,097 (-0,197 až +0,004) | 47,8 % (182) / 51,5 % (171) | -0,0007 | -0,0040 | bez prokázaného vlivu |
| 3. zápas za 4 dny | 404 | -0,040 (-0,137 až +0,058) | 56,2 % (32) / 56,2 % (48) | -0,0096 | -0,0083 | bez prokázaného vlivu |
| Počet zápasů za posledních 7 dní | 404 | +0,064 (-0,034 až +0,160) | 62,5 % (88) / 50,0 % (140) | -0,0116 | -0,0083 | bez prokázaného vlivu |
| Kolikátý venkovní zápas v řadě | 404 | -0,008 (-0,106 až +0,090) | – (0) / 50,5 % (404) | -0,0117 | -0,0130 | bez prokázaného vlivu |

## Kombinovaný model

367 zápasů, z toho 294 testovacích. Faktory: rest_days, b2b, three_in_four, games_last7, travel_km, tz_shift_h, road_streak, gp, gf_pg, ga_pg, gd_pg, pts_pct, venue_gd_pg, l5_gf, l5_ga.

| Model | Log-loss (nižší = lepší) | Úspěšnost tipu vítěze |
|---|---:|---:|
| Jen domácí výhoda | 0,7104 | 48,3 % |
| CORE 3.1 (surový) | – | 53,7 % |
| CORE 3.1 (kalibrovaný) | 0,7025 | 51,4 % |
| CORE 3.1 + faktory | 0,7068 | 50,3 % |

## Živě zachycené faktory

Faktory uložené k tipům CORE 4.3 SE před zápasem: 26 zápasů, z toho dohraných 16. Až jich bude dost, vyhodnotí se stejně jako výše – bez jakékoli rekonstrukce.

_Výzkum statistik NHL, nejde o sázkové doporučení. Zdroje: oficiální rozpisy NHL (api-web.nhle.com), souřadnice arén Wikidata (CC0)._
