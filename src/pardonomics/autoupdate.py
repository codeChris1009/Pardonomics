"""Fully automatic yearly update of data/curated/ from official sources.

Each season year, values are read from official sources, resolved by source priority, merged
into the curated CSVs and checked by validation gates. Only when every gate passes are the CSVs
rewritten; otherwise nothing is written and the run fails loudly so the site keeps its last good
data.

Merge rules, per cell:
- an empty cell is filled from the highest-priority source that has a value
- a cell this updater filled earlier is replaced when a higher-priority source appears later
- a hand-curated cell (years before automation) is never overwritten; disagreements are reported
"""

from __future__ import annotations

import csv
import datetime as dt
import logging
import re
import shutil
import tempfile
import urllib.error
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path
from typing import Final

from pardonomics import curated, naming
from pardonomics.calendar import thanksgiving
from pardonomics.config import APP_DOC_BASE, APP_SLUG_PREFIXES, CURATED_DIR, DERIVED_DIR
from pardonomics.facts import SOURCE_TIERS, Fact, Table, same_value
from pardonomics.http import FetchError
from pardonomics.sources import afbf, govinfo, ntf, transcripts, webpage, whitehouse, wikidata

log = logging.getLogger(__name__)

SEASON_START: Final = (11, 1)
"""From this day on, the season year is the current year; before it, the previous one."""
REPORT_PATH: Final = DERIVED_DIR / "update_report.md"
"""Markdown summary of the last run, committed next to the data it explains."""
PROVENANCE_COLUMN: Final = "field_sources"
"""CSV column recording which source filled each auto-managed cell, as `field=source;...`."""
APP_PROBE_AHEAD: Final = 4
"""Unseen numeric suffixes probed past the highest known one per APP slug family."""
CEREMONY_WINDOW_DAYS: Final = 14
"""A pardon ceremony takes place within this many days before Thanksgiving."""
WEIGHT_RANGE_LB: Final = (15.0, 70.0)
"""Plausible weight of a presented turkey."""
DINNER_RANGE_USD: Final = (20.0, 200.0)
"""Plausible AFBF dinner-for-10 total."""
MAX_YEARLY_CHANGE: Final = {"classic_dinner_usd": 0.4, "turkey_16lb_usd": 0.5}
"""Largest believable year-over-year change; beyond it a parse error is more likely."""
NAME_RE: Final = re.compile(r"^[A-Z][A-Za-z' -]{0,30}$")
"""Shape of a turkey name."""
COMPLETE_BY: Final = (12, 10)
"""Month and day of the season year by which every REQUIRED value should be in. Official
releases come out by Thanksgiving week and GovInfo publishes the transcript within days."""

FIELDS: Final[dict[Table, tuple[str, ...]]] = {
    "turkeys": (
        "pardoned_name",
        "alternate_name",
        "pardoned_weight_lb",
        "alternate_weight_lb",
        "origin",
        "state",
        "producer",
        "destination",
    ),
    "ceremonies": ("date", "title", "transcript_url"),
    "afbf_dinner": ("classic_dinner_usd", "turkey_16lb_usd"),
}
"""Cells the updater manages, per table."""
STRICT: Final = frozenset(
    {
        ("turkeys", "pardoned_name"),
        ("turkeys", "alternate_name"),
        ("turkeys", "pardoned_weight_lb"),
        ("turkeys", "alternate_weight_lb"),
        ("turkeys", "state"),
        ("ceremonies", "date"),
        ("afbf_dinner", "classic_dinner_usd"),
        ("afbf_dinner", "turkey_16lb_usd"),
    }
)
"""Fields where two equally ranked sources disagreeing stops the run instead of picking one."""
REQUIRED: Final[dict[Table, tuple[str, ...]]] = {
    "ceremonies": ("date", "transcript_url"),
    "turkeys": (
        "pardoned_name",
        "alternate_name",
        "pardoned_weight_lb",
        "alternate_weight_lb",
        "state",
    ),
    "afbf_dinner": ("classic_dinner_usd", "turkey_16lb_usd"),
}
"""Values a finished season must have. Missing ones do not stop the run, since partial data is
still worth publishing, but after COMPLETE_BY they are listed so the workflow can alert."""


