"""CORE 4.3 SE v2 – kandidát (etapa 2–4), zatím jen ve zpětném testu.

Složky (převzaté ověřené metody):
  * Elo podle FiveThirtyEight
  * síla týmu z vlastních xG, průběžně se měnící (exponenciální váhy, krátký i dlouhý horizont),
    zvlášť hra 5 na 5 a přesilovky / oslabení (Petrův CORE 3.3 + Buttrey)
  * góly (forma) jako doplněk
  * brankář: GSAx z vlastního xG, více sezón s útlumem, stažení malého vzorku k nule (k = 800 střel)
  * druhý zápas za dva dny (back-to-back)
Váhy se neurčují od oka: logistická regrese se průběžně učí jen na dřívějších zápasech.
"""
from __future__ import annotations

import math
from collections import defaultdict

from core43se import engine as E

from .models import Elo538

STATS = ["ev_xgf", "ev_xga", "pp_xgf", "pk_xga", "gf", "ga"]
HORIZONS = (10, 40)
GK_PRIOR, GK_HALF_SHOTS, SHOTS_PER_GAME = 800.0, 3000.0, 30.0
SEASON_SHRINK = 0.5
REFIT_EVERY = 250
MIN_TRAIN = 600

FEATURES = ["elo", "ev10", "ev40", "st40", "goals40", "goalie", "b2b_home", "b2b_away"]


class TeamForm:
    def __init__(self, horizons=HORIZONS, stats=STATS):
        self.horizons = tuple(horizons)
        self.v = {h: {} for h in self.horizons}
        self.league = {s: None for s in stats}

    def get(self, h, team, stat):
        return self.v[h].get(team, {}).get(stat, self.league[stat] or 0.0)

    def update(self, team, vals):
        for s, x in vals.items():
            self.league[s] = x if self.league[s] is None else 0.995 * self.league[s] + 0.005 * x
        for h in self.horizons:
            a = 1 - 0.5 ** (1 / h)
            d = self.v[h].setdefault(team, {})
            for s, x in vals.items():
                d[s] = x if s not in d else (1 - a) * d[s] + a * x

    def new_season(self):
        for h in self.horizons:
            for d in self.v[h].values():
                for s in d:
                    if self.league[s] is not None:
                        d[s] = self.league[s] + SEASON_SHRINK * (d[s] - self.league[s])


class Goalies:
    """Útlumem vážené součty (xGA, GA, střely) pro každého brankáře."""

    def __init__(self, prior=None):
        self.g = {}
        self.prior = GK_PRIOR if prior is None else prior

    def rate(self, gid):
        if not gid or str(gid) not in self.g:
            return 0.0
        xga, ga, n = self.g[str(gid)]
        return (xga - ga) / (n + self.prior)          # zachráněné góly navíc na střelu, stažené k 0

    def update(self, gid, xga, ga, n):
        old = self.g.get(gid, [0.0, 0.0, 0.0])
        keep = 0.5 ** (n / GK_HALF_SHOTS)
        self.g[gid] = [old[0] * keep + xga, old[1] * keep + ga, old[2] * keep + n]


