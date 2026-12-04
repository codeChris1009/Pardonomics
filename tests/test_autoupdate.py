"""Source priority, merge rules and validation gates of the automatic yearly update.

Every test works on a copy of data/curated and derives its years and values from that copy,
so the suite keeps passing as the real tables grow each season.
"""

from __future__ import annotations

import datetime as dt
import shutil
from dataclasses import dataclass
from pathlib import Path

import pytest

from pardonomics import autoupdate, rehearsal
from pardonomics.calendar import thanksgiving
from pardonomics.config import CURATED_DIR
from pardonomics.facts import Fact, Table
from pardonomics.sources import wikidata

CSV_NAMES = ("turkeys.csv", "ceremonies.csv", "afbf_dinner.csv", "presidents.csv")
"""Tables the updater may rewrite."""


def fact(table: Table, field: str, value: str, source: str) -> Fact:
    return Fact(table, field, value, source, f"https://{source}.test/{field}")


@dataclass(frozen=True)
class Season:
    directory: Path
    last: int
    """Latest year already in the copy."""
    dinner: float
    turkey_price: float

    @property
    def new(self) -> int:
        return self.last + 1

    def day(self, year: int, offset_days: int) -> dt.date:
        """A day relative to that year's Thanksgiving."""
        return thanksgiving(year) + dt.timedelta(days=offset_days)

    def table(self, name: str) -> autoupdate.CsvTable:
        return autoupdate.CsvTable.load(self.directory / name)

    def row(self, name: str, year: int) -> dict[str, str] | None:
        return self.table(name).row(year)

    def unchanged(self, snapshot: dict[str, bytes]) -> bool:
        return all((self.directory / n).read_bytes() == snapshot[n] for n in CSV_NAMES)

    def snapshot(self) -> dict[str, bytes]:
        return {n: (self.directory / n).read_bytes() for n in CSV_NAMES}