class UpdateRejected(RuntimeError):
    def __init__(self, problems: list[str]) -> None:
        super().__init__("; ".join(problems))
        self.problems = problems


@dataclass
class Report:
    year: int
    today: dt.date
    consulted: dict[str, str] = field(default_factory=dict)
    changes: list[str] = field(default_factory=list)
    notes: list[str] = field(default_factory=list)
    problems: list[str] = field(default_factory=list)
    missing: list[str] = field(default_factory=list)

    def markdown(self) -> str:
        def section(title: str, items: list[str], empty: str) -> list[str]:
            return ["", f"## {title}", *([f"- {i}" for i in items] or [empty])]

        lines = [f"# Pardonomics automatic update: season {self.year} ({self.today.isoformat()})"]
        lines += section("Sources", [f"{k}: {v}" for k, v in self.consulted.items()], "none")
        lines += section("Problems (nothing written)", self.problems, "None.")
        lines += section("Changes", self.changes, "No changes.")
        lines += section("Kept values that other sources disagree with", self.notes, "None.")
        if self.missing:
            lines += section("Missing after the season should be complete", self.missing, "")
        return "\n".join(lines) + "\n"


@dataclass
class CsvTable:
    header: list[str]
    rows: list[dict[str, str]]

    @classmethod
    def load(cls, path: Path, *, provenance: bool = True) -> CsvTable:
        with path.open(newline="", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            header = list(reader.fieldnames or [])
            rows = list(reader)
        if provenance and PROVENANCE_COLUMN not in header:
            header.append(PROVENANCE_COLUMN)
            for r in rows:
                r[PROVENANCE_COLUMN] = ""
        return cls(header, rows)

    def row(self, year: int) -> dict[str, str] | None:
        return next((r for r in self.rows if r.get("year") == str(year)), None)

    def add(self, row: dict[str, str]) -> dict[str, str]:
        full = {h: row.get(h, "") for h in self.header}
        self.rows.append(full)
        self.rows.sort(key=lambda r: int(r["year"]) if "year" in r else 0)
        return full

    def write(self, path: Path) -> None:
        with path.open("w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=self.header, lineterminator="\n")
            w.writeheader()
            w.writerows(self.rows)


def season_year(today: dt.date) -> int:
    return today.year if today >= dt.date(today.year, *SEASON_START) else today.year - 1


def _owners(row: dict[str, str]) -> dict[str, str]:
    pairs = (p.split("=", 1) for p in row.get(PROVENANCE_COLUMN, "").split(";") if "=" in p)
    return dict(pairs)


def _set_owners(row: dict[str, str], owners: dict[str, str]) -> None:
    row[PROVENANCE_COLUMN] = ";".join(f"{k}={v}" for k, v in sorted(owners.items()))


def _app_slug_suffix(url: str, prefix: str) -> int | None:
    slug = url.rstrip("/").rsplit("/", 1)[-1]
    if slug == prefix:
        return -1
    if slug.startswith(prefix + "-") and slug[len(prefix) + 1 :].isdigit():
        return int(slug[len(prefix) + 1 :])
    return None


def app_facts(year: int, known_urls: list[str], *, offline: bool) -> list[Fact]:
    """Probe APP for the next transcript in each slug family (APP has no listing to query)."""
    facts: list[Fact] = []
    for prefix in APP_SLUG_PREFIXES:
        suffixes = [s for u in known_urls if (s := _app_slug_suffix(u, prefix)) is not None]
        start = max(suffixes, default=-1) + 1
        for n in range(start, start + APP_PROBE_AHEAD):
            url = f"{APP_DOC_BASE}{prefix}-{n}" if n >= 0 else f"{APP_DOC_BASE}{prefix}"
            if url in known_urls:
                continue
            try:
                t = transcripts.load(url, offline=offline)
            except (FetchError, urllib.error.URLError, ValueError) as e:
                log.info("no APP transcript at %s (%s)", url, e)
                continue
            if t.date.year == year:
                facts += [
                    Fact("ceremonies", "date", t.date.isoformat(), "app", url),
                    Fact("ceremonies", "title", t.title, "app", url),
                    Fact("ceremonies", "transcript_url", url, "app", url),
                ]
    return facts


def collect(year: int, known_urls: list[str], report: Report, *, offline: bool) -> list[Fact]:
    loaders: dict[str, Callable[[], list[Fact]]] = {
        "govinfo": lambda: govinfo.load(year, offline=offline),
        "app": lambda: app_facts(year, known_urls, offline=offline),
        "whitehouse": lambda: whitehouse.load(year, offline=offline),
        "ntf": lambda: ntf.load(year, offline=offline),
        "afbf": lambda: afbf.load(year, offline=offline),
    }
    facts: list[Fact] = []
    for name, load in loaders.items():
        try:
            got = load()
        except (FetchError, urllib.error.URLError, TimeoutError, ValueError) as e:
            report.consulted[name] = f"unavailable ({e})"
            continue
        report.consulted[name] = f"{len(got)} values"
        facts += got
    return facts


def resolve(facts: list[Fact], report: Report) -> dict[tuple[Table, str], Fact]:
    grouped: dict[tuple[Table, str], list[Fact]] = {}
    for f in facts:
        grouped.setdefault((f.table, f.field), []).append(f)
    chosen: dict[tuple[Table, str], Fact] = {}
    for key, group in grouped.items():
        ranked = sorted(group, key=lambda f: f.rank)
        best = ranked[0]
        chosen[key] = best
        for other in ranked[1:]:
            if same_value(other.value, best.value):
                continue
            where = (
                f"{key[0]}.{key[1]}: {best.value!r} ({best.source})"
                f" vs {other.value!r} ({other.source})"
            )
            if key in STRICT and other.rank[0] == best.rank[0]:
                report.problems.append(f"equally ranked sources disagree on {where}")
            else:
                report.notes.append(f"higher-priority source kept for {where}")
    return chosen


def _apply(
    table: Table, row: dict[str, str], chosen: dict[tuple[Table, str], Fact], report: Report
) -> set[str]:
    """Merge chosen values into `row`; return the sources that changed it."""
    owners = _owners(row)
    used: set[str] = set()
    for name in FIELDS[table]:
        fact = chosen.get((table, name))
        if fact is None:
            continue
        current = row.get(name, "")
        owner = owners.get(name)
        if current == "":
            reason = "filled"
        elif same_value(current, fact.value):
            if owner and fact.rank[0] < SOURCE_TIERS.get(owner, 0):
                owners[name] = fact.source
                used.add(fact.source)
            continue
        elif owner in SOURCE_TIERS and fact.rank[0] < SOURCE_TIERS[owner]:
            reason = f"replaced {current!r} from {owner}"
        else:
            who = owner or "hand-curated"
            report.notes.append(
                f"{table}.{name} {row['year']}: kept {current!r} ({who}), {fact.source} says"
                f" {fact.value!r}"
            )
            continue
        row[name] = fact.value
        owners[name] = fact.source
        used.add(fact.source)
        report.changes.append(
            f"{table}.{name} {row['year']} = {fact.value!r} ({reason}; {fact.source} {fact.url})"
        )
    _set_owners(row, owners)
    return used


@dataclass
class Tables:
    turkeys: CsvTable
    ceremonies: CsvTable
    dinners: CsvTable
    presidents: CsvTable

    @classmethod
    def load(cls, directory: Path) -> Tables:
        return cls(
            CsvTable.load(directory / "turkeys.csv"),
            CsvTable.load(directory / "ceremonies.csv"),
            CsvTable.load(directory / "afbf_dinner.csv"),
            CsvTable.load(directory / "presidents.csv", provenance=False),
        )

    def table(self, name: Table) -> CsvTable:
        tables: dict[Table, CsvTable] = {
            "turkeys": self.turkeys,
            "ceremonies": self.ceremonies,
            "afbf_dinner": self.dinners,
        }
        return tables[name]

    def write(self, directory: Path) -> None:
        self.turkeys.write(directory / "turkeys.csv")
        self.ceremonies.write(directory / "ceremonies.csv")
        self.dinners.write(directory / "afbf_dinner.csv")
        self.presidents.write(directory / "presidents.csv")


def merge(
    year: int,
    today: dt.date,
    chosen: dict[tuple[Table, str], Fact],
    tables: Tables,
    terms: list[wikidata.Term],
    report: Report,
    *,
    offline: bool,
) -> None:
    has = {key for key in chosen if key[0] == "ceremonies"}
    ceremony = tables.ceremonies.row(year)
    if ceremony is None and ("ceremonies", "date") in has:
        first = chosen.get(("ceremonies", "transcript_url")) or chosen[("ceremonies", "date")]
        ceremony = tables.ceremonies.add(
            {"year": str(year), "event_type": "turkey_presentation", "source": first.source}
        )
    if ceremony is not None:
        _apply("ceremonies", ceremony, chosen, report)

    turkey = tables.turkeys.row(year)
    names_known = ("turkeys", "pardoned_name") in chosen and ("turkeys", "alternate_name") in chosen
    held = ceremony is not None and dt.date.fromisoformat(ceremony["date"]) <= today
    if turkey is None and names_known and held:
        term = wikidata.term_on(terms, thanksgiving(year))
        turkey = tables.turkeys.add(
            {"year": str(year), "president": term.name, "official_pardon": "true"}
        )
        _ensure_president(term, tables, report, offline=offline)
    elif turkey is None:
        report.notes.append(f"turkeys {year}: waiting for both names and a held ceremony")
    if turkey is not None:
        used = _apply("turkeys", turkey, chosen, report)
        owners = _owners(turkey)
        if not turkey["name_theme"] or owners.get("name_theme") == "rule":
            turkey["name_theme"] = naming.name_theme(turkey["pardoned_name"])
            turkey["pair_style"] = naming.pair_style(
                turkey["pardoned_name"], turkey["alternate_name"]
            )
            owners |= {"name_theme": "rule", "pair_style": "rule"}
            _set_owners(turkey, owners)
        if used:
            tokens = [t for t in turkey["verified_by"].split("+") if t]
            turkey["verified_by"] = "+".join(dict.fromkeys(tokens + sorted(used)))

    dinner = tables.dinners.row(year)
    if dinner is None and ("afbf_dinner", "classic_dinner_usd") in chosen:
        dinner = tables.dinners.add({"year": str(year), "source": "afbf"})
    if dinner is not None:
        _apply("afbf_dinner", dinner, chosen, report)


def _ensure_president(
    term: wikidata.Term, tables: Tables, report: Report, *, offline: bool
) -> None:
    if any(r["qid"] == term.qid for r in tables.presidents.rows):
        return
    party = wikidata.load_party(term.qid, offline=offline)
    tables.presidents.rows.append({"qid": term.qid, "name": term.name, "party": party})
    report.changes.append(f"presidents {term.qid} {term.name} = {party} (wikidata P102)")


def validate(year: int, tables: Tables, terms: list[wikidata.Term]) -> list[str]:
    """Gates that stand in for a human reviewer. Each message names the failing value."""
    problems: list[str] = []
    with tempfile.TemporaryDirectory() as tmp:
        directory = Path(tmp)
        tables.write(directory)
        shutil.copy(CURATED_DIR / "sources.csv", directory / "sources.csv")
        try:
            curated.load_turkeys(directory)
            curated.load_ceremonies(directory)
            curated.load_dinners(directory)
            curated.load_presidents(directory)
        except (curated.CuratedDataError, ValueError, KeyError) as e:
            problems.append(f"curated tables invalid: {e}")

    tg = thanksgiving(year)
    if t := tables.turkeys.row(year):
        names = [n for n in (t["pardoned_name"], t["alternate_name"]) if n]
        problems += [f"turkeys {year}: odd name {n!r}" for n in names if not NAME_RE.match(n)]
        if len(names) == 2 and same_value(*names):
            problems.append(f"turkeys {year}: both turkeys named {names[0]!r}")
        for col in ("pardoned_weight_lb", "alternate_weight_lb"):
            if t[col] and not WEIGHT_RANGE_LB[0] <= float(t[col]) <= WEIGHT_RANGE_LB[1]:
                problems.append(f"turkeys {year}: {col} {t[col]} outside {WEIGHT_RANGE_LB}")
        if t["state"] and t["state"] not in webpage.STATE_CODES.values():
            problems.append(f"turkeys {year}: unknown state {t['state']!r}")
        expected = wikidata.term_on(terms, tg).name
        if t["president"] != expected:
            problems.append(f"turkeys {year}: president {t['president']!r} != {expected!r}")
    if c := tables.ceremonies.row(year):
        day = dt.date.fromisoformat(c["date"])
        if not tg - dt.timedelta(days=CEREMONY_WINDOW_DAYS) <= day <= tg:
            problems.append(
                f"ceremonies {year}: date {day} not within {CEREMONY_WINDOW_DAYS} days before {tg}"
            )
    if (d := tables.dinners.row(year)) and d["classic_dinner_usd"]:
        total = float(d["classic_dinner_usd"])
        if not DINNER_RANGE_USD[0] <= total <= DINNER_RANGE_USD[1]:
            problems.append(f"afbf_dinner {year}: total {total} outside {DINNER_RANGE_USD}")
        if d["turkey_16lb_usd"] and float(d["turkey_16lb_usd"]) >= total:
            problems.append(f"afbf_dinner {year}: turkey price not below the dinner total")
        if prev := tables.dinners.row(year - 1):
            for col, limit in MAX_YEARLY_CHANGE.items():
                if d[col] and prev[col]:
                    change = float(d[col]) / float(prev[col]) - 1
                    if abs(change) > limit:
                        problems.append(
                            f"afbf_dinner {year}: {col} changed {change:+.0%} vs {year - 1}"
                        )
    return problems


def missing(year: int, tables: Tables) -> list[str]:
    """REQUIRED values of `year` that are still empty, or whole rows that do not exist yet."""
    gaps: list[str] = []
    for name, columns in REQUIRED.items():
        row = tables.table(name).row(year)
        if row is None:
            gaps.append(f"{name} {year}: no row yet")
        else:
            gaps += [f"{name}.{c} {year}: empty" for c in columns if not row.get(c)]
    return gaps


def run(
    today: dt.date | None = None,
    *,
    offline: bool = False,
    directory: Path = CURATED_DIR,
    report_path: Path | None = None,
) -> Report:
    today = today or dt.date.today()
    year = season_year(today)
    report = Report(year, today)
    tables = Tables.load(directory)
    terms = wikidata.load_terms(offline=offline)
    known_urls = [r["transcript_url"] for r in tables.ceremonies.rows if r["transcript_url"]]
    chosen = resolve(collect(year, known_urls, report, offline=offline), report)
    if not report.problems:
        merge(year, today, chosen, tables, terms, report, offline=offline)
        report.problems += validate(year, tables, terms)
        if today >= dt.date(year, *COMPLETE_BY):
            report.missing = missing(year, tables)
    path = report_path or REPORT_PATH
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(report.markdown(), encoding="utf-8")
    if report.problems:
        raise UpdateRejected(report.problems)
    if report.changes:
        tables.write(directory)
    return report
