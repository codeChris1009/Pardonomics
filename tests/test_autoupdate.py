"""Source priority, merge rules and validation gates of the automatic yearly update."""

from __future__ import annotations

import csv
import datetime as dt
import shutil
from pathlib import Path

import pytest

from pardonomics import autoupdate
from pardonomics.config import CURATED_DIR
from pardonomics.facts import Fact, Table
from pardonomics.sources import wikidata

TRUMP = wikidata.Term("Q22686", "Donald Trump", dt.date(2025, 1, 20), None)
"""Term covering the test seasons."""


def fact(table: Table, field: str, value: str, source: str) -> Fact:
    return Fact(table, field, value, source, f"https://{source}.test/{field}")


@pytest.fixture
def curated_copy(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    directory = tmp_path / "curated"
    shutil.copytree(CURATED_DIR, directory)
    monkeypatch.setattr(autoupdate, "REPORT_PATH", tmp_path / "update_report.md")

    def terms(*, offline: bool = False) -> list[wikidata.Term]:
        return [TRUMP]

    def party(qid: str, *, offline: bool = False) -> str:
        return "R"

    monkeypatch.setattr(wikidata, "load_terms", terms)
    monkeypatch.setattr(wikidata, "load_party", party)
    return directory


def serve(monkeypatch: pytest.MonkeyPatch, facts: list[Fact]) -> None:
    def collect(
        year: int, known: list[str], report: autoupdate.Report, *, offline: bool
    ) -> list[Fact]:
        return facts

    monkeypatch.setattr(autoupdate, "collect", collect)


def rows(directory: Path, name: str) -> dict[str, dict[str, str]]:
    with (directory / name).open(newline="", encoding="utf-8") as f:
        return {r["year"]: r for r in csv.DictReader(f)}


NEW_SEASON = [
    fact("ceremonies", "date", "2027-11-23", "whitehouse"),
    fact("ceremonies", "date", "2027-11-23", "govinfo"),
    fact(
        "ceremonies", "title", "Remarks at the Thanksgiving Turkey Presentation Ceremony", "govinfo"
    ),
    fact("ceremonies", "transcript_url", "https://govinfo.test/DCPD-202701000.htm", "govinfo"),
    fact("turkeys", "pardoned_name", "Pumpkin", "whitehouse"),
    fact("turkeys", "alternate_name", "Pie", "whitehouse"),
    fact("turkeys", "pardoned_name", "Pumpkin", "ntf"),
    fact("turkeys", "alternate_name", "Pie", "ntf"),
    fact("turkeys", "pardoned_weight_lb", "44", "ntf"),
    fact("turkeys", "alternate_weight_lb", "41", "ntf"),
    fact("turkeys", "origin", "Willmar, MN", "ntf"),
    fact("turkeys", "state", "MN", "ntf"),
    fact("afbf_dinner", "classic_dinner_usd", "60.10", "afbf"),
    fact("afbf_dinner", "turkey_16lb_usd", "24.00", "afbf"),
]


def test_season_year_switches_on_november_first() -> None:
    assert autoupdate.season_year(dt.date(2027, 10, 31)) == 2026
    assert autoupdate.season_year(dt.date(2027, 11, 1)) == 2027


def test_new_season_is_added_with_provenance(
    curated_copy: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    serve(monkeypatch, NEW_SEASON)
    report = autoupdate.run(dt.date(2027, 11, 30), offline=True, directory=curated_copy)

    turkey = rows(curated_copy, "turkeys.csv")["2027"]
    assert (turkey["president"], turkey["pardoned_name"], turkey["alternate_name"]) == (
        "Donald Trump",
        "Pumpkin",
        "Pie",
    )
    assert (turkey["name_theme"], turkey["pair_style"]) == ("food", "phrase")
    assert turkey["verified_by"] == "ntf+whitehouse"
    assert "pardoned_name=whitehouse" in turkey["field_sources"]
    assert "pardoned_weight_lb=ntf" in turkey["field_sources"]
    assert "name_theme=rule" in turkey["field_sources"]
    ceremony = rows(curated_copy, "ceremonies.csv")["2027"]
    assert (ceremony["date"], ceremony["source"]) == ("2027-11-23", "govinfo")
    assert "date=govinfo" in ceremony["field_sources"]
    assert rows(curated_copy, "afbf_dinner.csv")["2027"]["classic_dinner_usd"] == "60.10"
    assert any("turkeys.pardoned_name 2027" in c for c in report.changes)
    assert not report.problems


def test_turkey_waits_until_the_ceremony_is_held(
    curated_copy: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    serve(monkeypatch, NEW_SEASON)
    report = autoupdate.run(dt.date(2027, 11, 20), offline=True, directory=curated_copy)
    assert "2027" not in rows(curated_copy, "turkeys.csv")
    assert rows(curated_copy, "ceremonies.csv")["2027"]["date"] == "2027-11-23"
    assert any("waiting" in n for n in report.notes)


def test_hand_curated_cells_are_kept_and_blanks_filled(
    curated_copy: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    before = rows(curated_copy, "turkeys.csv")["2026"]
    serve(
        monkeypatch,
        [
            fact("turkeys", "pardoned_weight_lb", "45", "ntf"),
            fact("turkeys", "producer", "Deans Gap Farm", "whitehouse"),
        ],
    )
    report = autoupdate.run(dt.date(2026, 12, 3), offline=True, directory=curated_copy)
    after = rows(curated_copy, "turkeys.csv")["2026"]
    assert after["pardoned_weight_lb"] == before["pardoned_weight_lb"]
    assert (before["producer"], after["producer"]) == ("", "Deans Gap Farm")
    assert after["verified_by"] == before["verified_by"] + "+whitehouse"
    assert any("kept" in n and "pardoned_weight_lb" in n for n in report.notes)


def test_higher_tier_replaces_a_value_the_updater_wrote(
    curated_copy: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    app = "https://app.test/remarks-the-thanksgiving-turkey-presentation-ceremony-30"
    serve(
        monkeypatch,
        [
            fact("ceremonies", "date", "2027-11-23", "app"),
            fact("ceremonies", "transcript_url", app, "app"),
        ],
    )
    autoupdate.run(dt.date(2027, 11, 30), offline=True, directory=curated_copy)
    assert rows(curated_copy, "ceremonies.csv")["2027"]["transcript_url"] == app

    official = "https://govinfo.test/DCPD-202701000.htm"
    serve(monkeypatch, [fact("ceremonies", "transcript_url", official, "govinfo")])
    autoupdate.run(dt.date(2027, 12, 20), offline=True, directory=curated_copy)
    ceremony = rows(curated_copy, "ceremonies.csv")["2027"]
    assert ceremony["transcript_url"] == official
    assert "transcript_url=govinfo" in ceremony["field_sources"]


def _unchanged(directory: Path) -> bool:
    return all(
        (directory / n).read_bytes() == (CURATED_DIR / n).read_bytes()
        for n in ("turkeys.csv", "ceremonies.csv", "afbf_dinner.csv", "presidents.csv")
    )


def test_equal_tier_disagreement_rejects_without_writing(
    curated_copy: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    conflict = [f for f in NEW_SEASON if not (f.source == "ntf" and f.field == "alternate_name")]
    serve(monkeypatch, [*conflict, fact("turkeys", "alternate_name", "Crust", "ntf")])
    with pytest.raises(autoupdate.UpdateRejected, match="alternate_name"):
        autoupdate.run(dt.date(2027, 11, 30), offline=True, directory=curated_copy)
    assert _unchanged(curated_copy)


@pytest.mark.parametrize(
    ("bad", "message"),
    [
        (fact("afbf_dinner", "classic_dinner_usd", "99.00", "afbf"), "changed"),
        (fact("turkeys", "pardoned_weight_lb", "4", "ntf"), "outside"),
        (fact("ceremonies", "date", "2027-10-01", "govinfo"), "not within"),
    ],
)
def test_validation_gates_reject_implausible_values(
    curated_copy: Path, monkeypatch: pytest.MonkeyPatch, bad: Fact, message: str
) -> None:
    facts = [f for f in NEW_SEASON if (f.table, f.field) != (bad.table, bad.field)]
    serve(monkeypatch, [*facts, bad])
    with pytest.raises(autoupdate.UpdateRejected, match=message):
        autoupdate.run(dt.date(2027, 11, 30), offline=True, directory=curated_copy)
    assert _unchanged(curated_copy)