class Core43SEv2:
    name = "core43se_v2_kandidat"
    features = FEATURES

    def __init__(self, xg_games: dict):
        self.xg = xg_games
        self.elo = Elo538()
        self.form = TeamForm()
        self.gk = Goalies()
        self.season = None
        self.last_start = {}
        self.rows, self.ys = [], []
        self.model = None
        self.since_fit = 0
        self.coef = None

    def _season(self, g):
        if self.season is not None and g["season"] != self.season:
            self.form.new_season()
        self.season = g["season"]

    def feats(self, g):
        x = self.xg.get(g["id"])
        if x is None:
            return None
        h, a = g["home"], g["away"]
        F = self.form

        def net(team, hz, f, ag):
            return F.get(hz, team, f) - F.get(hz, team, ag)

        kick = E.parse(g["start"])
        b2b = {t: bool(self.last_start.get(t) and (kick - self.last_start[t]).total_seconds() / 3600 < E.B2B_HOURS)
               for t in (h, a)}
        st = x.get("starters", {})
        return [
            (self.elo.rating(h) - self.elo.rating(a)) / 100.0,
            net(h, 10, "ev_xgf", "ev_xga") - net(a, 10, "ev_xgf", "ev_xga"),
            net(h, 40, "ev_xgf", "ev_xga") - net(a, 40, "ev_xgf", "ev_xga"),
            (F.get(40, h, "pp_xgf") - F.get(40, h, "pk_xga")) - (F.get(40, a, "pp_xgf") - F.get(40, a, "pk_xga")),
            net(h, 40, "gf", "ga") - net(a, 40, "gf", "ga"),
            (self.gk.rate(st.get("home")) - self.gk.rate(st.get("away"))) * SHOTS_PER_GAME,
            float(b2b[h]), float(b2b[a]),
        ]

    def predict(self, g):
        self._season(g)
        self.elo._season(g)
        f = self.feats(g)
        self._pending = f
        if f is None or self.model is None:
            return None
        return float(self.model.predict_proba([f])[0][1])

    def _fit(self):
        from sklearn.linear_model import LogisticRegression
        m = LogisticRegression(C=0.5, max_iter=2000)
        m.fit(self.rows, self.ys)
        self.model = m
        self.coef = dict(zip(["intercept"] + self.features, [float(m.intercept_[0])] + [float(c) for c in m.coef_[0]]))
        self.since_fit = 0

    def update(self, g):
        f = getattr(self, "_pending", None)
        if f is not None:
            self.rows.append(f)
            self.ys.append(g["homeWin"])
            self.since_fit += 1
            if len(self.rows) >= MIN_TRAIN and (self.model is None or self.since_fit >= REFIT_EVERY):
                self._fit()
        self._pending = None
        self.elo.update(g)
        x = self.xg.get(g["id"])
        h, a = g["home"], g["away"]
        if x:
            for team, me, op in ((h, "h", "a"), (a, "a", "h")):
                self.form.update(team, {
                    "ev_xgf": x.get(f"{me}_xg_ev", 0.0), "ev_xga": x.get(f"{op}_xg_ev", 0.0),
                    "pp_xgf": x.get(f"{me}_xg_pp", 0.0), "pk_xga": x.get(f"{op}_xg_pp", 0.0),
                    "gf": g["homeGoals"] if me == "h" else g["awayGoals"],
                    "ga": g["awayGoals"] if me == "h" else g["homeGoals"],
                })
            for gid, (xga, ga, n) in x.get("goalies", {}).items():
                self.gk.update(gid, xga, ga, n)
        kick = E.parse(g["start"])
        self.last_start[h] = self.last_start[a] = kick


FEATURES_V22 = FEATURES + ["ev5", "goals5", "goals10", "home_edge"]
HOME_WINDOW = 400          # posledních N zápasů ligy pro aktuální výhodu domácích


class Core43SEv22(Core43SEv2):
    """Kandidát v2.2 = v2 + Petrovy prvky: krátká forma (5 zápasů), forma z gólů na 10 zápasů
    a aktuální výhoda domácího prostředí v lize (podíl výher domácích za posledních 400 zápasů)."""
    name = "core43se_v2_2_kandidat"
    features = FEATURES_V22

    def __init__(self, xg_games: dict):
        super().__init__(xg_games)
        self.form = TeamForm((5, 10, 40))
        self.home_hist = []

    def feats(self, g):
        base = super().feats(g)
        if base is None:
            return None
        h, a, F = g["home"], g["away"], self.form

        def net(team, hz, f, ag):
            return F.get(hz, team, f) - F.get(hz, team, ag)

        hw = self.home_hist[-HOME_WINDOW:]
        edge = (sum(hw) / len(hw) - 0.535) if len(hw) >= 100 else 0.0
        return base + [
            net(h, 5, "ev_xgf", "ev_xga") - net(a, 5, "ev_xgf", "ev_xga"),
            net(h, 5, "gf", "ga") - net(a, 5, "gf", "ga"),
            net(h, 10, "gf", "ga") - net(a, 10, "gf", "ga"),
            edge * 10,
        ]

    def update(self, g):
        super().update(g)
        self.home_hist.append(g["homeWin"])


STYLE = ["sf", "sa", "hdf", "hda", "rushf", "rusha", "qf", "qa"]
FEATURES_V23 = FEATURES + ["m_volume", "m_danger", "m_rush", "m_quality"]


