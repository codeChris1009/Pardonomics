"""Static configuration: paths, data series registry, horizons and test settings.

Values that operators may need to change per run are read from environment
variables; everything else is declared here so pipeline logic stays free of
hard-coded identifiers.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from typing import Literal

ROOT = Path(os.environ.get("PARDONOMICS_ROOT", Path(__file__).resolve().parents[2]))
"""Repository root."""
CURATED_DIR = ROOT / "data" / "curated"
"""Hand-verified source-of-truth CSVs, edited by humans or reviewed PRs."""
RAW_DIR = Path(os.environ.get("PARDONOMICS_CACHE_DIR", ROOT / "data" / "raw"))
"""Download cache; safe to delete, never committed."""
DERIVED_DIR = ROOT / "data" / "derived"
"""Pipeline outputs committed for diffing and auditing."""
SITE_DATA_DIR = ROOT / "web" / "public" / "data"
"""JSON consumed by the static website."""

START_YEAR = 1986
"""First year of market history to fetch (one year before the first turkey row)."""
N_RESAMPLES = int(os.environ.get("PARDONOMICS_RESAMPLES", "10000"))
"""Bootstrap and permutation iterations per test."""
SEED = 20261126
"""Fixed RNG seed so every build is reproducible."""
FDR_LEVEL = 0.05
"""Benjamini-Hochberg false discovery rate used to grade evidence."""

HTTP_TIMEOUT_S = 30
"""Per-request timeout."""
MAX_RETRY_AFTER_S = 120
"""Upper bound on honoring a server's Retry-After header."""
REFUSED_CACHE_MAX_AGE_S = 7 * 24 * 3600
"""Oldest download that may stand in when a server answers 403; past it the build fails."""
DEFAULT_USER_AGENT = "Mozilla/5.0 (Pardonomics data build)"
"""User agent for market data endpoints."""
WIKIMEDIA_USER_AGENT = "PardonomicsDataBuild/0.1 (open-data research pipeline)"
"""Wikimedia requires a descriptive user agent and rejects browser-like ones."""

SourceKind = Literal["yahoo", "fred"]


@dataclass(frozen=True, slots=True)
class SeriesRef:
    source: SourceKind
    symbol: str
    field: Literal["close", "adjclose"] = "close"


@dataclass(frozen=True, slots=True)
class AssetSpec:
    key: str
    label: str
    label_zh: str
    ref: SeriesRef
    xval: SeriesRef | None = None
    xval_tolerance: float = 0.005


ASSETS: tuple[AssetSpec, ...] = (
    AssetSpec(
        "spx",
        "S&P 500",
        "標普 500",
        SeriesRef("yahoo", "^GSPC"),
        xval=SeriesRef("fred", "SP500"),
    ),
    AssetSpec("nasdaq", "Nasdaq Composite", "那斯達克綜合", SeriesRef("fred", "NASDAQCOM")),
    AssetSpec(
        "dji",
        "Dow Jones Industrial",
        "道瓊工業",
        SeriesRef("yahoo", "^DJI"),
        xval=SeriesRef("fred", "DJIA"),
    ),
    AssetSpec("rut", "Russell 2000", "羅素 2000", SeriesRef("yahoo", "^RUT")),
    AssetSpec(
        "hrl",
        "Hormel Foods (Jennie-O)",
        "荷美爾 (Jennie-O 火雞)",
        SeriesRef("yahoo", "HRL", "adjclose"),
    ),
    AssetSpec("tsn", "Tyson Foods", "泰森食品", SeriesRef("yahoo", "TSN", "adjclose")),
    AssetSpec("gold", "Gold futures", "黃金期貨", SeriesRef("yahoo", "GC=F")),
    AssetSpec("oil", "WTI crude", "WTI 原油", SeriesRef("fred", "DCOILWTICO")),
    AssetSpec("btc", "Bitcoin", "比特幣", SeriesRef("yahoo", "BTC-USD")),
)
"""Markets measured after each Thanksgiving. Yahoo is unofficial; FRED is used where it has
full history, and Yahoo series are cross-checked against FRED where FRED has an overlap."""

PRIMARY_ASSET = "spx"
"""Asset used as the target for factor tests."""


@dataclass(frozen=True, slots=True)
class Horizon:
    key: str
    label_zh: str
    label_en: str
    start_offset_days: int
    """Window starts at the last observation on or before Thanksgiving + this offset."""
    length_days: int
    """Window ends at the last observation on or before start + this many calendar days."""


HORIZONS: tuple[Horizon, ...] = (
    Horizon("tw", "感恩節週 (週二到黑色星期五)", "Thanksgiving week (Tue to Black Friday)", -2, 3),
    Horizon("1m", "1 個月", "1 month", -1, 30),
    Horizon("3m", "3 個月", "3 months", -1, 91),
    Horizon("6m", "6 個月", "6 months", -1, 182),
    Horizon("12m", "12 個月", "12 months", -1, 365),
)
"""Forward windows. Calendar-day lengths keep 24/7 markets (Bitcoin) comparable."""

FACTOR_HORIZONS: tuple[str, ...] = ("3m", "6m")
"""Horizons used as targets for factor tests (the product's 3-to-6-month thesis)."""


@dataclass(frozen=True, slots=True)
class MacroSpec:
    key: str
    label_zh: str
    fred_id: str
    frequency: Literal["daily", "monthly"]


MACRO: tuple[MacroSpec, ...] = (
    MacroSpec("vix", "VIX 恐慌指數", "VIXCLS", "daily"),
    MacroSpec("t10y2y", "10 年減 2 年殖利率差", "T10Y2Y", "daily"),
    MacroSpec("dgs10", "10 年期公債殖利率", "DGS10", "daily"),
    MacroSpec("cpi", "CPI 消費者物價", "CPIAUCSL", "monthly"),
    MacroSpec("unrate", "失業率", "UNRATE", "monthly"),
    MacroSpec("turkey_ppi", "活火雞生產者物價 (屠宰用火雞 PPI)", "WPU0142", "monthly"),
    MacroSpec("feed_ppi", "雞與火雞飼料 PPI", "WPU02930102", "monthly"),
)
"""FRED macro and turkey-economy series sampled at each Thanksgiving."""

MACRO_MONTH = 10
"""Monthly series use the October reading, already published by Thanksgiving."""

APP_DOC_BASE = "https://www.presidency.ucsb.edu/documents/"
"""American Presidency Project document URL prefix."""
APP_SLUG_PREFIXES: tuple[str, ...] = (
    "remarks-the-thanksgiving-turkey-presentation-ceremony",
    "remarks-the-thanksgiving-turkey-presentation-ceremony-and-exchange-with-reporters",
    "remarks-and-exchange-with-reporters-the-thanksgiving-turkey-presentation-ceremony",
)
"""Slug families APP uses for pardon ceremony transcripts; new ones get numeric suffixes."""
