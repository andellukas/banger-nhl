"""Vlastní model očekávaných gólů (xG) – metoda podle MoneyPuck / veřejných xG modelů:
vzdálenost, úhel, typ střely, dorážka, rychlý útok, čas od předchozí akce, přesilovka,
prázdná branka. Gradient boosting (scikit-learn).

Walk-forward: střely sezóny S se oceňují modelem natrénovaným jen na sezónách před S.
"""
from __future__ import annotations

from collections import defaultdict

from .pbp import TYPES

LAST_MODEL = None   # shotmap-v1: model poslední (aktuální) sezóny pro xG jednotlivých střel na mapě


def features(s):
    own, opp = s["own"], s["opp"]
    return [s["dist"], s["ang"], s["gap"], s["reb"], s["rush"], s["en"],
            int(own > opp), int(own < opp), int(own == opp and own < 5), min(s["per"], 4)] + \
        [int(s["type"] == t) for t in TYPES]


def train(shots):
    from sklearn.ensemble import HistGradientBoostingClassifier
    X = [features(s) for s in shots]
    y = [s["goal"] for s in shots]
    model = HistGradientBoostingClassifier(max_iter=250, learning_rate=0.08, max_leaf_nodes=31,
                                           min_samples_leaf=200, l2_regularization=1.0, random_state=7)
    model.fit(X, y)
    return model


def auc(y, p):
    pairs = sorted(zip(p, y))
    pos = sum(y)
    neg = len(y) - pos
    rank_sum, i = 0.0, 0
    while i < len(pairs):
        j = i
        while j < len(pairs) and pairs[j][0] == pairs[i][0]:
            j += 1
        avg = (i + j + 1) / 2
        rank_sum += avg * sum(1 for k in range(i, j) if pairs[k][1])
        i = j
    return (rank_sum - pos * (pos + 1) / 2) / (pos * neg) if pos and neg else None


def score_seasons(shots_by_season: dict[int, dict]) -> tuple[dict, dict]:
    """shots_by_season: {season: {gameId: compact}}. Vrátí ({gameId: souhrn}, report).
    První načtená sezóna slouží jen k tréninku."""
    seasons = sorted(shots_by_season)
    games, report = {}, {}
    for i, s in enumerate(seasons[1:], start=1):
        train_shots = [sh for prev in seasons[:i] for g in shots_by_season[prev].values() for sh in g["shots"]]
        model = train(train_shots)
        global LAST_MODEL
        LAST_MODEL = model
        test = shots_by_season[s]
        flat = [(gid, sh) for gid, g in test.items() for sh in g["shots"]]
        if not flat:
            continue
        probs = model.predict_proba([features(sh) for _, sh in flat])[:, 1]
        y = [sh["goal"] for _, sh in flat]
        report[s] = {"shots": len(flat), "goals": sum(y), "xg": round(float(sum(probs)), 1),
                     "auc": round(auc(y, list(probs)), 4)}
        per = defaultdict(lambda: defaultdict(float))
        gk = defaultdict(dict)
        ixg = defaultdict(dict)
        igoal = defaultdict(dict)
        for (gid, sh), p in zip(flat, probs):
            side = "h" if sh["h"] else "a"
            own, opp = sh["own"], sh["opp"]
            state = "ev" if own == opp else ("pp" if own > opp else "sh")
            if sh["en"]:
                state = "en"
            g = per[gid]
            g[f"{side}_xg"] += p
            g[f"{side}_xg_{state}"] += p
            g[f"{side}_g_{state}"] += sh["goal"]
            g[f"{side}_sf"] += 1
            if sh.get("sh"):                       # individuální xG střelce (hodnota hráče v útoku)
                ix = ixg[gid].setdefault(str(sh["sh"]), 0.0)
                ixg[gid][str(sh["sh"])] = ix + p
                if sh["goal"]:                     # góly hráčů (tipy na střelce, scorers_v1)
                    ig = igoal[gid].setdefault(str(sh["sh"]), 0)
                    igoal[gid][str(sh["sh"])] = ig + 1
            if state == "ev":                      # styl hry 5 na 5: objem, nebezpečné šance, rychlé útoky
                g[f"{side}_ev_sf"] += 1
                g[f"{side}_ev_hd"] += int(p >= 0.15)
                g[f"{side}_ev_rush"] += int(bool(sh["rush"]))
            if not sh["en"] and sh["gk"]:
                # brankář soupeře čelil této střele: [xGA, GA, střely]
                rec = gk[gid].setdefault(str(sh["gk"]), [0.0, 0, 0])
                rec[0] += p
                rec[1] += sh["goal"]
                rec[2] += 1
        for gid, g in per.items():
            games[gid] = dict(g)
            games[gid]["starters"] = test[gid].get("starters", {})
            games[gid]["goalies"] = gk.get(gid, {})
            games[gid]["ixg"] = ixg.get(gid, {})
            games[gid]["igoal"] = igoal.get(gid, {})
    return games, report
