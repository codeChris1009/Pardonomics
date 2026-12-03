"""End-to-end build: fetch, validate, compute indicators, write derived data and site JSON."""

from __future__ import annotations

import csv
import datetime as dt
import json
import logging
import math
from collections import Counter
from dataclasses import asdict
from pathlib import Path
from typing import Any

from pardonomics import curated
from pardonomics.config import (
    ASSETS,
    DERIVED_DIR,
    MACRO,
    N_RESAMPLES,
    SEED,
    SITE_DATA_DIR,
    SeriesRef,
)
from pardonomics.features import YearRecord, build_records
from pardonomics.indicators import Result, evaluate_all
from pardonomics.series import Series
from pardonomics.sources import markets, transcripts, wikidata
from pardonomics.summaries import reading, real_dinner, records_board, terms, year_row

log = logging.getLogger(__name__)

FLOAT_DIGITS = 6
"""Rounding for JSON floats, keeps diffs between builds readable."""


def _clean(obj: Any) -> Any:
    if isinstance(obj, float):
        return None if math.isnan(obj) or math.isinf(obj) else round(obj, FLOAT_DIGITS)
    if isinstance(obj, dict):
        return {k: _clean(v) for k, v in obj.items()}
    if isinstance(obj, list | tuple):
        return [_clean(v) for v in obj]
    return obj


def _write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(_clean(data), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    log.info("wrote %s", path)


def _write_csv(path: Path, rows: list[dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(_clean(rows))
    log.info("wrote %s", path)


def load_markets(*, offline: bool) -> tuple[dict[str, Series], dict[str, Series], dict[str, float]]:
    assets: dict[str, Series] = {}
    xval: dict[str, float] = {}
    for a in ASSETS:
        assets[a.key] = markets.load(a.ref, offline=offline)
        if a.xval is not None:
            ref = markets.load(a.xval, offline=offline)
            xval[a.key] = markets.cross_validate(assets[a.key], ref, a.xval_tolerance, a.key)
    macro = {m.key: markets.load(SeriesRef("fred", m.fred_id), offline=offline) for m in MACRO}
    return assets, macro, xval


def load_transcripts(
    ceremonies: list[curated.Ceremony], *, offline: bool
) -> dict[int, transcripts.Transcript]:
    out: dict[int, transcripts.Transcript] = {}
    for c in ceremonies:
        if not c.transcript_url:
            continue
        t = transcripts.load(c.transcript_url, offline=offline)
        if t.date != c.date:
            raise ValueError(f"ceremony {c.year}: transcript date {t.date} != curated {c.date}")
        out[c.year] = t
    return out


def _indicator_row(r: Result) -> dict[str, Any]:
    return {
        "id": r.id,
        "family": r.family,
        "method": r.method,
        "target": r.target or "",
        "n": r.n,
        "effect": r.effect,
        "p": r.p,
        "q": r.q,
        "grade": r.grade or "",
        "summary_zh": r.summary_zh,
    }


def write_outputs(
    records: list[YearRecord],
    results: list[Result],
    assets: dict[str, Series],
    macro: dict[str, Series],
    xval: dict[str, float],
    sources: list[curated.Source],
    resamples: int,
) -> None:
    years = [year_row(r) for r in records]
    real = real_dinner(records)
    dinner = [
        {
            "year": r.year,
            "nominal": r.dinner.classic_dinner_usd,
            "real": real.get(r.year),
            "turkey_16lb": r.dinner.turkey_16lb_usd,
        }
        for r in records
        if r.dinner
    ]
    meta = {
        "built_at": dt.datetime.now(dt.UTC).replace(microsecond=0).isoformat(),
        "latest_year": records[-1].year,
        "n_resamples": resamples,
        "seed": SEED,
        "series_through": {
            **{k: s.last_date.isoformat() for k, s in assets.items()},
            **{k: s.last_date.isoformat() for k, s in macro.items()},
        },
        "cross_validation_max_diff": xval,
        "grades": dict(Counter(r.grade or "descriptive" for r in results)),
        "assets": [{"key": a.key, "label": a.label, "label_zh": a.label_zh} for a in ASSETS],
        "sources": [asdict(s) for s in sources],
    }
    _write_json(SITE_DATA_DIR / "years.json", years)
    _write_json(SITE_DATA_DIR / "indicators.json", [asdict(r) for r in results])
    _write_json(SITE_DATA_DIR / "terms.json", terms(records))
    _write_json(SITE_DATA_DIR / "records.json", records_board(records))
    _write_json(SITE_DATA_DIR / "reading.json", reading(records, results))
    _write_json(SITE_DATA_DIR / "dinner.json", dinner)
    _write_json(SITE_DATA_DIR / "meta.json", meta)
    flat = [
        {k: v for k, v in y.items() if k not in ("macro", "levels", "returns")}
        | {f"{m}": v for m, v in y["macro"].items()}
        | {f"{a}_{h}": v for a, hs in y["returns"].items() for h, v in hs.items()}
        for y in years
    ]
    _write_csv(DERIVED_DIR / "years.csv", flat)
    _write_csv(DERIVED_DIR / "indicators.csv", [_indicator_row(r) for r in results])


def run(*, offline: bool = False, resamples: int = N_RESAMPLES) -> list[Result]:
    turkeys = curated.load_turkeys()
    ceremonies = curated.load_ceremonies()
    dinners = {d.year: d for d in curated.load_dinners()}
    presidents = curated.load_presidents()
    sources = curated.load_sources()
    terms_ = wikidata.load_terms(offline=offline)
    assets, macro, xval = load_markets(offline=offline)
    speech = load_transcripts(ceremonies, offline=offline)
    records = build_records(
        turkeys, {c.year: c for c in ceremonies}, speech, dinners, presidents, terms_, assets, macro
    )
    log.info("built %d year records; president check vs Wikidata passed", len(records))
    results = evaluate_all(records, assets, SEED, resamples)
    write_outputs(records, results, assets, macro, xval, sources, resamples)
    return results
