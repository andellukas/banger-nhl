"""Měřítka přesnosti a sázkové simulace."""
from __future__ import annotations

import math
import random

EPS = 1e-6


def logloss(p, y):
    p = min(max(p, EPS), 1 - EPS)
    return -(y * math.log(p) + (1 - y) * math.log(1 - p))


def summary(pairs):
    """pairs: [(p_home, home_win)]"""
    n = len(pairs)
    if not n:
        return {"games": 0}
    ll = sum(logloss(p, y) for p, y in pairs) / n
    br = sum((p - y) ** 2 for p, y in pairs) / n
    acc = sum((p >= 0.5) == bool(y) for p, y in pairs) / n
    return {"games": n, "logLoss": round(ll, 5), "brier": round(br, 5), "accuracy": round(acc, 4)}


def calibration(pairs, bins=10):
    out = []
    for b in range(bins):
        lo, hi = b / bins, (b + 1) / bins
        sel = [(p, y) for p, y in pairs if lo <= p < hi or (b == bins - 1 and p == 1)]
        if sel:
            out.append({"from": lo, "to": hi, "games": len(sel),
                        "predicted": round(sum(p for p, _ in sel) / len(sel), 4),
                        "actual": round(sum(y for _, y in sel) / len(sel), 4)})
    return out


def paired_diff(a, b, y, reps=1000, seed=7):
    """Rozdíl log-loss (a − b) na stejných zápasech + 95% bootstrap interval. Záporné = a je lepší."""
    d = [logloss(pa, yy) - logloss(pb, yy) for pa, pb, yy in zip(a, b, y)]
    if not d:
        return None
    rnd = random.Random(seed)
    n = len(d)
    means = sorted(sum(d[rnd.randrange(n)] for _ in range(n)) / n for _ in range(reps))
    return {"diff": round(sum(d) / n, 5), "low": round(means[int(0.025 * reps)], 5),
            "high": round(means[int(0.975 * reps)], 5)}


def betting(rows, thresholds=(0.0, 0.02, 0.03, 0.05, 0.08)):
    """rows: [(p_model_home, p_market_home, dec_home, dec_away, home_win)].
    Jednotková sázka na stranu, kde model vidí víc než trh bez marže alespoň o `t`.
    Vyplácí se skutečný závěrečný kurz (včetně marže sázkovky)."""
    out = []
    for t in thresholds:
        bets = profit = wins = 0
        for pm, pk, dh, da, y in rows:
            if pm - pk >= t and pm - pk > 0:
                bets += 1
                won = y == 1
                profit += (dh - 1) if won else -1
                wins += won
            elif (1 - pm) - (1 - pk) >= t and (1 - pm) - (1 - pk) > 0:
                bets += 1
                won = y == 0
                profit += (da - 1) if won else -1
                wins += won
        out.append({"edgeMin": t, "bets": bets, "hitRate": round(wins / bets, 4) if bets else None,
                    "profitUnits": round(profit, 2), "roi": round(profit / bets, 4) if bets else None})
    return out
