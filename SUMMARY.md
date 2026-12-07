# Zpětný test BANGER – backtest-v2.8

Vytvořeno 2026-12-07T09:51:35+00:00. Zápasy základní části 2019–2027, walk-forward (každá predikce jen z dřívějších dat).

Log-loss: nižší = lepší (hod mincí 0,693). Úspěšnost = trefený vítěz.

## Celkově

| Model | Zápasy | Log-loss | Brier | Úspěšnost |
|---|---|---|---|---|
| home_rate | 8834 | 0.69086 | 0.24886 | 53.5 % |
| core43se_v1_0_nogoalie | 8834 | 0.6782 | 0.24233 | 57.5 % |
| elo538 | 8834 | 0.66949 | 0.23849 | 58.7 % |
| core43se_v2_kandidat | 8834 | 0.66188 | 0.23488 | 59.4 % |
| ensemble_v2_elo | 8834 | 0.66402 | 0.23589 | 59.2 % |
| core43se_v2_2_kandidat | 8834 | 0.6618 | 0.23485 | 59.5 % |
| core43se_v2_3_styly | 8834 | 0.6619 | 0.2349 | 59.3 % |
| core43se_v2_5_sestavy | 8834 | 0.66083 | 0.23437 | 59.9 % |
| core43se_v2_6_minuty | 8834 | 0.66079 | 0.23436 | 59.9 % |
| goals_baseline | 8834 | 0.69168 | 0.24926 | 53.3 % |
| goals_v1 | 8834 | 0.66955 | 0.23848 | 58.8 % |

## Párové srovnání se současným CORE 4.3 SE (záporné = lepší)

- elo538 vs core43se_v1_0_nogoalie: -0.00871 (95 %: -0.01248 až -0.00488)
- core43se_v2_kandidat vs core43se_v1_0_nogoalie: -0.01632 (95 %: -0.02029 až -0.01252)
- ensemble_v2_elo vs core43se_v1_0_nogoalie: -0.01418 (95 %: -0.01775 až -0.01055)
- core43se_v2_2_kandidat vs core43se_v1_0_nogoalie: -0.0164 (95 %: -0.02051 až -0.01233)
- core43se_v2_3_styly vs core43se_v1_0_nogoalie: -0.0163 (95 %: -0.02029 až -0.01253)
- core43se_v2_5_sestavy vs core43se_v1_0_nogoalie: -0.01737 (95 %: -0.02153 až -0.01349)
- core43se_v2_6_minuty vs core43se_v1_0_nogoalie: -0.01741 (95 %: -0.02166 až -0.01346)
- goals_baseline vs core43se_v1_0_nogoalie: 0.01348 (95 %: 0.00925 až 0.01772)
- goals_v1 vs core43se_v1_0_nogoalie: -0.00865 (95 %: -0.01218 až -0.00491)
- core43se_v2_kandidat vs elo538: -0.00761 (95 %: -0.00994 až -0.00523)
- ensemble_v2_elo vs elo538: -0.00547 (95 %: -0.00662 až -0.00428)
- core43se_v2_2_kandidat vs elo538: -0.00769 (95 %: -0.01021 až -0.00519)
- core43se_v2_3_styly vs elo538: -0.00759 (95 %: -0.00993 až -0.00522)
- core43se_v2_5_sestavy vs elo538: -0.00865 (95 %: -0.01131 až -0.00588)
- core43se_v2_6_minuty vs elo538: -0.0087 (95 %: -0.01142 až -0.00585)
- goals_baseline vs elo538: 0.0222 (95 %: 0.01807 až 0.0266)
- goals_v1 vs elo538: 7e-05 (95 %: -0.00305 až 0.00314)
- ensemble_v2_elo vs core43se_v2_kandidat: 0.00214 (95 %: 0.00094 až 0.00333)
- core43se_v2_2_kandidat vs core43se_v2_kandidat: -8e-05 (95 %: -0.00066 až 0.0005)
- core43se_v2_3_styly vs core43se_v2_kandidat: 2e-05 (95 %: -7e-05 až 0.00011)
- core43se_v2_5_sestavy vs core43se_v2_kandidat: -0.00105 (95 %: -0.00222 až 8e-05)
- core43se_v2_6_minuty vs core43se_v2_kandidat: -0.00109 (95 %: -0.00226 až 9e-05)
- goals_baseline vs core43se_v2_kandidat: 0.0298 (95 %: 0.02441 až 0.0349)
- goals_v1 vs core43se_v2_kandidat: 0.00767 (95 %: 0.00445 až 0.01091)

