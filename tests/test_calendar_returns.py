from __future__ import annotations

import datetime as dt

import pytest

from pardonomics.calendar import term_year, thanksgiving
from pardonomics.config import Horizon
from pardonomics.returns import thanksgiving_window, window_from, year_pool
from pardonomics.series import Series


@pytest.mark.parametrize(
    ("year", "expected"),
    [(2026, dt.date(2026, 11, 26)), (2024, dt.date(2024, 11, 28)), (2018, dt.date(2018, 11, 22))],
)
def test_thanksgiving_is_fourth_thursday(year: int, expected: dt.date) -> None:
    assert thanksgiving(year) == expected


def test_term_year_counts_from_inauguration() -> None:
    start = dt.date(1981, 1, 20)
    assert [term_year(y, start) for y in (1981, 1984, 1985, 1987)] == [1, 4, 1, 3]


def _daily(start: dt.date, values: list[float]) -> Series:
    return Series.from_mapping({start + dt.timedelta(days=i): v for i, v in enumerate(values)})


def test_window_uses_last_observation_within_length() -> None:
    s = _daily(dt.date(2020, 1, 1), [100, 101, 102, 110, 120])
    w = window_from(s, 0, 3)
    assert w is not None
    assert w.end == dt.date(2020, 1, 4)
    assert w.ret == pytest.approx(0.10)


def test_window_incomplete_returns_none() -> None:
    s = _daily(dt.date(2020, 1, 1), [100, 101])
    assert window_from(s, 0, 30) is None


def test_thanksgiving_window_anchors_before_holiday() -> None:
    tg = thanksgiving(2020)  # Thursday Nov 26
    data = {tg - dt.timedelta(days=1): 100.0, tg + dt.timedelta(days=1): 105.0}
    data |= {tg + dt.timedelta(days=d): 106.0 for d in range(2, 40)}
    h = Horizon("x", "x", "x", -1, 30)
    w = thanksgiving_window(Series.from_mapping(data), tg, h)
    assert w is not None
    assert w.start == tg - dt.timedelta(days=1)
    assert w.ret == pytest.approx(0.06)


def test_year_pool_only_includes_complete_windows_in_year() -> None:
    s = _daily(dt.date(2020, 12, 28), [1, 2, 3, 4, 5, 6, 7])
    pool = year_pool(s, 2020, Horizon("x", "x", "x", -1, 2))
    assert len(pool) == 4  # Dec 28-31 each have a 2-day window inside the data
