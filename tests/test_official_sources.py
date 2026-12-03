"""Parsers for official sources, on small synthetic pages shaped like the real ones."""

from __future__ import annotations

import datetime as dt
import json

import pytest

from pardonomics.facts import Fact
from pardonomics.sources import afbf, govinfo, ntf, transcripts, webpage, whitehouse, wikidata


def _values(facts: list[Fact]) -> dict[str, str]:
    return {f.field: f.value for f in facts}


def test_text_starts_at_marker_and_drops_scripts() -> None:
    page = '<nav>Menu Freedom</nav><div class="post-content"><script>x=1</script><p>A&nbsp;b</p>'
    assert webpage.text(page, start_marker='class="post-content') == 'class="post-content"> A b'
    assert webpage.locs("<urlset><loc> https://a.test/x </loc><loc>https://a.test/y</loc>") == [
        "https://a.test/x",
        "https://a.test/y",
    ]


def test_whitehouse_release() -> None:
    text = (
        "The ceremony on Tuesday, November 24, 2026 follows a poll. This year's turkeys, named "
        "Freedom and Feathers by the public, were raised in West Virginia, under the direction "
        "of the NTF chair, by owners of Deans Gap Farm Scott and Becky Rightsell."
    )
    got = _values(whitehouse.parse(text, 2026, "https://wh.test/r"))
    assert got == {
        "pardoned_name": "Freedom",
        "alternate_name": "Feathers",
        "state": "WV",
        "producer": "Deans Gap Farm",
        "date": "2026-11-24",
    }


def test_ntf_release_with_named_pair_and_weights() -> None:
    text = (
        "NTF Chairman presented the National Thanksgiving Turkeys named Gobble and Waddle to the "
        "President. The 2025 National Thanksgiving Turkeys were raised in Kenly, North Carolina, "
        "by contract grower Travis Pittman in coordination with the team. Gobble and Waddle weigh "
        "52 and 50lbs. respectively. The birds will live at North Carolina State University in "
        "Raleigh. Related: National Thanksgiving Turkey named Corn in 2020."
    )
    got = _values(ntf.parse(text, "https://ntf.test/2025"))
    assert got == {
        "pardoned_name": "Gobble",
        "alternate_name": "Waddle",
        "origin": "Kenly, NC",
        "state": "NC",
        "producer": "contract grower Travis Pittman",
        "pardoned_weight_lb": "52",
        "alternate_weight_lb": "50",
        "destination": "North Carolina State University",
    }


def test_ntf_release_finds_alternate_later_in_text() -> None:
    text = (
        "presented the National Thanksgiving Turkey named “Chocolate” to the President. "
        "“Chocolate” and his alternate, “Chip,” received a formal pardon and will now reside at "
        "the Talley Unit at NC State in Raleigh."
    )
    got = _values(ntf.parse(text, "https://ntf.test/2022"))
    assert (got["pardoned_name"], got["alternate_name"]) == ("Chocolate", "Chip")
    assert got["destination"] == "Talley Unit at NC State"


def test_ntf_destination_stops_before_trailing_clause() -> None:
    text = "The turkeys will retire to Texas A&M University under the care of the poultry team."
    assert _values(ntf.parse(text, "https://ntf.test/2026"))["destination"] == (
        "Texas A&M University"
    )


def test_afbf_reads_year_from_survey_ordinal() -> None:
    text = (
        "Overall $5.86 per person. Results from AFBF's 41st annual Thanksgiving dinner cost survey "
        "indicate a dinner for 10 people averages $58.63, up 6%. A 16 pound frozen bird is $23.68."
    )
    parsed = afbf.parse(text, "https://fb.test/2026")
    assert parsed is not None
    year, facts = parsed
    assert year == 2026
    assert _values(facts) == {"classic_dinner_usd": "58.63", "turkey_16lb_usd": "23.68"}
    assert afbf.parse("Turkey prices fell this fall.", "https://fb.test/x") is None


GOVINFO_HTML = """<html><body><p>Administration of Joseph R. Biden, Jr., 2024</p>
<h1>Remarks at the Thanksgiving Turkey Presentation Ceremony</h1><p>November 25, 2024</p>
<p>The President. Good morning, turkey fans. [<i>Laughter</i>] [<i>A turkey gobbled.</i>]</p>
<p>N</span>OTE<span>: The President spoke on the South Lawn. Categories: turkey turkey.</p>
</body></html>"""


def test_govinfo_transcript_trims_header_and_note() -> None:
    t = transcripts.parse_govinfo(GOVINFO_HTML)
    assert t.date == dt.date(2024, 11, 25)
    assert t.title == "Remarks at the Thanksgiving Turkey Presentation Ceremony"
    assert (t.words, t.laughter, t.gobble_annotations, t.turkey_mentions) == (6, 1, 1, 1)


def test_govinfo_feed_filters_year_and_title(monkeypatch: pytest.MonkeyPatch) -> None:
    feed = (
        "<item><title>DCPD-202601001 - Remarks at the Thanksgiving Turkey Presentation"
        " Ceremony</title></item><item><title>DCPD-202601002 - Proclamation 1 - Thanksgiving"
        " Day</title></item><item><title>DCPD-202501003 - Remarks at the Thanksgiving Turkey"
        " Presentation Ceremony</title></item>"
    )

    def fake_get(url: str, *, offline: bool) -> str:
        return feed

    monkeypatch.setattr(webpage, "get", fake_get)
    assert govinfo.packages(2026, offline=True) == ["DCPD-202601001"]


def _entity(qid: str, claims: list[tuple[str, str, bool]]) -> bytes:
    """Entity JSON with P102 claims given as (party QID, rank, ended)."""
    p102 = [
        {
            "rank": rank,
            "mainsnak": {"datavalue": {"value": {"id": party}}},
            "qualifiers": {"P580": [], **({"P582": []} if ended else {})},
        }
        for party, rank, ended in claims
    ]
    return json.dumps({"entities": {qid: {"claims": {"P102": p102}}}}).encode()


def test_wikidata_party_uses_the_current_claim() -> None:
    history = [("Q29552", "normal", True), ("Q29468", "preferred", False)]
    assert wikidata.parse_party(_entity("Q1", history), "Q1") == "R"
    assert wikidata.parse_party(_entity("Q2", [("Q29552", "normal", False)]), "Q2") == "D"
    for claims in ([], [("Q123", "normal", False)], [("Q29468", "deprecated", False)]):
        with pytest.raises(ValueError):
            wikidata.parse_party(_entity("Q3", claims), "Q3")
