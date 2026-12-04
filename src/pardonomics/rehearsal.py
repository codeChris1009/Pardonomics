"""Pre-season rehearsal: rebuild the last finished season from official sources and compare.

The yearly update meets real pages only once a year, so a site redesign or a new press-release
wording would otherwise surface in the middle of the season. The rehearsal copies data/curated,
deletes the latest season from the copy, runs the updater on it as if two weeks after that
Thanksgiving, and compares what came back with the values on record. Nothing real is written.
"""

from __future__ import annotations

import datetime as dt
import shutil
import tempfile
from dataclasses import dataclass
from pathlib import Path
from typing import Final, Literal

from pardonomics import autoupdate
from pardonomics.calendar import thanksgiving
from pardonomics.config import CURATED_DIR
from pardonomics.facts import Table, same_value

DAYS_AFTER_THANKSGIVING: Final = 14
"""Pretend date of the rehearsal run, relative to that season's Thanksgiving."""
CORE: Final = frozenset(
    {
        ("turkeys", "pardoned_name"),
        ("turkeys", "alternate_name"),
        ("ceremonies", "date"),
        ("afbf_dinner", "classic_dinner_usd"),
        ("afbf_dinner", "turkey_16lb_usd"),
    }
)
"""Values the updater must recover exactly. Other fields are reported but do not fail the run:
hand-curated years often hold a different wording (an origin county, a news-reported weight)."""

Status = Literal["match", "differs", "missing", "new"]


@dataclass(frozen=True, slots=True)
class Check:
    table: Table
    field: str
    on_record: str
    recovered: str

    @property
    def status(self) -> Status:
        if not self.recovered:
            return "missing"
        if not self.on_record:
            return "new"
        return "match" if same_value(self.on_record, self.recovered) else "differs"

    @property
    def failed(self) -> bool:
        return (self.table, self.field) in CORE and self.status in ("missing", "differs")


@dataclass(frozen=True, slots=True)
class Rehearsal:
    year: int
    checks: list[Check]
    rejected: list[str]

    @property
    def ok(self) -> bool:
        return not self.rejected and not any(c.failed for c in self.checks)

    def markdown(self) -> str:
        lines = [f"# Pre-season rehearsal: season {self.year}", ""]
        if self.rejected:
            lines += ["Update rejected:", *[f"- {p}" for p in self.rejected], ""]
        lines += ["| field | on record | recovered | status |", "|---|---|---|---|"]
        for c in self.checks:
            mark = " ✘" if c.failed else ""
            lines.append(
                f"| {c.table}.{c.field} | {c.on_record} | {c.recovered} | {c.status}{mark} |"
            )
        lines += ["", "Result: " + ("✔ ready for the season" if self.ok else "✘ needs attention")]
        return "\n".join(lines) + "\n"


def run(
    year: int | None = None, *, offline: bool = False, directory: Path = CURATED_DIR
) -> Rehearsal:
    with tempfile.TemporaryDirectory() as tmp:
        copy = Path(tmp) / "curated"
        shutil.copytree(directory, copy)
        tables = autoupdate.Tables.load(copy)
        year = year or int(tables.turkeys.rows[-1]["year"])
        record: dict[Table, dict[str, str]] = {}
        for name in autoupdate.FIELDS:
            table = tables.table(name)
            record[name] = dict(table.row(year) or {})
            table.rows = [r for r in table.rows if r.get("year") != str(year)]
        tables.write(copy)

        today = thanksgiving(year) + dt.timedelta(days=DAYS_AFTER_THANKSGIVING)
        rejected: list[str] = []
        try:
            autoupdate.run(today, offline=offline, directory=copy, report_path=Path(tmp) / "r.md")
        except autoupdate.UpdateRejected as e:
            rejected = e.problems
        rebuilt = autoupdate.Tables.load(copy)

    checks = [
        Check(name, column, record[name].get(column, ""), (row or {}).get(column, ""))
        for name, columns in autoupdate.FIELDS.items()
        for row in [rebuilt.table(name).row(year)]
        for column in columns
    ]
    return Rehearsal(year, checks, rejected)
