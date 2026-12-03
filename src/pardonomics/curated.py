"""Load and validate the hand-verified CSVs in data/curated/."""

from __future__ import annotations

import csv
import datetime as dt
from dataclasses import dataclass
from pathlib import Path
from typing import Final

from pardonomics.config import CURATED_DIR

NAME_THEMES: Final = frozenset({"food", "patriotic", "human", "other", "unnamed"})
"""Allowed hand labels for what a pardoned turkey's name evokes."""
PAIR_STYLES: Final = frozenset({"phrase", "rhyme", "alliteration", "theme", "none", "single"})
"""Allowed hand labels for how the pardoned/alternate names relate."""
EVENT_TYPES: Final = frozenset({"turkey_presentation", "proclamation_signing"})
"""Ceremony kinds seen in the transcript record."""
PARTIES: Final = frozenset({"R", "D"})
"""Party codes."""


class CuratedDataError(ValueError):
    pass


@dataclass(frozen=True, slots=True)
class Turkey:
    year: int
    president: str
    official_pardon: bool
    pardoned_name: str
    alternate_name: str
    pardoned_weight_lb: float | None
    alternate_weight_lb: float | None
    origin: str
    state: str
    producer: str
    destination: str
    name_theme: str
    pair_style: str
    verified_by: str
    notes: str
    field_sources: dict[str, str]
    """Which official source filled each auto-managed field; empty for hand-curated rows."""


@dataclass(frozen=True, slots=True)
class Ceremony:
    year: int
    date: dt.date
    event_type: str
    title: str
    transcript_url: str
    source: str
    notes: str


@dataclass(frozen=True, slots=True)
class Dinner:
    year: int
    classic_dinner_usd: float
    turkey_16lb_usd: float | None
    source: str


@dataclass(frozen=True, slots=True)
class President:
    qid: str
    name: str
    party: str


@dataclass(frozen=True, slots=True)
class Source:
    id: str
    title: str
    url: str


def _rows(path: Path) -> list[dict[str, str]]:
    with path.open(newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def _field_sources(s: str) -> dict[str, str]:
    return dict(p.split("=", 1) for p in s.split(";") if "=" in p)


def _opt_float(s: str) -> float | None:
    return float(s) if s.strip() else None


def _check_years(name: str, years: list[int], *, contiguous: bool) -> None:
    if len(set(years)) != len(years):
        raise CuratedDataError(f"{name}: duplicate years")
    if years != sorted(years):
        raise CuratedDataError(f"{name}: years not sorted")
    if contiguous and years != list(range(years[0], years[-1] + 1)):
        raise CuratedDataError(f"{name}: missing years between {years[0]} and {years[-1]}")


def load_turkeys(directory: Path = CURATED_DIR) -> list[Turkey]:
    out: list[Turkey] = []
    for r in _rows(directory / "turkeys.csv"):
        t = Turkey(
            year=int(r["year"]),
            president=r["president"],
            official_pardon=r["official_pardon"] == "true",
            pardoned_name=r["pardoned_name"],
            alternate_name=r["alternate_name"],
            pardoned_weight_lb=_opt_float(r["pardoned_weight_lb"]),
            alternate_weight_lb=_opt_float(r["alternate_weight_lb"]),
            origin=r["origin"],
            state=r["state"],
            producer=r["producer"],
            destination=r["destination"],
            name_theme=r["name_theme"],
            pair_style=r["pair_style"],
            verified_by=r["verified_by"],
            notes=r["notes"],
            field_sources=_field_sources(r.get("field_sources", "")),
        )
        if r["official_pardon"] not in ("true", "false"):
            raise CuratedDataError(f"turkeys {t.year}: official_pardon must be true/false")
        if t.name_theme not in NAME_THEMES:
            raise CuratedDataError(f"turkeys {t.year}: bad name_theme {t.name_theme!r}")
        if t.pair_style not in PAIR_STYLES:
            raise CuratedDataError(f"turkeys {t.year}: bad pair_style {t.pair_style!r}")
        if (t.name_theme == "unnamed") != (t.pardoned_name == ""):
            raise CuratedDataError(f"turkeys {t.year}: name_theme 'unnamed' iff no name")
        if (t.pair_style == "single") != (t.alternate_name == ""):
            raise CuratedDataError(f"turkeys {t.year}: pair_style 'single' iff no alternate")
        out.append(t)
    _check_years("turkeys", [t.year for t in out], contiguous=True)
    return out


def load_ceremonies(directory: Path = CURATED_DIR) -> list[Ceremony]:
    out = [
        Ceremony(
            year=int(r["year"]),
            date=dt.date.fromisoformat(r["date"]),
            event_type=r["event_type"],
            title=r["title"],
            transcript_url=r["transcript_url"],
            source=r["source"],
            notes=r["notes"],
        )
        for r in _rows(directory / "ceremonies.csv")
    ]
    for c in out:
        if c.date.year != c.year:
            raise CuratedDataError(f"ceremonies {c.year}: date {c.date} in another year")
        if c.event_type not in EVENT_TYPES:
            raise CuratedDataError(f"ceremonies {c.year}: bad event_type {c.event_type!r}")
    _check_years("ceremonies", [c.year for c in out], contiguous=False)
    return out


def load_dinners(directory: Path = CURATED_DIR) -> list[Dinner]:
    out = [
        Dinner(
            year=int(r["year"]),
            classic_dinner_usd=float(r["classic_dinner_usd"]),
            turkey_16lb_usd=_opt_float(r["turkey_16lb_usd"]),
            source=r["source"],
        )
        for r in _rows(directory / "afbf_dinner.csv")
    ]
    _check_years("afbf_dinner", [d.year for d in out], contiguous=True)
    return out


def load_presidents(directory: Path = CURATED_DIR) -> dict[str, President]:
    out = {
        r["qid"]: President(r["qid"], r["name"], r["party"])
        for r in _rows(directory / "presidents.csv")
    }
    bad = [p.qid for p in out.values() if p.party not in PARTIES]
    if bad:
        raise CuratedDataError(f"presidents: bad party for {bad}")
    return out


def load_sources(directory: Path = CURATED_DIR) -> list[Source]:
    return [Source(r["id"], r["title"], r["url"]) for r in _rows(directory / "sources.csv")]