## Vlastní xG model (střely oceněné modelem z dřívějších sezón)

| Sezóna | Střely | Góly | xG | AUC |
|---|---|---|---|---|
| 2018-19 | 110227 | 7574 | 7400.1 | 0.7826 |
| 2019-20 | 93140 | 6448 | 6984.5 | 0.7767 |
| 2020-21 | 71311 | 5031 | 5227.1 | 0.7835 |
| 2021-22 | 113290 | 8150 | 8593.1 | 0.7714 |
| 2022-23 | 114088 | 8248 | 9058.9 | 0.7591 |
| 2023-24 | 114839 | 8086 | 8716.7 | 0.7619 |
| 2024-25 | 112237 | 7901 | 8289.9 | 0.767 |
| 2025-26 | 112091 | 8086 | 8769.4 | 0.7601 |
| 2026-27 | 40098 | 3016 | 3134.6 | 0.7583 |

## Naučené váhy kandidáta v2 (poslední přepočet)

- intercept: +0.1255
- elo: +0.4666
- ev10: +0.5149
- ev40: -0.1645
- st40: +0.0989
- goals40: -0.0112
- goalie: +0.2481
- b2b_home: -0.3147
- b2b_away: +0.3035

## Naučené váhy kandidáta v2.2 (poslední přepočet)

- intercept: +0.1259
- elo: +0.5111
- ev10: +0.1140
- ev40: -0.0551
- st40: +0.0929
- goals40: -0.0023
- goalie: +0.2810
- b2b_home: -0.3182
- b2b_away: +0.3029
- ev5: +0.2990
- goals5: -0.0563
- goals10: +0.0162
- home_edge: -0.0606

## Naučené váhy kandidáta v2.3 – herní styly (poslední přepočet)

- intercept: +0.1253
- elo: +0.4665
- ev10: +0.5212
- ev40: -0.1775
- st40: +0.1000
- goals40: -0.0111
- goalie: +0.2587
- b2b_home: -0.3116
- b2b_away: +0.3023
- m_volume: -0.1684
- m_danger: +0.0143
- m_rush: +0.0051
- m_quality: +0.1728

## Naučené váhy kandidáta v2.5 – sestavy (poslední přepočet)

- intercept: +0.1256
- elo: +0.4184
- ev10: +0.4055
- ev40: -0.1632
- st40: +0.0532
- goals40: -0.0180
- goalie: +0.2171
- b2b_home: -0.3108
- b2b_away: +0.3013
- lineup_delta: +0.1688
- lineup_raw: +0.2987

## Naučené váhy kandidáta v2.6 – sestavy + minuty (poslední přepočet)

- intercept: +0.1255
- elo: +0.4178
- ev10: +0.4032
- ev40: -0.1656
- st40: +0.0482
- goals40: -0.0179
- goalie: +0.2153
- b2b_home: -0.3094
- b2b_away: +0.3003
- lineup_delta: +0.1577
- lineup_raw: +0.3075
- fwd_min_delta: -0.0039
- def_min_delta: +0.0359

## Počet gólů – víc/méně (goals-v1 proti průměru ligy)

| Model | Zápasů | >5,5 log-loss / úspěšnost | >6,5 log-loss / úspěšnost | Chyba počtu gólů |
|---|---|---|---|---|
| goals_baseline | 8991 | 0.6848 / 55.7 % | 0.6883 / 54.6 % | 1.853 |
| goals_v1 | 8991 | 0.6818 / 56.2 % | 0.6856 / 55.6 % | 1.842 |

Podíl zápasů s víc než 5,5 gólu: 56.4 %, víc než 6,5: 45.4 %.

| Sezóna | goals_baseline >5,5 LL | goals_v1 >5,5 LL |
|---|---|---|
| 2019-20 | 0.6909 | 0.6882 |
| 2020-21 | 0.6942 | 0.6917 |
| 2021-22 | 0.6809 | 0.6817 |
| 2022-23 | 0.6755 | 0.6676 |
| 2023-24 | 0.6837 | 0.6842 |
| 2024-25 | 0.6899 | 0.6875 |
| 2025-26 | 0.6838 | 0.677 |
| 2026-27 | 0.6807 | 0.6794 |

