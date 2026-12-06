"""BANGER CORE 4.3 SE – historický zpětný test (walk-forward).

Etapa 1 (backtest-v1): současný CORE 4.3 SE v1.0 bez brankáře, Elo (metodika FiveThirtyEight)
a domácí poměr, měřené na výsledcích i proti historickým závěrečným kurzům.
Etapa 2 (backtest-v2): vlastní xG ze všech střel, síla týmů z xG (5 na 5, přesilovky),
brankář z GSAx, kandidát CORE 4.3 SE v2 s vahami učenými z dat a průměr v2 + Elo.
Nic z tohoto balíčku nemění živou predikci ani archiv.
"""
BACKTEST_VERSION = "backtest-v2"
