from __future__ import annotations

import random

import pytest

from pardonomics.stats import (
    baseline_test,
    benjamini_hochberg,
    grade,
    group_test,
    rank_test,
    ranks,
    spearman,
)


def test_ranks_average_ties() -> None:
    assert ranks([10, 20, 20, 5]) == [1.0, 2.5, 2.5, 0.0]


def test_spearman_monotonic() -> None:
    assert spearman([1, 2, 3, 4], [10, 100, 1000, 10000]) == pytest.approx(1.0)
    assert spearman([1, 2, 3, 4], [4, 3, 2, 1]) == pytest.approx(-1.0)


def test_group_test_detects_clear_difference() -> None:
    rng = random.Random(1)
    t = group_test([10, 11, 12, 13, 14], [0, 1, 2, 3, 4], rng, 2000)
    assert t.diff == pytest.approx(10)
    assert t.p < 0.02


def test_group_test_null_is_not_significant() -> None:
    rng = random.Random(2)
    t = group_test([1, 2, 3, 4], [1, 2, 3, 4], rng, 2000)
    assert t.p > 0.9


def test_rank_test_p_value_reasonable() -> None:
    rng = random.Random(3)
    x = list(range(20))
    assert rank_test(x, [v * 2 for v in x], rng, 2000).p < 0.01


def test_baseline_test_zero_excess_when_observed_equals_pool() -> None:
    rng = random.Random(4)
    t = baseline_test([0.05] * 10, [[0.05]] * 10, rng, 500)
    assert t.excess == pytest.approx(0)


def test_benjamini_hochberg_matches_reference() -> None:
    # Reference values from R: p.adjust(c(0.01, 0.04, 0.03, 0.5), "BH")
    assert benjamini_hochberg([0.01, 0.04, 0.03, 0.5]) == pytest.approx(
        [0.04, 0.05333333, 0.05333333, 0.5]
    )


@pytest.mark.parametrize(
    ("p", "q", "expected"),
    [
        (0.001, 0.01, "significant"),
        (0.03, 0.4, "fragile"),
        (0.07, 0.6, "weak"),
        (0.5, 0.9, "noise"),
    ],
)
def test_grade(p: float, q: float, expected: str) -> None:
    assert grade(p, q, 0.05) == expected
