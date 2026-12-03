"""Assemble one feature record per Thanksgiving year from every source."""

from __future__ import annotations

import datetime as dt
import logging
from dataclasses import dataclass, field

from pardonomics.calendar import (
    LATE_THANKSGIVING_DAY,
    is_midterm_year,
    is_presidential_election_year,
    term_year,
    thanksgiving,
)
from pardonomics.config import ASSETS, HORIZONS, MACRO, MACRO_MONTH
from pardonomics.curated import Ceremony, Dinner, President, Turkey
from pardonomics.returns import thanksgiving_window
from pardonomics.series import Series
from pardonomics.sources.transcripts import Transcript
from pardonomics.sources.wikidata import Term, term_on

log = logging.getLogger(__name__)


@dataclass(slots=True)
class YearRecord:
    year: int
    thanksgiving: dt.date
    turkey: Turkey
    president_qid: str
    term_label: str
    party: str
    term_year: int
    lame_duck: bool
    election_year: bool
    midterm_year: bool
    late_thanksgiving: bool
    ceremony: Ceremony | None
    transcript: Transcript | None
    dinner: Dinner | None
    dinner_prev: Dinner | None
    macro: dict[str, float | None] = field(default_factory=dict)
    macro_prev: dict[str, float | None] = field(default_factory=dict)
    levels: dict[str, float | None] = field(default_factory=dict)
    returns: dict[str, dict[str, float | None]] = field(default_factory=dict)

    @property
    def days_before_thanksgiving(self) -> int | None:
        return (self.thanksgiving - self.ceremony.date).days if self.ceremony else None

    @property
    def laughs_per_100_words(self) -> float | None:
        t = self.transcript
        return 100 * t.laughter / t.words if t and t.words else None

    @property
    def dinner_yoy(self) -> float | None:
        if self.dinner and self.dinner_prev:
            return self.dinner.classic_dinner_usd / self.dinner_prev.classic_dinner_usd - 1
        return None

    def macro_yoy(self, key: str) -> float | None:
        now, prev = self.macro.get(key), self.macro_prev.get(key)
        return now / prev - 1 if now is not None and prev else None


def _october(series: Series, year: int) -> float | None:
    return series.as_dict().get(dt.date(year, MACRO_MONTH, 1))


def _macro_at(series: Series, frequency: str, tg: dt.date) -> float | None:
    if frequency == "monthly":
        return _october(series, tg.year)
    i = series.index_on_or_before(tg - dt.timedelta(days=1))
    if i is None or (tg - series.dates[i]).days > 7:
        return None
    return series.values[i]


def _is_lame_duck(terms: list[Term], current: Term) -> bool:
    """Final Thanksgiving of a presidency: the term ends next January and a different person
    takes over (a re-elected president's first-term end does not count)."""
    if current.end is None:
        return False
    successors = [t for t in terms if t.start == current.end]
    return bool(successors) and successors[0].qid != current.qid


def build_records(
    turkeys: list[Turkey],
    ceremonies: dict[int, Ceremony],
    transcripts: dict[int, Transcript],
    dinners: dict[int, Dinner],
    presidents: dict[str, President],
    terms: list[Term],
    assets: dict[str, Series],
    macro: dict[str, Series],
) -> list[YearRecord]:
    """Build records; raises when curated presidents disagree with Wikidata terms."""
    records: list[YearRecord] = []
    mismatches: list[str] = []
    for t in turkeys:
        tg = thanksgiving(t.year)
        term = term_on(terms, tg)
        if term.name != t.president:
            mismatches.append(f"{t.year}: turkeys.csv={t.president!r} wikidata={term.name!r}")
        if term.qid not in presidents:
            raise ValueError(
                f"{t.year}: president {term.qid} ({term.name}) missing from presidents.csv"
            )
        rec = YearRecord(
            year=t.year,
            thanksgiving=tg,
            turkey=t,
            president_qid=term.qid,
            term_label=term.label,
            party=presidents[term.qid].party,
            term_year=term_year(t.year, term.start),
            lame_duck=_is_lame_duck(terms, term),
            election_year=is_presidential_election_year(t.year),
            midterm_year=is_midterm_year(t.year),
            late_thanksgiving=tg.day >= LATE_THANKSGIVING_DAY,
            ceremony=ceremonies.get(t.year),
            transcript=transcripts.get(t.year),
            dinner=dinners.get(t.year),
            dinner_prev=dinners.get(t.year - 1),
        )
        prev_tg = thanksgiving(t.year - 1)
        for spec in MACRO:
            rec.macro[spec.key] = _macro_at(macro[spec.key], spec.frequency, tg)
            rec.macro_prev[spec.key] = _macro_at(macro[spec.key], spec.frequency, prev_tg)
        for a in ASSETS:
            s = assets[a.key]
            rec.levels[a.key] = _macro_at(s, "daily", tg)
            rec.returns[a.key] = {}
            for h in HORIZONS:
                w = thanksgiving_window(s, tg, h)
                rec.returns[a.key][h.key] = w.ret if w else None
        records.append(rec)
    if mismatches:
        raise ValueError("president mismatch vs Wikidata:\n" + "\n".join(mismatches))
    return records
