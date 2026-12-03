"""A single value read from an official source, and the source priority used to resolve them."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Final, Literal

Table = Literal["turkeys", "ceremonies", "afbf_dinner"]

SOURCE_TIERS: Final[dict[str, int]] = {
    "govinfo": 1,
    "afbf": 1,
    "app": 2,
    "whitehouse": 3,
    "ntf": 3,
}
"""
Lower tier wins when sources disagree.

- 1 official data: GovInfo Compilation of Presidential Documents (US GPO); AFBF's own release of
  its annual survey (AFBF is the publisher of the data)
- 2 official archive: American Presidency Project, a mirror of the Public Papers of the Presidents
- 3 official news: White House releases; National Turkey Federation press releases (NTF presents
  the turkeys)

Within a tier, dict order breaks ties.
"""
SOURCE_ORDER: Final[tuple[str, ...]] = tuple(SOURCE_TIERS)
"""Deterministic tie-break order within a tier."""


@dataclass(frozen=True, slots=True)
class Fact:
    table: Table
    field: str
    value: str
    source: str
    url: str

    @property
    def rank(self) -> tuple[int, int]:
        return SOURCE_TIERS[self.source], SOURCE_ORDER.index(self.source)


def same_value(a: str, b: str) -> bool:
    """Equality that treats "52" and "52.0" as the same number and ignores case and spacing."""
    try:
        return float(a) == float(b)
    except ValueError:
        return " ".join(a.split()).casefold() == " ".join(b.split()).casefold()
