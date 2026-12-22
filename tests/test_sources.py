from __future__ import annotations

import datetime as dt
import json
import os
import time
import urllib.error
from email.message import Message
from pathlib import Path

import pytest

from pardonomics import http
from pardonomics.config import REFUSED_CACHE_MAX_AGE_S
from pardonomics.http import FetchError
from pardonomics.sources import transcripts, wikidata
from pardonomics.sources.markets import CrossValidationError, parse_fred, parse_yahoo

TRANSCRIPT_HTML = """<html><head><title>Remarks at the Thanksgiving Turkey Presentation Ceremony |
The American Presidency Project</title></head><body>
<span property="dc:date" content="2025-11-25T00:00:00+00:00">November 25, 2025</span>
<div class="field-docs-content"><p>The President. Thank you, turkey lovers. [<i>Laughter</i>]
This turkey is great. [<i>At this point, a turkey gobbled.</i>]
[<i>Laughter</i>] [<i>Applause</i>]</p>
</div><div class="field-docs-location">Washington</div></body></html>"""


def test_transcript_counts_annotations_and_words() -> None:
    t = transcripts.parse(TRANSCRIPT_HTML)
    assert t.date == dt.date(2025, 11, 25)
    assert (t.laughter, t.applause, t.gobble_annotations) == (2, 1, 1)
    assert t.turkey_mentions == 2  # annotations are excluded from spoken text
    assert t.words == 10


def _terms_json(rows: list[tuple[str, str, str, str | None]]) -> bytes:
    bindings = []
    for qid, name, start, end in rows:
        b = {
            "p": {"value": f"http://www.wikidata.org/entity/{qid}"},
            "pLabel": {"value": name},
            "start": {"value": f"{start}T00:00:00Z"},
        }
        if end:
            b["end"] = {"value": f"{end}T00:00:00Z"}
        bindings.append(b)
    return json.dumps({"results": {"bindings": bindings}}).encode()


def test_term_on_requires_exactly_one_president() -> None:
    terms = wikidata.parse_terms(
        _terms_json(
            [
                ("Q1", "A", "2017-01-20", "2021-01-20"),
                ("Q2", "B", "2021-01-20", None),
                ("Q3", "Fictional", "2018-10-01", None),
            ]
        )
    )
    assert wikidata.term_on(terms, dt.date(2017, 11, 23)).qid == "Q1"
    with pytest.raises(ValueError, match="exactly one"):
        wikidata.term_on(terms, dt.date(2019, 11, 28))


def test_parse_fred_skips_missing_values() -> None:
    s = parse_fred(b"observation_date,SP500\n2024-11-27,6000.5\n2024-11-28,\n2024-11-29,6032.4\n")
    assert len(s) == 2


def _yahoo_chart(
    closes: list[float], adjclose: list[float], dividends: dict[int, float] | None = None
) -> bytes:
    """Yahoo chart JSON for trading days from Monday 2024-12-02; `dividends` maps the index of
    the ex-dividend day to the amount."""
    opens = [
        int(dt.datetime(2024, 12, 2 + i, 14, 30, tzinfo=dt.UTC).timestamp())
        for i in range(len(closes))
    ]
    paid = {str(opens[i]): {"amount": a, "date": opens[i]} for i, a in (dividends or {}).items()}
    result = {
        "meta": {"symbol": "HRL", "gmtoffset": -18000},
        "timestamp": opens,
        "events": {"dividends": paid},
        "indicators": {"quote": [{"close": closes}], "adjclose": [{"adjclose": adjclose}]},
    }
    return json.dumps({"chart": {"result": [result]}}).encode()


def test_adjclose_scales_closes_before_each_ex_dividend_day() -> None:
    # The 1.1 dividend goes ex on day 2, so earlier closes scale by 1 - 1.1 / 11 = 0.9.
    s = parse_yahoo(_yahoo_chart([10, 11, 12, 10.5], [9, 9.9, 12, 10.5], {2: 1.1}), "adjclose")
    assert s.values == pytest.approx((9, 9.9, 12, 10.5))