### Góly proti kurzům sázkovek (5650 zápasů s poločíselnou čárou; čáry {5.5: 2348, 6.5: 3286, 7.5: 15, 8.5: 1})

- Trh (bez marže): log-loss 0.6908, úspěšnost 53.1 %, over padl v 49.6 %, marže 4.5 %
- goals_baseline: log-loss 0.6952, úspěšnost 51.3 %
- goals_v1: log-loss 0.6919, úspěšnost 52.9 %

| Model | Min. výhoda | Sázek | Úspěšnost | Zisk (j.) | ROI |
|---|---|---|---|---|---|
| goals_baseline | 0 % | 3557 | 49.9 % | -125.92 | -3.5 % |
| goals_baseline | 2 % | 2676 | 49.7 % | -81.66 | -3.0 % |
| goals_baseline | 3 % | 2307 | 49.1 % | -84.97 | -3.7 % |
| goals_baseline | 5 % | 1744 | 48.4 % | -60.98 | -3.5 % |
| goals_baseline | 8 % | 1151 | 47.4 % | -43.09 | -3.7 % |
| goals_v1 | 0 % | 3819 | 51.3 % | -23.79 | -0.6 % |
| goals_v1 | 2 % | 3047 | 51.7 % | 17.11 | 0.6 % |
| goals_v1 | 3 % | 2694 | 51.9 % | 30.06 | 1.1 % |
| goals_v1 | 5 % | 2033 | 52.8 % | 64.47 | 3.2 % |
| goals_v1 | 8 % | 1261 | 51.6 % | 21.24 | 1.7 % |

## Naučené váhy goals-v1 (Poisson, poslední přepočet)

- intercept: +0.2618
- is_home: +0.0658
- att_ev10: +0.1449
- att_ev40: +0.0078
- def_ev10: +0.2847
- def_ev40: -0.0646
- att_pp: +0.1341
- def_pk: +0.0573
- gf40: +0.0556
- ga40: +0.0484
- opp_goalie: +0.2274
- lineup_att: +0.1811
- lineup_def: -0.0453
- b2b_me: -0.0632
- b2b_opp: +0.0453
- league_gf: -0.1612

## Proti závěrečným kurzům (8831 zápasů s kurzem)

- Trh (bez marže): log-loss 0.6592, úspěšnost 60.7 %, průměrná marže 3.6 %
- home_rate: log-loss 0.69084, úspěšnost 53.5 %
- core43se_v1_0_nogoalie: log-loss 0.67828, úspěšnost 57.5 %
- elo538: log-loss 0.66956, úspěšnost 58.7 %
- core43se_v2_kandidat: log-loss 0.66197, úspěšnost 59.4 %
- ensemble_v2_elo: log-loss 0.6641, úspěšnost 59.2 %
- core43se_v2_2_kandidat: log-loss 0.66189, úspěšnost 59.5 %
- core43se_v2_3_styly: log-loss 0.66199, úspěšnost 59.3 %
- core43se_v2_5_sestavy: log-loss 0.66093, úspěšnost 59.9 %
- core43se_v2_6_minuty: log-loss 0.66089, úspěšnost 59.9 %
- goals_baseline: log-loss 0.69167, úspěšnost 53.3 %
- goals_v1: log-loss 0.66956, úspěšnost 58.8 %

### Simulace sázek (1 jednotka, závěrečný kurz)