class Core43SEv23(Core43SEv2):
    """Kandidát v2.3 = v2 + párování herních stylů (Petrův dotaz).
    Styl týmu 5 na 5 (40 zápasů): objem střel, nebezpečné šance (xG >= 0,15), rychlé útoky, kvalita střely.
    Párování = (můj útok nad průměrem) x (soupeřova obrana nad průměrem), domácí minus hosté."""
    name = "core43se_v2_3_styly"
    features = FEATURES_V23

    def __init__(self, xg_games: dict):
        super().__init__(xg_games)
        self.style = TeamForm((40,), STYLE)

    def _season(self, g):
        if self.season is not None and g["season"] != self.season:
            self.style.new_season()
        super()._season(g)

    def feats(self, g):
        base = super().feats(g)
        if base is None:
            return None
        h, a, S = g["home"], g["away"], self.style

        def z(team, k):
            lg = S.league[k]
            return (S.get(40, team, k) - lg) / lg if lg else 0.0

        def match(f, ag):
            return z(h, f) * z(a, ag) - z(a, f) * z(h, ag)

        return base + [match("sf", "sa") * 10, match("hdf", "hda") * 10,
                       match("rushf", "rusha") * 10, match("qf", "qa") * 10]

    def update(self, g):
        super().update(g)
        x = self.xg.get(g["id"])
        if not x:
            return
        for team, me, op in ((g["home"], "h", "a"), (g["away"], "a", "h")):
            sf, sa = x.get(f"{me}_ev_sf", 0.0), x.get(f"{op}_ev_sf", 0.0)
            vals = {"sf": sf, "sa": sa, "hdf": x.get(f"{me}_ev_hd", 0.0), "hda": x.get(f"{op}_ev_hd", 0.0),
                    "rushf": x.get(f"{me}_ev_rush", 0.0), "rusha": x.get(f"{op}_ev_rush", 0.0)}
            if sf:
                vals["qf"] = x.get(f"{me}_xg_ev", 0.0) / sf
            if sa:
                vals["qa"] = x.get(f"{op}_xg_ev", 0.0) / sa
            self.style.update(team, vals)


FEATURES_V25 = FEATURES + ["lineup_delta", "lineup_raw"]
PL_HALF, PL_PRIOR_GAMES, LINEUP_HALF = 40.0, 8.0, 10.0


class Core43SEv25(Core43SEv2):
    """Kandidát v2.5 = v2 + síla sestavy (kdo skutečně nastoupil).
    Hodnota hráče = jeho individuální xG na zápas (útlum, malý vzorek stažený k průměru ligy).
    Síla sestavy = součet hodnot nastoupivších bruslařů; lineup_delta = dnešní sestava minus obvyklá
    sestava týmu (chybí-li hvězda, klesne). Soupiska je známá před zápasem (rozbruslení)."""
    name = "core43se_v2_5_sestavy"
    features = FEATURES_V25

    def __init__(self, xg_games: dict):
        super().__init__(xg_games)
        self.pl = {}                  # hráč -> [útlumem vážený součet ixG, vážený počet zápasů]
        self.pl_mean = 0.12
        self.usual = {}               # tým -> obvyklá síla sestavy (EWMA)

    def value(self, pid):
        s, n = self.pl.get(pid, (0.0, 0.0))
        return (s + PL_PRIOR_GAMES * self.pl_mean) / (n + PL_PRIOR_GAMES)

    def strength(self, ids):
        return sum(self.value(str(p)) for p in ids)

    def feats(self, g):
        base = super().feats(g)
        if base is None:
            return None
        r = (self.xg.get(g["id"]) or {}).get("roster")
        if not r:
            return base + [0.0, 0.0]
        sh, sa = self.strength(r["h"]), self.strength(r["a"])
        uh, ua = self.usual.get(g["home"], sh), self.usual.get(g["away"], sa)
        return base + [(sh - uh) - (sa - ua), sh - sa]

    def update(self, g):
        super().update(g)
        x = self.xg.get(g["id"]) or {}
        r = x.get("roster")
        if not r:
            return
        for team, side in ((g["home"], "h"), (g["away"], "a")):
            st = self.strength(r[side])
            a = 1 - 0.5 ** (1 / LINEUP_HALF)
            self.usual[team] = st if team not in self.usual else (1 - a) * self.usual[team] + a * st
        keep = 0.5 ** (1 / PL_HALF)
        ix = x.get("ixg", {})
        tot = 0.0
        for side in ("h", "a"):
            for p in r[side]:
                v = ix.get(str(p), 0.0)
                tot += v
                s, n = self.pl.get(str(p), (0.0, 0.0))
                self.pl[str(p)] = (s * keep + v, n * keep + 1)
        cnt = len(r["h"]) + len(r["a"])
        if cnt:
            self.pl_mean = 0.998 * self.pl_mean + 0.002 * (tot / cnt)


FEATURES_V26 = FEATURES_V25 + ["fwd_min_delta", "def_min_delta"]
TOI_HALF = 15.0


