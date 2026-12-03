"""Sorted date-indexed series with the lookups the pipeline needs."""

from __future__ import annotations

import bisect
import datetime as dt
from collections.abc import Iterator, Mapping
from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class Series:
    dates: tuple[dt.date, ...]
    values: tuple[float, ...]

    @classmethod
    def from_mapping(cls, data: Mapping[dt.date, float]) -> Series:
        items = sorted(data.items())
        return cls(tuple(d for d, _ in items), tuple(v for _, v in items))

    def __len__(self) -> int:
        return len(self.dates)

    def __iter__(self) -> Iterator[tuple[dt.date, float]]:
        return zip(self.dates, self.values, strict=True)

    @property
    def first_date(self) -> dt.date:
        return self.dates[0]

    @property
    def last_date(self) -> dt.date:
        return self.dates[-1]

    def index_on_or_before(self, day: dt.date) -> int | None:
        i = bisect.bisect_right(self.dates, day) - 1
        return i if i >= 0 else None

    def value_on_or_before(self, day: dt.date) -> float | None:
        i = self.index_on_or_before(day)
        return None if i is None else self.values[i]

    def as_dict(self) -> dict[dt.date, float]:
        return dict(zip(self.dates, self.values, strict=True))