| Model | Min. výhoda | Sázek | Úspěšnost | Zisk (j.) | ROI |
|---|---|---|---|---|---|
| home_rate | 0 % | 8831 | 39.9 % | -511.92 | -5.8 % |
| home_rate | 2 % | 7662 | 38.6 % | -464.72 | -6.1 % |
| home_rate | 3 % | 7128 | 38.1 % | -422.96 | -5.9 % |
| home_rate | 5 % | 6052 | 36.5 % | -427.32 | -7.1 % |
| home_rate | 8 % | 4506 | 34.5 % | -333.84 | -7.4 % |
| core43se_v1_0_nogoalie | 0 % | 8831 | 42.5 % | -432.99 | -4.9 % |
| core43se_v1_0_nogoalie | 2 % | 7020 | 40.8 % | -401.94 | -5.7 % |
| core43se_v1_0_nogoalie | 3 % | 6188 | 39.4 % | -443.67 | -7.2 % |
| core43se_v1_0_nogoalie | 5 % | 4670 | 38.6 % | -287.06 | -6.2 % |
| core43se_v1_0_nogoalie | 8 % | 2761 | 36.9 % | -202.61 | -7.3 % |
| elo538 | 0 % | 8831 | 46.7 % | -524.83 | -5.9 % |
| elo538 | 2 % | 6525 | 46.0 % | -368.73 | -5.7 % |
| elo538 | 3 % | 5439 | 45.1 % | -333.09 | -6.1 % |
| elo538 | 5 % | 3556 | 43.2 % | -251.86 | -7.1 % |
| elo538 | 8 % | 1602 | 41.3 % | -93.93 | -5.9 % |
| core43se_v2_kandidat | 0 % | 8831 | 50.5 % | -275.49 | -3.1 % |
| core43se_v2_kandidat | 2 % | 5415 | 50.8 % | -114.63 | -2.1 % |
| core43se_v2_kandidat | 3 % | 4062 | 51.1 % | -74.8 | -1.8 % |
| core43se_v2_kandidat | 5 % | 1986 | 51.4 % | 0.09 | 0.0 % |
| core43se_v2_kandidat | 8 % | 513 | 50.9 % | 13.72 | 2.7 % |
| ensemble_v2_elo | 0 % | 8831 | 47.7 % | -431.36 | -4.9 % |
| ensemble_v2_elo | 2 % | 5562 | 46.9 % | -252.87 | -4.5 % |
| ensemble_v2_elo | 3 % | 4186 | 46.7 % | -169.77 | -4.1 % |
| ensemble_v2_elo | 5 % | 2054 | 44.9 % | -98.55 | -4.8 % |
| ensemble_v2_elo | 8 % | 552 | 42.8 % | -26.04 | -4.7 % |
| core43se_v2_2_kandidat | 0 % | 8831 | 51.0 % | -174.05 | -2.0 % |
| core43se_v2_2_kandidat | 2 % | 5705 | 51.3 % | -59.93 | -1.1 % |
| core43se_v2_2_kandidat | 3 % | 4348 | 50.9 % | -99.33 | -2.3 % |
| core43se_v2_2_kandidat | 5 % | 2230 | 52.1 % | 20.87 | 0.9 % |
| core43se_v2_2_kandidat | 8 % | 630 | 51.6 % | 24.26 | 3.9 % |
| core43se_v2_3_styly | 0 % | 8831 | 50.3 % | -285.09 | -3.2 % |
| core43se_v2_3_styly | 2 % | 5448 | 50.9 % | -96.92 | -1.8 % |
| core43se_v2_3_styly | 3 % | 4076 | 50.9 % | -83.68 | -2.1 % |
| core43se_v2_3_styly | 5 % | 1996 | 51.3 % | -1.19 | -0.1 % |
| core43se_v2_3_styly | 8 % | 523 | 50.1 % | 7.43 | 1.4 % |
| core43se_v2_5_sestavy | 0 % | 8831 | 52.6 % | -222.57 | -2.5 % |
| core43se_v2_5_sestavy | 2 % | 5482 | 53.9 % | -76.77 | -1.4 % |
| core43se_v2_5_sestavy | 3 % | 4021 | 54.5 % | -6.96 | -0.2 % |
| core43se_v2_5_sestavy | 5 % | 1921 | 55.4 % | 27.28 | 1.4 % |
| core43se_v2_5_sestavy | 8 % | 436 | 54.6 % | 12.74 | 2.9 % |
| core43se_v2_6_minuty | 0 % | 8831 | 52.9 % | -155.92 | -1.8 % |
| core43se_v2_6_minuty | 2 % | 5486 | 53.8 % | -79.71 | -1.5 % |
| core43se_v2_6_minuty | 3 % | 4059 | 54.2 % | -47.93 | -1.2 % |
| core43se_v2_6_minuty | 5 % | 1927 | 55.6 % | 27.04 | 1.4 % |
| core43se_v2_6_minuty | 8 % | 445 | 56.6 % | 27.89 | 6.3 % |
| goals_baseline | 0 % | 8831 | 40.1 % | -491.22 | -5.6 % |
| goals_baseline | 2 % | 7671 | 38.5 % | -503.85 | -6.6 % |
| goals_baseline | 3 % | 7119 | 37.9 % | -466.6 | -6.6 % |
| goals_baseline | 5 % | 6033 | 36.4 % | -439.01 | -7.3 % |
| goals_baseline | 8 % | 4482 | 34.7 % | -315.89 | -7.0 % |
| goals_v1 | 0 % | 8831 | 42.2 % | -433.97 | -4.9 % |
| goals_v1 | 2 % | 6867 | 41.1 % | -251.56 | -3.7 % |
| goals_v1 | 3 % | 5965 | 40.3 % | -229.69 | -3.9 % |
| goals_v1 | 5 % | 4315 | 38.7 % | -148.3 | -3.4 % |
| goals_v1 | 8 % | 2366 | 37.4 % | -30.15 | -1.3 % |

