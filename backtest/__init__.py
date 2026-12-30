"""BANGER CORE 4.3 SE – historický zpětný test (walk-forward).

Etapa 1 (backtest-v1): současný CORE 4.3 SE v1.0 bez brankáře, Elo (metodika FiveThirtyEight)
a domácí poměr, měřené na výsledcích i proti historickým závěrečným kurzům.
Etapa 2 (backtest-v2): vlastní xG ze všech střel, síla týmů z xG (5 na 5, přesilovky),
brankář z GSAx, kandidát CORE 4.3 SE v2 s vahami učenými z dat a průměr v2 + Elo.
backtest-v2.1: navíc games.csv s predikcí každého modelu pro každý zápas (srovnání s Petrovým archivem).
backtest-v2.2: kandidát v2.2 = v2 + krátká forma (5 zápasů), góly na 10 zápasů a aktuální výhoda domácích.
backtest-v2.3: kandidát v2.3 = v2 + párování herních stylů 5 na 5 (objem, nebezpečné šance, rychlé útoky, kvalita).
backtest-v2.4: kurzy navíc z ESPN core API (Caesars, MGM, ESPN BET…) pro sezóny od 2020-21.
backtest-v2.5: kandidát v2.5 = v2 + síla sestavy (soupiska zápasu, hodnota hráče z individuálního xG).
backtest-v2.6: kandidát v2.6 = v2.5 + vytížení hráčů (obvyklé minuty útočníků a obránců v dnešní sestavě).
shadow-v1.0 (backtest/shadow.py): stínové živé tipy v2 a v2.5 s kurzem, na větev shadow-data.
shadow-v1.3: navíc živé tipy na počet gólů goals-v1 (víc/méně proti čáře sázkovek).
shadow-v1.4: plný běh (vyhodnocení + přeučení) se spustí sám, když je uložený model starší než 110 min nebo mu chybí některý model (oprava: řetěz běhů po :15 nikdy nespustil plný režim, takže chyběly góly a vyhodnocení).
shadow-v1.2: řetěz běhů jako live.yml (cron GitHubu je nespolehlivý) + pojistka shadow-watchdog.yml.
shadow-v1.1: rychlý přepočet tipů každých 15 min v herním okně z uloženého modelu.
backtest-v2.7: model počtu gólů goals-v1 (Poisson nad stavem v2.5, víc/méně 5,5 a 6,5) proti průměru ligy.
backtest-v2.8: kurzy na počet gólů (ESPN) a srovnání goals-v1 s trhem + simulace sázek víc/méně.
backtest-v2.9: tipy na střelce scorers-v1 (šance hráče na gól) proti srovnání jen podle pozice a jen podle gólů na zápas.
backtest-v2.10: varianty tipů na střelce (ostřejší rozdělení, menší stažení k průměru) kvůli kalibraci u nejlepších střelců.
backtest-v2.11 / shadow-v1.7: scorers-v1.1 (ostřejší rozdělení 1,2, stažení 6 zápasů) – vybráno z variant v2.10.
shadow-v1.8: tipy na střelce se zapíšou i k zápasům, které už mají uložený tip (jinak by čekaly na změnu sestavy nebo kurzu).
shadow-v1.6: stínové tipy na střelce u každého zápasu a po zápase skuteční střelci.
Nic z tohoto balíčku nemění živou predikci ani archiv.
"""
BACKTEST_VERSION = "backtest-v2.16"   # v2.16: obdobi-v1.0 (vítěz a góly po sezónách a měsících); v2.15: myší díry (diry-v1); v2.14: + v2.5 bez brankáře a s prior 50; v2.13: core43se_v2_5_gk250 (méně stažené hodnocení brankáře, Petr 11. 12.)
