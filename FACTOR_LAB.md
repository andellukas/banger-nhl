# Factor Lab – vyhodnocení faktorů

Aktualizováno 2026-12-26 14:48 UTC · 560 dohraných zápasů (2026-09-29 – 2026-12-18).

Faktory se počítají jen z dat známých před úvodním buly. Vyhodnocení je chronologické (model se učí na starších zápasech a testuje na novějších, 5 bloků). Zisk = pokles log-loss na zápas v testu; 'nad CORE 3.1' = model CORE 3.1 + faktor proti samotnému CORE 3.1.

| Faktor | Zápasů | Korelace s gól. rozdílem (95% CI) | Domácí vyhráli, když měli víc / míň | Zisk samotný (+ = lepší) | Zisk nad CORE 3.1 (+ = lepší) | Verdikt |
|---|---:|---|---|---:|---:|---|
| Vstřelené góly, posl. 5 zápasů | 475 | +0,164 (+0,075 až +0,250) | 56,6 % (219) / 46,0 % (226) | +0,0110 | +0,0003 | souvisí s výsledkem, CORE 3.1 ho už pokrývá |
| Gólový rozdíl na zápas (sezóna) | 505 | +0,200 (+0,115 až +0,282) | 58,8 % (255) / 43,2 % (243) | +0,0117 | -0,0000 | souvisí s výsledkem, CORE 3.1 ho už pokrývá |
| Gólový rozdíl doma/venku (sezóna) | 499 | +0,145 (+0,057 až +0,229) | 56,6 % (297) / 43,6 % (195) | +0,0080 | -0,0003 | souvisí s výsledkem, CORE 3.1 ho už pokrývá |
| Bodová úspěšnost (sezóna) | 505 | +0,207 (+0,122 až +0,289) | 58,6 % (237) / 44,5 % (254) | +0,0121 | -0,0006 | souvisí s výsledkem, CORE 3.1 ho už pokrývá |
| Vstřelené góly na zápas (sezóna) | 505 | +0,133 (+0,047 až +0,218) | 55,7 % (255) / 45,9 % (242) | +0,0055 | -0,0016 | souvisí s výsledkem, CORE 3.1 ho už pokrývá |
| Obdržené góly na zápas (sezóna) | 505 | -0,191 (-0,274 až -0,106) | 47,0 % (249) / 55,6 % (252) | +0,0084 | -0,0017 | souvisí s výsledkem, CORE 3.1 ho už pokrývá |
| Bodová úspěšnost, posl. 10 zápasů | 391 | +0,154 (+0,055 až +0,249) | 55,1 % (176) / 43,7 % (190) | -0,0010 | +0,0013 | slabá souvislost |
| Obdržené góly, posl. 5 zápasů | 475 | -0,114 (-0,202 až -0,024) | 48,5 % (229) / 52,5 % (217) | -0,0022 | -0,0046 | slabá souvislost |
| 3. zápas za 4 dny | 505 | -0,089 (-0,175 až -0,002) | 52,2 % (46) / 63,6 % (66) | -0,0067 | -0,0058 | slabá souvislost |
| Druhý zápas do 30 h | 505 | -0,079 (-0,165 až +0,008) | 52,6 % (19) / 64,3 % (70) | +0,0017 | +0,0035 | bez prokázaného vlivu |
| Dny volna před zápasem | 505 | +0,042 (-0,045 až +0,129) | 57,2 % (166) / 43,2 % (74) | +0,0001 | +0,0016 | bez prokázaného vlivu |
| Cesta z minulého místa zápasu (km) | 497 | +0,049 (-0,039 až +0,136) | 52,3 % (128) / 52,1 % (357) | -0,0001 | -0,0003 | bez prokázaného vlivu |
| Gólový rozdíl ve vzájemných zápasech (sezóna) | 179 | +0,107 (-0,041 až +0,249) | 54,4 % (90) / 54,8 % (84) | -0,0033 | -0,0014 | bez prokázaného vlivu |
| Posun časového pásma od minulého zápasu (h) | 505 | -0,073 (-0,159 až +0,014) | 50,0 % (128) / 50,5 % (107) | -0,0016 | -0,0015 | bez prokázaného vlivu |
| Kolikátý venkovní zápas v řadě | 505 | +0,005 (-0,083 až +0,092) | – (0) / 51,3 % (505) | -0,0064 | -0,0066 | bez prokázaného vlivu |
| Odehrané zápasy | 505 | -0,024 (-0,111 až +0,063) | 51,6 % (159) / 50,9 % (212) | -0,0082 | -0,0077 | bez prokázaného vlivu |
| Počet zápasů za posledních 7 dní | 505 | +0,011 (-0,076 až +0,098) | 60,0 % (110) / 55,9 % (170) | -0,0216 | -0,0188 | bez prokázaného vlivu |

## Kombinovaný model

467 zápasů, z toho 374 testovacích. Faktory: rest_days, b2b, three_in_four, games_last7, travel_km, tz_shift_h, road_streak, gp, gf_pg, ga_pg, gd_pg, pts_pct, venue_gd_pg, l5_gf, l5_ga.

| Model | Log-loss (nižší = lepší) | Úspěšnost tipu vítěze |
|---|---:|---:|
| Jen domácí výhoda | 0,7145 | 48,9 % |
| CORE 3.1 (surový) | – | 55,3 % |
| CORE 3.1 (kalibrovaný) | 0,7022 | 52,4 % |
| CORE 3.1 + faktory | 0,7069 | 51,3 % |

## Živě zachycené faktory

Faktory uložené k tipům CORE 4.3 SE před zápasem: 159 zápasů, z toho dohraných 141. Až jich bude dost, vyhodnotí se stejně jako výše – bez jakékoli rekonstrukce.

_Výzkum statistik NHL, nejde o sázkové doporučení. Zdroje: oficiální rozpisy NHL (api-web.nhle.com), souřadnice arén Wikidata (CC0)._