def test_adjclose_history_ignores_yahoos_float32_noise() -> None:
    # Yahoo recomputes its adjclose on every request and the same days come back ~1e-6 apart.
    today = _yahoo_chart([10, 11, 12], [9.0000012, 9.8999991, 12], {2: 1.1})
    tomorrow = _yahoo_chart([10, 11, 12, 10.5], [8.9999989, 9.9000013, 12.0000008, 10.5], {2: 1.1})
    assert parse_yahoo(tomorrow, "adjclose").values[:3] == parse_yahoo(today, "adjclose").values


def test_adjclose_must_agree_with_yahoos_own() -> None:
    # Yahoo's adjclose reflects a dividend that is missing from the events.
    with pytest.raises(CrossValidationError):
        parse_yahoo(_yahoo_chart([10, 11, 12, 10.5], [9, 9.9, 12, 10.5]), "adjclose")


def test_fetch_falls_back_to_cache(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    (tmp_path / "x.csv").write_bytes(b"cached")

    def boom(url: str, accept: str, user_agent: str) -> bytes:
        raise TimeoutError("down")

    monkeypatch.setattr(http, "_get", boom)
    monkeypatch.setattr(http, "BACKOFF_S", 0)
    assert http.fetch("https://example.invalid", "x.csv", cache_dir=tmp_path) == b"cached"


def test_fetch_raises_on_client_error(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    (tmp_path / "x.csv").write_bytes(b"cached")

    def not_found(url: str, accept: str, user_agent: str) -> bytes:
        raise urllib.error.HTTPError(url, 404, "nf", Message(), None)

    monkeypatch.setattr(http, "_get", not_found)
    with pytest.raises(urllib.error.HTTPError):
        http.fetch("https://example.invalid", "x.csv", cache_dir=tmp_path)


def _refuse(url: str, accept: str, user_agent: str) -> bytes:
    raise urllib.error.HTTPError(url, 403, "Forbidden", Message(), None)


def test_fetch_uses_a_recent_cache_when_refused(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # FRED answered 403 to GitHub runners on 2026-12-19 and 12-20 for a URL that was correct.
    (tmp_path / "x.csv").write_bytes(b"cached")
    monkeypatch.setattr(http, "_get", _refuse)
    assert http.fetch("https://example.invalid", "x.csv", cache_dir=tmp_path) == b"cached"


def test_fetch_raises_when_refused_without_a_recent_cache(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(http, "_get", _refuse)
    with pytest.raises(urllib.error.HTTPError):
        http.fetch("https://example.invalid", "x.csv", cache_dir=tmp_path)
    old = tmp_path / "x.csv"
    old.write_bytes(b"stale")
    downloaded = time.time() - (REFUSED_CACHE_MAX_AGE_S + 60)
    os.utime(old, (downloaded, downloaded))
    with pytest.raises(urllib.error.HTTPError):
        http.fetch("https://example.invalid", "x.csv", cache_dir=tmp_path)


def test_president_terms_fall_back_to_the_committed_snapshot(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    terms = [
        wikidata.Term("Q1", "Ann Example", dt.date(2001, 1, 20), dt.date(2009, 1, 20)),
        wikidata.Term("Q2", "Bo Example", dt.date(2009, 1, 20), None),
    ]
    snapshot = tmp_path / "president_terms.csv"

    def answer(url: str, cache_name: str, **kwargs: object) -> bytes:
        rows = [
            {
                "p": {"value": f"http://www.wikidata.org/entity/{t.qid}"},
                "pLabel": {"value": t.name},
                "start": {"value": f"{t.start}T00:00:00Z"},
                **({"end": {"value": f"{t.end}T00:00:00Z"}} if t.end else {}),
            }
            for t in terms
        ]
        return json.dumps({"results": {"bindings": rows}}).encode()

    def outage(url: str, cache_name: str, **kwargs: object) -> bytes:
        raise FetchError("HTTP Error 429")

    monkeypatch.setattr(wikidata, "fetch", answer)
    assert wikidata.load_terms(snapshot=snapshot) == terms
    written = snapshot.read_text(encoding="utf-8")
    assert written.splitlines()[-1] == "Q2,Bo Example,2009-01-20,"

    monkeypatch.setattr(wikidata, "fetch", outage)
    assert wikidata.load_terms(snapshot=snapshot) == terms
    assert snapshot.read_text(encoding="utf-8") == written