class Core43SEv26(Core43SEv25):
    """Kandidát v2.6 = v2.5 + vytížení hráčů (odehrané minuty).
    Důležitost hráče = jeho obvyklé minuty v zápasech, kdy hrál (trenér dává nejvíc minut nejlepším,
    i obráncům). Pro dnešní sestavu: součet obvyklých minut nastoupivších útočníků / obránců
    minus obvyklý součet týmu. Chybí-li obránce s 24 minutami, klesne def_min_delta."""
    name = "core43se_v2_6_minuty"
    features = FEATURES_V26

    def __init__(self, xg_games: dict):
        super().__init__(xg_games)
        self.toi = {}                 # hráč -> obvyklé minuty (EWMA, jen odehrané zápasy)
        self.usual_min = {}           # (tým, F/D) -> obvyklý součet minut sestavy

    def lineup_min(self, ids, pos):
        vals = sorted((self.toi.get(p, 0.0) for p in ids), reverse=True)
        top = vals[:12] if pos == "F" else vals[:6]
        return sum(top) / 60.0

    def _toi_sides(self, g):
        """Kdo nastoupil (podle soupisky z boxscore) – známé před zápasem."""
        t = (self.xg.get(g["id"]) or {}).get("toi")
        return t

    def feats(self, g):
        base = super().feats(g)
        if base is None:
            return None
        t = self._toi_sides(g)
        if not t:
            return base + [0.0, 0.0]
        out = []
        for pos in ("F", "D"):
            h = self.lineup_min(t["h"][pos], pos)
            a = self.lineup_min(t["a"][pos], pos)
            uh = self.usual_min.get((g["home"], pos), h)
            ua = self.usual_min.get((g["away"], pos), a)
            out.append(((h - uh) - (a - ua)) / 10.0)
        return base + out

    def update(self, g):
        super().update(g)
        t = (self.xg.get(g["id"]) or {}).get("toi")
        if not t:
            return
        a = 1 - 0.5 ** (1 / LINEUP_HALF)
        for team, side in ((g["home"], "h"), (g["away"], "a")):
            for pos in ("F", "D"):
                st = self.lineup_min(t[side][pos], pos)
                k = (team, pos)
                self.usual_min[k] = st if k not in self.usual_min else (1 - a) * self.usual_min[k] + a * st
        b = 1 - 0.5 ** (1 / TOI_HALF)
        for side in ("h", "a"):
            for pos in ("F", "D"):
                for p, sec in t[side][pos].items():
                    self.toi[p] = sec if p not in self.toi else (1 - b) * self.toi[p] + b * sec


class EnsembleV2Elo:
    """Průměr kandidáta v2 a Elo (průměr modelů pomáhal v BenDelab)."""
    name = "ensemble_v2_elo"

    def __init__(self, v2, elo):
        self.v2, self.elo = v2, elo

    def predict(self, g):
        p2 = self.v2.last
        pe = self.elo.last
        if p2 is None or pe is None:
            return None
        return (p2 + pe) / 2

    def update(self, g):
        pass


class Tracked:
    """Obal, který si pamatuje poslední predikci (pro ensemble)."""

    def __init__(self, m):
        self.m, self.name, self.last = m, m.name, None

    def predict(self, g):
        self.last = self.m.predict(g)
        return self.last

    def update(self, g):
        self.m.update(g)


class Core43SEv25Gk(Core43SEv25):
    """Zkušebně (backtest-v2.13, Petr 11. 12. „brankář je zásadní“): v2.5 s méně staženým hodnocením brankáře.
    V2.5 mění šanci při výměně brankáře jen o ~0,3–0,7 procentního bodu (hodnocení stažené k průměru 800 střelami).
    Jen pro backtest – živý ani stínový model se nemění."""
    name = "core43se_v2_5_gk250"

    def __init__(self, xg_games: dict):
        super().__init__(xg_games)
        self.gk = Goalies(prior=250.0)


class Core43SEv25NoGk(Core43SEv25):
    """Zkušebně (backtest-v2.14): v2.5 úplně bez brankáře – kolik brankář v modelu opravdu přidává."""
    name = "core43se_v2_5_bez_brankare"

    def feats(self, g):
        f = super().feats(g)
        if f is None:
            return None
        f = list(f); f[5] = 0.0      # 6. vlastnost = brankáři
        return f


class Core43SEv25Gk1(Core43SEv25):
    """Zkušebně (backtest-v2.14): brankář skoro nestažený (prior 50 střel) – horní hranice „brankář váží hodně“."""
    name = "core43se_v2_5_gk50"

    def __init__(self, xg_games: dict):
        super().__init__(xg_games)
        self.gk = Goalies(prior=50.0)


def build_models(xg_games):
    from .models import Core43SEv10, HomeRate
    v2 = Tracked(Core43SEv2(xg_games))
    elo = Tracked(Elo538())
    return [HomeRate(), Core43SEv10(), elo, v2, EnsembleV2Elo(v2, elo), Core43SEv22(xg_games),
            Core43SEv23(xg_games), Core43SEv25(xg_games),
            Core43SEv26(xg_games), Core43SEv25Gk(xg_games), Core43SEv25NoGk(xg_games), Core43SEv25Gk1(xg_games)]


def logit(p):
    p = min(max(p, 1e-6), 1 - 1e-6)
    return math.log(p / (1 - p))
