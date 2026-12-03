"""Small-sample statistics: permutation tests, Spearman, bootstrap baselines, FDR control.

Pure Python on purpose: n is ~40 per test and the build must stay dependency-free.
"""

from __future__ import annotations

import math
import random
import statistics
from collections.abc import Sequence
from dataclasses import dataclass
from typing import Literal

Grade = Literal["significant", "fragile", "weak", "noise"]


@dataclass(frozen=True, slots=True)
class GroupTest:
    n_a: int
    n_b: int
    mean_a: float
    mean_b: float
    hit_a: float
    hit_b: float
    diff: float
    p: float


@dataclass(frozen=True, slots=True)
class RankTest:
    n: int
    rho: float
    p: float


@dataclass(frozen=True, slots=True)
class BaselineTest:
    n: int
    mean: float
    hit: float
    baseline_mean: float
    baseline_hit: float
    excess: float
    p: float


def ranks(xs: Sequence[float]) -> list[float]:
    """Average ranks (ties share the mean rank)."""
    order = sorted(range(len(xs)), key=lambda i: xs[i])
    out = [0.0] * len(xs)
    i = 0
    while i < len(order):
        j = i
        while j + 1 < len(order) and xs[order[j + 1]] == xs[order[i]]:
            j += 1
        for k in range(i, j + 1):
            out[order[k]] = (i + j) / 2
        i = j + 1
    return out


def pearson(x: Sequence[float], y: Sequence[float]) -> float:
    if len(x) < 3 or statistics.pstdev(x) == 0 or statistics.pstdev(y) == 0:
        return math.nan
    return statistics.correlation(x, y)


def spearman(x: Sequence[float], y: Sequence[float]) -> float:
    return pearson(ranks(x), ranks(y))


def _p(hits: int, n: int) -> float:
    return (hits + 1) / (n + 1)


def hit_rate(xs: Sequence[float]) -> float:
    return sum(x > 0 for x in xs) / len(xs) if xs else math.nan


def group_test(a: Sequence[float], b: Sequence[float], rng: random.Random, n: int) -> GroupTest:
    """Two-sided permutation test on the difference of means."""
    if len(a) < 2 or len(b) < 2:
        raise ValueError("each group needs at least 2 observations")
    observed = statistics.fmean(a) - statistics.fmean(b)
    pooled = [*a, *b]
    total, k = sum(pooled), len(a)
    hits = 0
    for _ in range(n):
        rng.shuffle(pooled)
        s = sum(pooled[:k])
        if abs(s / k - (total - s) / (len(pooled) - k)) >= abs(observed) - 1e-12:
            hits += 1
    return GroupTest(
        len(a),
        len(b),
        statistics.fmean(a),
        statistics.fmean(b),
        hit_rate(a),
        hit_rate(b),
        observed,
        _p(hits, n),
    )


def rank_test(x: Sequence[float], y: Sequence[float], rng: random.Random, n: int) -> RankTest:
    """Spearman rho with a two-sided permutation p-value."""
    if len(x) != len(y) or len(x) < 5:
        raise ValueError("rank test needs >= 5 paired observations")
    rx, ry = ranks(x), ranks(y)
    rho = pearson(rx, ry)
    mx, my = statistics.fmean(rx), statistics.fmean(ry)
    dx = [v - mx for v in rx]
    dy = [v - my for v in ry]
    sxy = math.sqrt(sum(v * v for v in dx) * sum(v * v for v in dy))
    hits = 0
    for _ in range(n):
        rng.shuffle(dy)
        if abs(sum(a * b for a, b in zip(dx, dy, strict=True)) / sxy) >= abs(rho) - 1e-12:
            hits += 1
    return RankTest(len(x), rho, _p(hits, n))


def baseline_test(
    observed: Sequence[float], pools: Sequence[Sequence[float]], rng: random.Random, n: int
) -> BaselineTest:
    """Compare a mean to the bootstrap distribution of one random draw per matching pool.

    `pools[i]` holds every same-length window starting in the year of `observed[i]`, so the
    null keeps each year's market regime and only randomises the start date.
    """
    if len(observed) != len(pools) or not observed:
        raise ValueError("observed and pools must be non-empty and aligned")
    mean = statistics.fmean(observed)
    null = [statistics.fmean(rng.choice(p) for p in pools) for _ in range(n)]
    upper = sum(m >= mean for m in null)
    lower = sum(m <= mean for m in null)
    everything = [v for p in pools for v in p]
    return BaselineTest(
        n=len(observed),
        mean=mean,
        hit=hit_rate(observed),
        baseline_mean=statistics.fmean(null),
        baseline_hit=hit_rate(everything),
        excess=mean - statistics.fmean(null),
        p=min(1.0, 2 * _p(min(upper, lower), n)),
    )


def benjamini_hochberg(pvalues: Sequence[float]) -> list[float]:
    """BH-adjusted q-values in the input order."""
    m = len(pvalues)
    order = sorted(range(m), key=lambda i: pvalues[i])
    q = [0.0] * m
    running = 1.0
    for rank in range(m, 0, -1):
        i = order[rank - 1]
        running = min(running, pvalues[i] * m / rank)
        q[i] = running
    return q


def grade(p: float, q: float, fdr: float) -> Grade:
    if q < fdr:
        return "significant"
    if p < 0.05:
        return "fragile"
    if p < 0.10:
        return "weak"
    return "noise"
