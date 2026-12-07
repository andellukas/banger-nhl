"""goals-v1: model počtu gólů (tipy víc/méně) nad stavem CORE 4.3 SE v2.5.

Pro každý tým: očekávané góly v základní hrací době μ z Poissonovy regrese (útok proti obraně soupeře
z xG 5 na 5 a přesilovek, góly, brankář soupeře GSAx, síla sestavy, back-to-back, průměr ligy).
Konečné skóre (jak ho počítají sázkovky) = góly v základní době + 1, pokud je po 60 minutách remíza
(rozhodující gól v prodloužení / nájezdech). Z toho P(celkem > 5,5), P(> 6,5) a P(výhra domácích).
Učí se walk-forward jen na dřívějších zápasech, přepočet vah každých 250 zápasů.
"""
from __future__ import annotations

import math

from core43se import engine as E

from .models_v2 import MIN_TRAIN, REFIT_EVERY, SHOTS_PER_GAME, Core43SEv25

GOAL_FEATURES = ["is_home", "att_ev10", "att_ev40", "def_ev10", "def_ev40", "att_pp", "def_pk",
                 "gf40", "ga40", "opp_goalie", "lineup_att", "lineup_def", "b2b_me", "b2b_opp", "league_gf"]
LINES = (5.5, 6.5)
MAXG = 15


def reg_goals(g):
    """Góly v základní hrací době (bez rozhodujícího gólu v prodloužení / nájezdech)."""
    h, a = g["homeGoals"], g["awayGoals"]
    if g.get("period") == "OT":
        h, a = (h - 1, a) if h > a else (h, a - 1)
    return max(h, 0), max(a, 0)


def pois(mu):
    out, p = [], math.exp(-mu)
    for k in range(MAXG + 1):
        out.append(p)
        p *= mu / (k + 1)
    return out


def score_probs(mu_h, mu_a):
    """P(celkem > čára) pro LINES, P(výhra domácích), očekávaný počet gólů (konečné skóre)."""
    ph, pa = pois(mu_h), pois(mu_a)
    over = {L: 0.0 for L in LINES}
    win = tie = 0.0
    for i, x in enumerate(ph):
        for j, y in enumerate(pa):
            p = x * y
            tot = i + j + (1 if i == j else 0)
            for L in LINES:
                if tot > L:
                    over[L] += p
            if i > j:
                win += p
            elif i == j:
                tie += p
    share = mu_h / (mu_h + mu_a) if mu_h + mu_a > 0 else 0.5
    return over, win + tie * share, mu_h + mu_a + tie


