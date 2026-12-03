"""Daily and monthly series from Yahoo Finance (unofficial) and FRED."""

from __future__ import annotations

import csv
import datetime as dt
import json
import logging
import urllib.parse

from pardonomics.config import START_YEAR, SeriesRef
from pardonomics.http import fetch
from pardonomics.series import Series

log = logging.getLogger(__name__)

FRED_CSV = "https://fred.stlouisfed.org/graph/fredgraph.csv?id={}"
"""FRED's public CSV endpoint; needs no API key."""
YAHOO_CHART = "https://query1.finance.yahoo.com/v8/finance/chart/{}?period1={}&period2={}&interval=1d&events=div,split"
"""Yahoo chart endpoint; returns split/dividend-adjusted closes under `adjclose`."""


class CrossValidationError(RuntimeError):
    pass


def parse_fred(raw: bytes) -> Series:
    rows = csv.reader(raw.decode().splitlines())
    header = next(rows)
    if len(header) != 2 or header[0] != "observation_date":
        raise ValueError(f"unexpected FRED header: {header}")
    return Series.from_mapping(
        {dt.date.fromisoformat(d): float(v) for d, v in rows if v not in ("", ".")}
    )


def parse_yahoo(raw: bytes, field: str) -> Series:
    result = json.loads(raw)["chart"]["result"][0]
    offset = result["meta"]["gmtoffset"]
    ind = result["indicators"]
    closes = ind["adjclose"][0]["adjclose"] if field == "adjclose" else ind["quote"][0]["close"]
    return Series.from_mapping(
        {
            dt.datetime.fromtimestamp(ts + offset, dt.UTC).date(): float(c)
            for ts, c in zip(result["timestamp"], closes, strict=True)
            if c is not None
        }
    )


def load(ref: SeriesRef, *, offline: bool = False) -> Series:
    safe = ref.symbol.replace("^", "").replace("=", "_").replace("/", "_")
    if ref.source == "fred":
        raw = fetch(FRED_CSV.format(ref.symbol), f"fred/{safe}.csv", offline=offline)
        series = parse_fred(raw)
    else:
        start = int(dt.datetime(START_YEAR, 1, 1, tzinfo=dt.UTC).timestamp())
        end = int(dt.datetime.now(dt.UTC).timestamp())
        url = YAHOO_CHART.format(urllib.parse.quote(ref.symbol), start, end)
        raw = fetch(url, f"yahoo/{safe}.json", offline=offline)
        series = parse_yahoo(raw, ref.field)
    if len(series) == 0:
        raise ValueError(f"empty series {ref}")
    return series


def cross_validate(primary: Series, reference: Series, tolerance: float, label: str) -> float:
    """Return the max relative difference on overlapping dates; raise above `tolerance`."""
    a, b = primary.as_dict(), reference.as_dict()
    common = sorted(a.keys() & b.keys())
    if not common:
        raise CrossValidationError(f"{label}: no overlapping dates")
    worst = max(common, key=lambda d: abs(a[d] - b[d]) / abs(b[d]))
    diff = abs(a[worst] - b[worst]) / abs(b[worst])
    log.info("xval %s: %d days, max diff %.4f%% on %s", label, len(common), diff * 100, worst)
    if diff > tolerance:
        raise CrossValidationError(f"{label}: diff {diff:.4%} on {worst} exceeds {tolerance:.2%}")
    return diff
