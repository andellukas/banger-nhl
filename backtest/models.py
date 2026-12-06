"""Modely pro zpětný test. Každý model dostává zápasy chronologicky:
predict(g) vidí jen to, co bylo známé před začátkem zápasu, update(g) až po něm."""
from __future__ import annotations

import math
from collections import defaultdict, deque

from core43se import engine as E


class HomeRate:
    """Základní srovnání: průběžný podíl výher domácích (bez týmových informací)."""
    name = "home_rate"

    def __init__(self):
        self.wins, self.n = 54.0, 100.0          # mírný počáteční odhad 54 %

    def predict(self, g):
        return self.wins / self.n

    def update(self, g):
        self.wins += g["homeWin"]
        self.n += 1


class Core43SEv10:
    """Přesná replika CORE 4.3 SE v1.0 (CORE 3.1 + back-to-back) bez brankářské korekce.

    Brankář se v historii vynechává, protože MoneyPuck dává jen souhrn celé sezóny
    (použití by znamenalo únik budoucích dat). Brankář přijde v etapě 3."""
    name = "core43se_v1_0_nogoalie"

    def __init__(self):
        self.season = None
        self.tot = defaultdict(lambda: {"gp": 0, "gf": 0, "ga": 0})
        self.recent = defaultdict(lambda: deque(maxlen=E.RECENT_N))
        self.last_start = {}

    def _season(self, g):
        if g["season"] != self.season:
            self.season = g["season"]
            self.tot.clear()
            self.recent.clear()

    def lambdas(self, g):
        self._season(g)
        h, a = g["home"], g["away"]
        th, ta = self.tot[h], self.tot[a]
        if not th["gp"] or not ta["gp"]:
            return None
        standings = {h: th, a: ta}
        rh, ra = self._recent(h), self._recent(a)
        la, lh, _ = E.base_lambdas(h, a, standings, rh, ra)
        kick = E.parse(g["start"])
        b2b = {}
        for t in (h, a):
            last = self.last_start.get(t)
            b2b[t] = bool(last and (kick - last).total_seconds() / 3600 < E.B2B_HOURS)
        return E.core43_lambdas(la, lh, None, None, b2b[a], b2b[h])

    def _recent(self, team):
        games = self.recent[team]
        if len(games) < E.RECENT_MIN:
            return None
        return {"gf": sum(x[0] for x in games) / len(games), "ga": sum(x[1] for x in games) / len(games),
                "games": len(games)}

    def predict(self, g):
        lam = self.lambdas(g)
        if lam is None:
            return None
        la, lh = lam
        return E.outcome(la, lh)["winHome"]

    def update(self, g):
        self._season(g)
        h, a = g["home"], g["away"]
        for team, gf, ga, sf, sa in ((h, g["homeGoals"], g["awayGoals"], g["homeScore"], g["awayScore"]),
                                     (a, g["awayGoals"], g["homeGoals"], g["awayScore"], g["homeScore"])):
            t = self.tot[team]
            t["gp"] += 1
            t["gf"] += gf
            t["ga"] += ga
            self.recent[team].append((sf, sa))
            self.last_start[team] = E.parse(g["start"])


class Elo538:
    """NHL Elo podle zveřejněné metodiky FiveThirtyEight / Neila Paina:
    K = 6, domácí +50, násobič podle rozdílu skóre, korekce autokorelace,
    mezi sezónami 70 % ratingu zůstává a 30 % se vrací k 1505."""
    name = "elo538"
    K, HOME, MEAN, CARRY, NEW_TEAM = 6.0, 50.0, 1505.0, 0.7, 1490.0

    def __init__(self):
        self.r = {}
        self.season = None

    def _season(self, g):
        if self.season is not None and g["season"] != self.season:
            self.r = {t: self.CARRY * v + (1 - self.CARRY) * self.MEAN for t, v in self.r.items()}
        self.season = g["season"]

    def rating(self, team):
        if team not in self.r:
            if team == "UTA" and "ARI" in self.r:      # Arizona se přestěhovala do Utahu (2024)
                self.r[team] = self.r.pop("ARI")
            else:
                # první sezóna: všichni na průměru; tým, který přibude později, začíná níž
                self.r[team] = self.MEAN if len(self.r) < 30 else self.NEW_TEAM
        return self.r[team]

    def diff(self, g):
        return self.rating(g["home"]) + self.HOME - self.rating(g["away"])

    def predict(self, g):
        self._season(g)
        return 1.0 / (10 ** (-self.diff(g) / 400.0) + 1.0)

    def update(self, g):
        self._season(g)
        p = self.predict(g)
        margin = max(1, abs(g["homeScore"] - g["awayScore"]))
        mov = 0.6686 * math.log(margin) + 0.8048
        d = self.diff(g)
        winner_diff = d if g["homeWin"] else -d
        auto = 2.05 / (winner_diff * 0.001 + 2.05)
        shift = self.K * mov * auto * (g["homeWin"] - p)
        self.r[g["home"]] += shift
        self.r[g["away"]] -= shift


MODELS = [HomeRate, Core43SEv10, Elo538]