class GoalsV1(Core43SEv25):
    name = "goals_v1"
    features = GOAL_FEATURES

    def __init__(self, xg_games: dict):
        super().__init__(xg_games)
        self.grows, self.gys = [], []
        self.gmodel = None
        self.gsince = 0
        self.league_gf = 3.0
        self.last = None
        self.gcoef = None

    def side_feats(self, g, me, op, is_home, b2b, lineup):
        F = self.form
        st = (self.xg.get(g["id"]) or {}).get("starters", {})
        opp_gk = st.get("away" if is_home else "home")
        return [
            float(is_home),
            F.get(10, me, "ev_xgf"), F.get(40, me, "ev_xgf"),
            F.get(10, op, "ev_xga"), F.get(40, op, "ev_xga"),
            F.get(40, me, "pp_xgf"), F.get(40, op, "pk_xga"),
            F.get(40, me, "gf"), F.get(40, op, "ga"),
            -self.gk.rate(opp_gk) * SHOTS_PER_GAME,
            lineup[0], lineup[1],
            float(b2b[me]), float(b2b[op]),
            self.league_gf,
        ]

    def gfeats(self, g):
        if self.xg.get(g["id"]) is None:
            return None
        h, a = g["home"], g["away"]
        kick = E.parse(g["start"])
        b2b = {t: bool(self.last_start.get(t) and (kick - self.last_start[t]).total_seconds() / 3600 < E.B2B_HOURS)
               for t in (h, a)}
        r = (self.xg.get(g["id"]) or {}).get("roster")
        if r:
            sh, sa = self.strength(r["h"]), self.strength(r["a"])
            dh, da = sh - self.usual.get(h, sh), sa - self.usual.get(a, sa)
        else:
            dh = da = 0.0
        return (self.side_feats(g, h, a, True, b2b, (dh, da)),
                self.side_feats(g, a, h, False, b2b, (da, dh)))

    def predict(self, g):
        super().predict(g)                      # sezóna, Elo a stav v2.5 (vlastní tip v2.5 nepoužijeme)
        f = self.gfeats(g)
        self._gpending = f
        self.last = None
        if f is None or self.gmodel is None:
            return None
        mu_h, mu_a = (float(x) for x in self.gmodel.predict([f[0], f[1]]))
        over, p_home, exp_tot = score_probs(mu_h, mu_a)
        self.last = {"mu": (mu_h, mu_a), "over": over, "exp": exp_tot}
        return p_home

    def _gfit(self):
        from sklearn.linear_model import PoissonRegressor
        m = PoissonRegressor(alpha=1e-3, max_iter=1000)
        m.fit(self.grows, self.gys)
        self.gmodel = m
        self.gcoef = dict(zip(["intercept"] + GOAL_FEATURES, [float(m.intercept_)] + [float(c) for c in m.coef_]))
        self.gsince = 0

    def update(self, g):
        f = getattr(self, "_gpending", None)
        rh, ra = reg_goals(g)
        if f is not None:
            self.grows += [f[0], f[1]]
            self.gys += [rh, ra]
            self.gsince += 1
            if len(self.grows) >= 2 * MIN_TRAIN and (self.gmodel is None or self.gsince >= REFIT_EVERY):
                self._gfit()
        self._gpending = None
        self.league_gf = 0.995 * self.league_gf + 0.005 * (rh + ra) / 2
        super().update(g)


class GoalsBaseline:
    """Srovnání: jen průměr ligy (stejné μ pro oba týmy + malá výhoda domácích)."""
    name = "goals_baseline"

    def __init__(self):
        self.h, self.a, self.n = 3.0, 2.8, 0
        self.last = None

    def predict(self, g):
        if self.n < 600:
            self.last = None
            return None
        over, p_home, exp_tot = score_probs(self.h, self.a)
        self.last = {"mu": (self.h, self.a), "over": over, "exp": exp_tot}
        return p_home

    def update(self, g):
        rh, ra = reg_goals(g)
        self.h = 0.995 * self.h + 0.005 * rh
        self.a = 0.995 * self.a + 0.005 * ra
        self.n += 1


def evaluate_goals(rows, names, test_from_code):
    """Log-loss a úspěšnost P(víc než čára) + průměrná chyba počtu gólů, celkem a po sezónách."""
    test = [r for r in rows if r["g"]["season"] >= test_from_code and all(r.get("goals", {}).get(n) for n in names)]
    if not test:
        return {}

    def summ(sel, n):
        out = {"games": len(sel)}
        for L in LINES:
            ll = acc = 0.0
            for r in sel:
                tot = r["g"]["homeScore"] + r["g"]["awayScore"]
                y = tot > L
                p = min(max(r["goals"][n]["over"][L], 1e-6), 1 - 1e-6)
                ll -= math.log(p if y else 1 - p)
                acc += (p > 0.5) == y
            out[f"over{L}"] = {"logLoss": round(ll / len(sel), 4), "accuracy": round(acc / len(sel), 4),
                               "baseRate": round(sum((r["g"]["homeScore"] + r["g"]["awayScore"]) > L for r in sel) / len(sel), 4)}
        out["maeTotal"] = round(sum(abs(r["goals"][n]["exp"] - (r["g"]["homeScore"] + r["g"]["awayScore"]))
                                    for r in sel) / len(sel), 3)
        return out

    res = {"overall": {n: summ(test, n) for n in names}, "bySeason": {}}
    for s in sorted({r["g"]["season"] for r in test}):
        sel = [r for r in test if r["g"]["season"] == s]
        res["bySeason"][str(s)] = {n: summ(sel, n) for n in names}
    return res
