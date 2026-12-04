"""Factor Lab – statistics with no external dependencies.

Evaluation is strictly chronological: a model is always fitted on earlier games
and scored on later ones (expanding window), so no result leaks into its own
prediction.
"""
from __future__ import annotations

import math

MIN_N = 30          # below this a factor is reported as "málo dat"
FOLDS = 5
L2 = 1.0


def mean(xs):
    return sum(xs) / len(xs)


def pearson(xs, ys):
    n = len(xs)
    if n < 3:
        return None
    mx, my = mean(xs), mean(ys)
    sxx = sum((x - mx) ** 2 for x in xs)
    syy = sum((y - my) ** 2 for y in ys)
    if sxx == 0 or syy == 0:
        return None
    r = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / math.sqrt(sxx * syy)
    r = max(-0.999999, min(0.999999, r))
    if n > 3:
        z, se = math.atanh(r), 1 / math.sqrt(n - 3)
        lo, hi = math.tanh(z - 1.96 * se), math.tanh(z + 1.96 * se)
        p = math.erfc(abs(z) / se / math.sqrt(2))
    else:
        lo = hi = p = None
    return {"r": r, "lo": lo, "hi": hi, "p": p}


def sigmoid(z):
    if z >= 0:
        return 1 / (1 + math.exp(-z))
    e = math.exp(z)
    return e / (1 + e)


def solve(a, b):
    """Gaussian elimination for small dense systems."""
    n = len(b)
    m = [row[:] + [b[i]] for i, row in enumerate(a)]
    for c in range(n):
        piv = max(range(c, n), key=lambda r: abs(m[r][c]))
        if abs(m[piv][c]) < 1e-12:
            return None
        m[c], m[piv] = m[piv], m[c]
        for r in range(n):
            if r != c:
                f = m[r][c] / m[c][c]
                for k in range(c, n + 1):
                    m[r][k] -= f * m[c][k]
    return [m[i][n] / m[i][i] for i in range(n)]


def fit_logistic(X, y, l2=L2, iters=25):
    """Newton–Raphson with L2 (intercept not penalised). X rows exclude the intercept.
    l2 may be a number or a list with one penalty per feature."""
    k = len(X[0]) + 1 if X else 1
    pen = [0.0] + (list(l2) if isinstance(l2, (list, tuple)) else [l2] * (k - 1))
    w = [0.0] * k
    rows = [[1.0] + list(x) for x in X]
    for _ in range(iters):
        g = [0.0] * k
        h = [[0.0] * k for _ in range(k)]
        for xi, yi in zip(rows, y):
            p = sigmoid(sum(wj * xj for wj, xj in zip(w, xi)))
            d = p - yi
            s = p * (1 - p)
            for a in range(k):
                g[a] += d * xi[a]
                for b in range(a, k):
                    h[a][b] += s * xi[a] * xi[b]
        for a in range(k):
            for b in range(a):
                h[a][b] = h[b][a]
        for a in range(1, k):
            g[a] += pen[a] * w[a]
            h[a][a] += pen[a]
        step = solve(h, g)
        if step is None:
            break
        w = [wi - si for wi, si in zip(w, step)]
        if max(abs(s) for s in step) < 1e-8:
            break
    return w


def predict(w, x):
    return sigmoid(w[0] + sum(a * b for a, b in zip(w[1:], x)))


def logloss(p, y):
    p = min(1 - 1e-9, max(1e-9, p))
    return -(y * math.log(p) + (1 - y) * math.log(1 - p))


def standardise(train, test):
    k = len(train[0])
    mu = [mean([r[j] for r in train]) for j in range(k)]
    sd = [math.sqrt(mean([(r[j] - mu[j]) ** 2 for r in train])) or 1.0 for j in range(k)]
    f = lambda rows: [[(r[j] - mu[j]) / sd[j] for j in range(k)] for r in rows]
    return f(train), f(test)


def time_cv(X, y, folds=FOLDS, l2=L2):
    """Expanding-window CV. Returns out-of-sample predictions for the last (folds-1)/folds of games."""
    n = len(y)
    edges = [round(n * i / folds) for i in range(folds + 1)]
    preds, truth = [], []
    for i in range(1, folds):
        tr, te = slice(0, edges[i]), slice(edges[i], edges[i + 1])
        Xtr, Xte = X[tr], X[te]
        if not Xte or len(Xtr) < 20:
            continue
        if Xtr and Xtr[0]:
            Xtr, Xte = standardise(Xtr, Xte)
        w = fit_logistic(Xtr, y[tr], l2=l2)
        preds += [predict(w, x) for x in Xte]
        truth += y[te]
    return preds, truth


def cv_logloss(X, y, l2=L2):
    p, t = time_cv(X, y, l2=l2)
    if not p:
        return None, 0, None
    acc = sum((pi > 0.5) == bool(ti) for pi, ti in zip(p, t)) / len(p)
    return mean([logloss(pi, ti) for pi, ti in zip(p, t)]), len(p), acc


def logit(p):
    p = min(1 - 1e-6, max(1e-6, p))
    return math.log(p / (1 - p))