## Po sezónách (log-loss / úspěšnost)

| Sezóna | home_rate | core43se_v1_0_nogoalie | elo538 | core43se_v2_kandidat | ensemble_v2_elo | core43se_v2_2_kandidat | core43se_v2_3_styly | core43se_v2_5_sestavy | core43se_v2_6_minuty | goals_baseline | goals_v1 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2019-20 | 0.69158 / 53.2 % | 0.6893 / 54.5 % | 0.68211 / 54.7 % | 0.6792 / 55.7 % | 0.6796 / 55.6 % | 0.67953 / 56.3 % | 0.67935 / 55.2 % | 0.67978 / 55.6 % | 0.67998 / 55.0 % | 0.69403 / 53.2 % | 0.68811 / 54.8 % |
| 2020-21 | 0.6912 / 53.3 % | 0.68298 / 56.9 % | 0.6641 / 59.9 % | 0.65879 / 61.0 % | 0.66018 / 60.2 % | 0.65815 / 60.6 % | 0.6587 / 61.2 % | 0.65712 / 62.2 % | 0.6566 / 62.4 % | 0.69255 / 53.3 % | 0.67683 / 56.4 % |
| 2021-22 | 0.6911 / 53.4 % | 0.65973 / 62.7 % | 0.6541 / 62.7 % | 0.6413 / 64.6 % | 0.64608 / 64.5 % | 0.64206 / 64.8 % | 0.64128 / 64.7 % | 0.63994 / 63.5 % | 0.63863 / 64.7 % | 0.69156 / 53.2 % | 0.66174 / 61.2 % |
| 2022-23 | 0.69322 / 52.0 % | 0.66951 / 58.6 % | 0.66513 / 60.2 % | 0.65618 / 60.5 % | 0.65855 / 60.6 % | 0.65591 / 60.1 % | 0.6563 / 60.1 % | 0.65467 / 60.8 % | 0.65513 / 60.7 % | 0.69511 / 51.1 % | 0.66413 / 59.9 % |
| 2023-24 | 0.69002 / 54.0 % | 0.67637 / 59.0 % | 0.66309 / 60.1 % | 0.65783 / 59.8 % | 0.65868 / 60.2 % | 0.65612 / 59.7 % | 0.65776 / 59.7 % | 0.65639 / 61.2 % | 0.65662 / 61.2 % | 0.69125 / 53.8 % | 0.66363 / 59.6 % |
| 2024-25 | 0.68563 / 56.7 % | 0.67843 / 56.2 % | 0.6648 / 59.2 % | 0.6611 / 59.2 % | 0.6613 / 59.8 % | 0.66118 / 59.8 % | 0.66118 / 59.2 % | 0.65951 / 59.3 % | 0.65959 / 59.5 % | 0.68492 / 56.7 % | 0.66354 / 61.5 % |
| 2025-26 | 0.69276 / 52.3 % | 0.69196 / 54.6 % | 0.69319 / 54.0 % | 0.68329 / 54.3 % | 0.68638 / 53.6 % | 0.68441 / 54.9 % | 0.68322 / 54.0 % | 0.68238 / 55.6 % | 0.68303 / 55.1 % | 0.69322 / 52.0 % | 0.67749 / 55.8 % |
| 2026-27 | 0.6929 / 52.2 % | 0.68579 / 56.1 % | 0.67019 / 57.8 % | 0.65465 / 61.7 % | 0.66062 / 59.1 % | 0.65358 / 60.9 % | 0.65478 / 61.7 % | 0.65546 / 62.6 % | 0.65481 / 61.7 % | 0.69121 / 51.7 % | 0.66154 / 61.5 % |
