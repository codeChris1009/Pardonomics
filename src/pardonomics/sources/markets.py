"""Daily and monthly series from Yahoo Finance (unofficial) and FRED."""

from __future__ import annotations

import bisect
import csv
import datetime as dt
import json
import logging
import urllib.parse
from collections.abc import Mapping

from pardonomics.config import START_YEAR, SeriesRef
from pardonomics.http import fetch
from pardonomics.series import Series

log = logging.getLogger(__name__)

FRED_CSV = "https://fred.stlouisfed.org/graph/fredgraph.csv?id={}"
"""FRED's public CSV endpoint; needs no API key."""
YAHOO_CHART = "https://query1.finance.yahoo.com/v8/finance/chart/{}?period1={}&period2={}&interval=1d&events=div,split"
"""Yahoo chart endpoint; returns split-adjusted closes and the dividend events."""
ADJCLOSE_TOLERANCE = 1e-4
"""Largest relative gap allowed between the derived adjusted close and Yahoo's own. Yahoo's
float32 arithmetic stays within about 1.2e-6; dividend events that are missing, misdated or not
split-adjusted open gaps as large as a whole dividend, about 1% of the price for recent ones."""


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

    def day(ts: int) -> dt.date:
        return dt.datetime.fromtimestamp(ts + offset, dt.UTC).date()

    def column(values: list[float | None]) -> Series:
        return Series.from_mapping(
            {
                day(ts): float(v)
                for ts, v in zip(result["timestamp"], values, strict=True)
                if v is not None
            }
        )

    ind = result["indicators"]
    closes = column(ind["quote"][0]["close"])
    if field == "close":
        return closes
    paid = result.get("events", {}).get("dividends", {}).values()
    adjusted = adjust_for_dividends(closes, {day(d["date"]): float(d["amount"]) for d in paid})
    yahoo = column(ind["adjclose"][0]["adjclose"])
    cross_validate(adjusted, yahoo, ADJCLOSE_TOLERANCE, f"{result['meta']['symbol']} adjclose")
    return adjusted


def adjust_for_dividends(closes: Series, dividends: Mapping[dt.date, float]) -> Series:
    """Scale every close before an ex-dividend day by 1 - dividend / the previous close.

    The CRSP convention behind Yahoo's adjclose, so the latest value is the latest close. Yahoo
    computes its adjclose in float32 on every request and the same history comes back about
    1e-6 apart each day; derived here in float64 from the closes and dividend events, which do
    not change between requests, history moves only when a new dividend goes ex.
    """
    steps: dict[int, float] = {}
    for ex_day, amount in dividends.items():
        i = bisect.bisect_left(closes.dates, ex_day)
        if not 0 < i < len(closes):
            continue  # no close before it to scale, or not traded yet
        factor = 1 - amount / closes.values[i - 1]
        if not 0 < factor <= 1:
            raise ValueError(f"dividend {amount} on {ex_day} vs close {closes.values[i - 1]}")
        steps[i] = steps.get(i, 1.0) * factor
    adjusted = [0.0] * len(closes)
    scale = 1.0
    for i in range(len(closes) - 1, -1, -1):
        adjusted[i] = closes.values[i] * scale
        scale *= steps.get(i, 1.0)
    return Series(closes.dates, tuple(adjusted))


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
