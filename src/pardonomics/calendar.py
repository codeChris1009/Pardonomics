"""US holiday and election calendar helpers."""

from __future__ import annotations

import datetime as dt

LATE_THANKSGIVING_DAY = 25
"""Thanksgiving on Nov 25-28 leaves a shorter holiday shopping season."""


def thanksgiving(year: int) -> dt.date:
    """Fourth Thursday of November."""
    nov1 = dt.date(year, 11, 1)
    first_thursday = nov1 + dt.timedelta(days=(3 - nov1.weekday()) % 7)
    return first_thursday + dt.timedelta(weeks=3)


def is_presidential_election_year(year: int) -> bool:
    return year % 4 == 0


def is_midterm_year(year: int) -> bool:
    return year % 4 == 2


def term_year(year: int, term_start: dt.date) -> int:
    """1-4: position of `year`'s Thanksgiving within a four-year term."""
    return (year - term_start.year) % 4 + 1
