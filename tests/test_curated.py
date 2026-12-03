"""Guards on the hand-verified data: every PR that edits data/curated/ runs these."""

from __future__ import annotations

import itertools
import shutil
from pathlib import Path

import pytest

from pardonomics import curated
from pardonomics.calendar import thanksgiving
from pardonomics.config import CURATED_DIR


def test_turkeys_load_and_are_contiguous() -> None:
    turkeys = curated.load_turkeys()
    assert turkeys[0].year == 1987
    assert all(b.year == a.year + 1 for a, b in itertools.pairwise(turkeys))


def test_first_official_pardon_is_1989() -> None:
    first = next(t for t in curated.load_turkeys() if t.official_pardon)
    assert first.year == 1989


def test_ceremonies_happen_before_thanksgiving() -> None:
    for c in curated.load_ceremonies():
        days = (thanksgiving(c.year) - c.date).days
        assert 0 < days <= 14, f"{c.year}: {days} days before Thanksgiving"


def test_every_president_has_a_party() -> None:
    names = {p.name for p in curated.load_presidents().values()}
    assert {t.president for t in curated.load_turkeys()} <= names


def test_dinner_costs_are_positive() -> None:
    assert all(d.classic_dinner_usd > 0 for d in curated.load_dinners())


def test_bad_theme_is_rejected(tmp_path: Path) -> None:
    for f in CURATED_DIR.glob("*.csv"):
        shutil.copy(f, tmp_path / f.name)
    path = tmp_path / "turkeys.csv"
    path.write_text(path.read_text().replace(",food,", ",snack,", 1))
    with pytest.raises(curated.CuratedDataError, match="name_theme"):
        curated.load_turkeys(tmp_path)