@pytest.fixture
def season(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Season:
    directory = tmp_path / "curated"
    shutil.copytree(CURATED_DIR, directory)
    monkeypatch.setattr(autoupdate, "REPORT_PATH", tmp_path / "update_report.md")

    turkeys = autoupdate.CsvTable.load(directory / "turkeys.csv")
    last = turkeys.rows[-1]
    presidents = autoupdate.CsvTable.load(directory / "presidents.csv", provenance=False)
    qid = next(r["qid"] for r in presidents.rows if r["name"] == last["president"])
    term = wikidata.Term(qid, last["president"], dt.date(1900, 1, 1), None)

    def terms(*, offline: bool = False) -> list[wikidata.Term]:
        return [term]

    def party(qid: str, *, offline: bool = False) -> str:
        return "R"

    monkeypatch.setattr(wikidata, "load_terms", terms)
    monkeypatch.setattr(wikidata, "load_party", party)
    dinners = autoupdate.CsvTable.load(directory / "afbf_dinner.csv")
    last_dinner = dinners.rows[-1]
    return Season(
        directory,
        int(last["year"]),
        float(last_dinner["classic_dinner_usd"]),
        float(last_dinner["turkey_16lb_usd"]),
    )


def serve(monkeypatch: pytest.MonkeyPatch, facts: list[Fact]) -> None:
    def collect(
        year: int, known: list[str], report: autoupdate.Report, *, offline: bool
    ) -> list[Fact]:
        return facts

    monkeypatch.setattr(autoupdate, "collect", collect)


def new_season_facts(s: Season) -> list[Fact]:
    held = s.day(s.new, -2).isoformat()
    transcript = f"https://govinfo.test/DCPD-{s.new}01000.htm"
    return [
        fact("ceremonies", "date", held, "whitehouse"),
        fact("ceremonies", "date", held, "govinfo"),
        fact("ceremonies", "title", "Remarks at the Turkey Presentation Ceremony", "govinfo"),
        fact("ceremonies", "transcript_url", transcript, "govinfo"),
        fact("turkeys", "pardoned_name", "Pumpkin", "whitehouse"),
        fact("turkeys", "alternate_name", "Pie", "whitehouse"),
        fact("turkeys", "pardoned_name", "Pumpkin", "ntf"),
        fact("turkeys", "alternate_name", "Pie", "ntf"),
        fact("turkeys", "pardoned_weight_lb", "44", "ntf"),
        fact("turkeys", "alternate_weight_lb", "41", "ntf"),
        fact("turkeys", "origin", "Willmar, MN", "ntf"),
        fact("turkeys", "state", "MN", "ntf"),
        fact("afbf_dinner", "classic_dinner_usd", f"{s.dinner * 1.03:.2f}", "afbf"),
        fact("afbf_dinner", "turkey_16lb_usd", f"{s.turkey_price * 1.02:.2f}", "afbf"),
    ]


def test_season_year_switches_on_november_first() -> None:
    assert autoupdate.season_year(dt.date(2027, 10, 31)) == 2026
    assert autoupdate.season_year(dt.date(2027, 11, 1)) == 2027


def test_new_season_is_added_with_provenance(
    season: Season, monkeypatch: pytest.MonkeyPatch
) -> None:
    s = season
    serve(monkeypatch, new_season_facts(s))
    report = autoupdate.run(s.day(s.new, 5), offline=True, directory=s.directory)

    turkey = s.row("turkeys.csv", s.new)
    assert turkey is not None
    assert (turkey["pardoned_name"], turkey["alternate_name"]) == ("Pumpkin", "Pie")
    assert (turkey["name_theme"], turkey["pair_style"]) == ("food", "phrase")
    assert turkey["verified_by"] == "ntf+whitehouse"
    for owned in ("pardoned_name=whitehouse", "pardoned_weight_lb=ntf", "name_theme=rule"):
        assert owned in turkey["field_sources"]
    ceremony = s.row("ceremonies.csv", s.new)
    assert ceremony is not None
    assert (ceremony["date"], ceremony["source"]) == (s.day(s.new, -2).isoformat(), "govinfo")
    assert "date=govinfo" in ceremony["field_sources"]
    assert s.row("afbf_dinner.csv", s.new) is not None
    assert any(f"turkeys.pardoned_name {s.new}" in c for c in report.changes)
    assert not report.problems


def test_turkey_waits_until_the_ceremony_is_held(
    season: Season, monkeypatch: pytest.MonkeyPatch
) -> None:
    s = season
    serve(monkeypatch, new_season_facts(s))
    report = autoupdate.run(s.day(s.new, -5), offline=True, directory=s.directory)
    assert s.row("turkeys.csv", s.new) is None
    assert s.row("ceremonies.csv", s.new) is not None
    assert any("waiting" in n for n in report.notes)


def test_hand_curated_cells_are_kept_and_blanks_filled(
    season: Season, monkeypatch: pytest.MonkeyPatch
) -> None:
    s = season
    turkeys = s.table("turkeys.csv")
    hand = turkeys.row(s.last)
    assert hand is not None
    hand |= {"pardoned_weight_lb": "42", "producer": "", "verified_by": "wikipedia"}
    hand["field_sources"] = ""
    turkeys.write(s.directory / "turkeys.csv")
    serve(
        monkeypatch,
        [
            fact("turkeys", "pardoned_weight_lb", "45", "ntf"),
            fact("turkeys", "producer", "Deans Gap Farm", "whitehouse"),
        ],
    )
    report = autoupdate.run(s.day(s.last, 9), offline=True, directory=s.directory)
    after = s.row("turkeys.csv", s.last)
    assert after is not None
    assert (after["pardoned_weight_lb"], after["producer"]) == ("42", "Deans Gap Farm")
    assert after["verified_by"] == "wikipedia+whitehouse"
    assert after["field_sources"] == "producer=whitehouse"
    assert any("kept" in n and "pardoned_weight_lb" in n for n in report.notes)


def test_higher_tier_replaces_a_value_the_updater_wrote(
    season: Season, monkeypatch: pytest.MonkeyPatch
) -> None:
    s = season
    app = "https://app.test/remarks-the-thanksgiving-turkey-presentation-ceremony-99"
    held = s.day(s.new, -2).isoformat()
    serve(
        monkeypatch,
        [fact("ceremonies", "date", held, "app"), fact("ceremonies", "transcript_url", app, "app")],
    )
    autoupdate.run(s.day(s.new, 5), offline=True, directory=s.directory)
    first = s.row("ceremonies.csv", s.new)
    assert first is not None
    assert first["transcript_url"] == app

    official = f"https://govinfo.test/DCPD-{s.new}01000.htm"
    serve(monkeypatch, [fact("ceremonies", "transcript_url", official, "govinfo")])
    autoupdate.run(s.day(s.new, 25), offline=True, directory=s.directory)
    ceremony = s.row("ceremonies.csv", s.new)
    assert ceremony is not None
    assert ceremony["transcript_url"] == official
    assert "transcript_url=govinfo" in ceremony["field_sources"]


def test_equal_tier_disagreement_rejects_without_writing(
    season: Season, monkeypatch: pytest.MonkeyPatch
) -> None:
    s = season
    facts = [
        f for f in new_season_facts(s) if not (f.source == "ntf" and f.field == "alternate_name")
    ]
    serve(monkeypatch, [*facts, fact("turkeys", "alternate_name", "Crust", "ntf")])
    before = s.snapshot()
    with pytest.raises(autoupdate.UpdateRejected, match="alternate_name"):
        autoupdate.run(s.day(s.new, 5), offline=True, directory=s.directory)
    assert s.unchanged(before)


@pytest.mark.parametrize(
    ("table", "field", "message"),
    [
        ("afbf_dinner", "classic_dinner_usd", "changed"),
        ("turkeys", "pardoned_weight_lb", "outside"),
        ("ceremonies", "date", "not within"),
    ],
)
def test_validation_gates_reject_implausible_values(
    season: Season, monkeypatch: pytest.MonkeyPatch, table: Table, field: str, message: str
) -> None:
    s = season
    bad = {
        "classic_dinner_usd": fact(table, field, f"{s.dinner * 1.9:.2f}", "afbf"),
        "pardoned_weight_lb": fact(table, field, "4", "ntf"),
        "date": fact(table, field, s.day(s.new, -40).isoformat(), "govinfo"),
    }[field]
    facts = [f for f in new_season_facts(s) if (f.table, f.field) != (table, field)]
    serve(monkeypatch, [*facts, bad])
    before = s.snapshot()
    with pytest.raises(autoupdate.UpdateRejected, match=message):
        autoupdate.run(s.day(s.new, 5), offline=True, directory=s.directory)
    assert s.unchanged(before)


def test_missing_values_are_listed_only_once_the_season_should_be_complete(
    season: Season, monkeypatch: pytest.MonkeyPatch
) -> None:
    s = season
    partial = [f for f in new_season_facts(s) if f.field != "transcript_url"]
    serve(monkeypatch, partial)
    early = autoupdate.run(s.day(s.new, 5), offline=True, directory=s.directory)
    assert early.missing == []

    late = dt.date(s.new, *autoupdate.COMPLETE_BY)
    report = autoupdate.run(late, offline=True, directory=s.directory)
    assert report.missing == [f"ceremonies.transcript_url {s.new}: empty"]
    assert "Missing after the season should be complete" in report.markdown()


def test_missing_rows_are_named(season: Season, monkeypatch: pytest.MonkeyPatch) -> None:
    s = season
    serve(monkeypatch, [])
    report = autoupdate.run(dt.date(s.new, 12, 31), offline=True, directory=s.directory)
    assert report.missing == [
        f"ceremonies {s.new}: no row yet",
        f"turkeys {s.new}: no row yet",
        f"afbf_dinner {s.new}: no row yet",
    ]


def record_facts(s: Season) -> list[Fact]:
    """Facts that restate the latest season on record, as official sources would."""
    sources: dict[Table, str] = {"turkeys": "whitehouse", "ceremonies": "govinfo"}
    facts: list[Fact] = []
    for table, columns in autoupdate.FIELDS.items():
        row = s.row(f"{table}.csv", s.last) or {}
        source = sources.get(table, "afbf")
        facts += [fact(table, c, row[c], source) for c in columns if row.get(c)]
    return facts


def test_rehearsal_recovers_the_last_season(
    season: Season, monkeypatch: pytest.MonkeyPatch
) -> None:
    s = season
    serve(monkeypatch, record_facts(s))
    before = s.snapshot()
    result = rehearsal.run(offline=True, directory=s.directory)
    assert result.year == s.last
    assert result.ok, result.markdown()
    assert {c.status for c in result.checks} <= {"match", "missing"}
    assert s.unchanged(before)


def test_rehearsal_fails_when_a_core_value_comes_back_different(
    season: Season, monkeypatch: pytest.MonkeyPatch
) -> None:
    s = season
    facts = [f for f in record_facts(s) if f.field != "classic_dinner_usd"]
    on_record = s.row("afbf_dinner.csv", s.last)
    assert on_record is not None
    wrong = f"{float(on_record['classic_dinner_usd']) * 1.1:.2f}"
    serve(monkeypatch, [*facts, fact("afbf_dinner", "classic_dinner_usd", wrong, "afbf")])
    result = rehearsal.run(offline=True, directory=s.directory)
    assert not result.ok
    assert [c.field for c in result.checks if c.failed] == ["classic_dinner_usd"]
    assert "needs attention" in result.markdown()
