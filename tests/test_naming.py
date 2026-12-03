from __future__ import annotations

import pytest

from pardonomics import curated, naming


def test_rules_reproduce_every_hand_label() -> None:
    """Consistency check only: the word lists were written from these labels."""
    mismatches = [
        (t.year, t.name_theme, t.pair_style)
        for t in curated.load_turkeys()
        if (
            naming.name_theme(t.pardoned_name),
            naming.pair_style(t.pardoned_name, t.alternate_name),
        )
        != (t.name_theme, t.pair_style)
    ]
    assert mismatches == []


@pytest.mark.parametrize(
    ("pardoned", "alternate", "theme", "pair"),
    [
        ("Pumpkin", "Pie", "food", "phrase"),
        ("Snickerdoodle", "Zest", "other", "none"),
        ("Eagle", "Glory", "patriotic", "theme"),
        ("Strut", "Wattle", "other", "theme"),
        ("Jake", "", "human", "single"),
        ("", "", "unnamed", "single"),
    ],
)
def test_new_names(pardoned: str, alternate: str, theme: str, pair: str) -> None:
    assert naming.name_theme(pardoned) == theme
    assert naming.pair_style(pardoned, alternate) == pair
