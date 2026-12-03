"""Forward-window returns anchored on Thanksgiving, plus same-year random-start baselines."""

from __future__ import annotations

import datetime as dt
from dataclasses import dataclass

from pardonomics.config import Horizon
from pardonomics.series import Series


@dataclass(frozen=True, slots=True)
class Window:
    start: dt.date
    end: dt.date
    ret: float


def window_from(series: Series, start_index: int, length_days: int) -> Window | None:
    """Return from `start_index` to the last observation within `length_days` calendar days.

    None when the window has not finished yet or has no observation after the start.
    """
    start = series.dates[start_index]
    target = start + dt.timedelta(days=length_days)
    if series.last_date < target:
        return None
    end_index = series.index_on_or_before(target)
    if end_index is None or end_index <= start_index:
        return None
    return Window(
        start, series.dates[end_index], series.values[end_index] / series.values[start_index] - 1
    )


def thanksgiving_window(series: Series, thanksgiving: dt.date, horizon: Horizon) -> Window | None:
    start_index = series.index_on_or_before(
        thanksgiving + dt.timedelta(days=horizon.start_offset_days)
    )
    if start_index is None or series.dates[start_index].year != thanksgiving.year:
        return None
    return window_from(series, start_index, horizon.length_days)


def year_pool(series: Series, year: int, horizon: Horizon) -> list[float]:
    """Returns of every complete window starting on a trading day in `year`."""
    out: list[float] = []
    for i, d in enumerate(series.dates):
        if d.year == year and (w := window_from(series, i, horizon.length_days)) is not None:
            out.append(w.ret)
    return out
