"""Descriptive outputs: per-year rows, per-term comparison, records, and the latest reading."""

from __future__ import annotations

import statistics
from collections.abc import Callable, Sequence
from typing import Any

from pardonomics.config import ASSETS, FACTOR_HORIZONS, HORIZONS, MACRO, PRIMARY_ASSET
from pardonomics.features import YearRecord
from pardonomics.indicators import Result, T, price_to_dinner

Json = dict[str, Any]

RECORD_COUNT = 3
"""How many entries each leaderboard keeps."""


def year_row(r: YearRecord) -> Json:
    t, c, s = r.turkey, r.ceremony, r.transcript
    return {
        "year": r.year,
        "thanksgiving": r.thanksgiving.isoformat(),
        "president": t.president,
        "president_qid": r.president_qid,
        "term": r.term_label,
        "party": r.party,
        "term_year": r.term_year,
        "lame_duck": r.lame_duck,
        "election_year": r.election_year,
        "late_thanksgiving": r.late_thanksgiving,
        "official_pardon": t.official_pardon,
        "pardoned_name": t.pardoned_name,
        "alternate_name": t.alternate_name,
        "pardoned_weight_lb": t.pardoned_weight_lb,
        "alternate_weight_lb": t.alternate_weight_lb,
        "origin": t.origin,
        "state": t.state,
        "producer": t.producer,
        "destination": t.destination,
        "name_theme": t.name_theme,
        "pair_style": t.pair_style,
        "verified_by": t.verified_by,
        "notes": t.notes,
        "field_sources": t.field_sources,
        "ceremony_date": c.date.isoformat() if c else None,
        "ceremony_type": c.event_type if c else None,
        "transcript_url": c.transcript_url if c and c.transcript_url else None,
        "days_before_thanksgiving": r.days_before_thanksgiving,
        "speech_words": s.words if s else None,
        "speech_laughter": s.laughter if s else None,
        "speech_applause": s.applause if s else None,
        "speech_gobbles": s.gobble_annotations if s else None,
        "speech_turkey_mentions": s.turkey_mentions if s else None,
        "laughs_per_100_words": r.laughs_per_100_words,
        "dinner_usd": r.dinner.classic_dinner_usd if r.dinner else None,
        "dinner_yoy": r.dinner_yoy,
        "turkey_16lb_usd": r.dinner.turkey_16lb_usd if r.dinner else None,
        "price_to_dinner": price_to_dinner(r),
        "macro": {m.key: r.macro.get(m.key) for m in MACRO},
        "levels": {a.key: r.levels.get(a.key) for a in ASSETS},
        "returns": {a.key: {h.key: r.returns[a.key][h.key] for h in HORIZONS} for a in ASSETS},
    }


def real_dinner(records: Sequence[YearRecord]) -> dict[int, float]:
    """Dinner cost in the latest year's dollars using October CPI."""
    cpi = {r.year: r.macro.get("cpi") for r in records}
    latest_cpi = next((v for y, v in sorted(cpi.items(), reverse=True) if v), None)
    out: dict[int, float] = {}
    for r in records:
        c = cpi.get(r.year)
        if r.dinner and c and latest_cpi:
            out[r.year] = r.dinner.classic_dinner_usd * latest_cpi / c
    return out


def _mean(xs: Sequence[float]) -> float | None:
    return statistics.fmean(xs) if xs else None


def _hit(xs: Sequence[float]) -> float | None:
    return sum(x > 0 for x in xs) / len(xs) if xs else None


def terms(records: Sequence[YearRecord]) -> list[Json]:
    """Per-presidential-term comparison of turkeys, speeches and markets."""
    groups: dict[str, list[YearRecord]] = {}
    for r in records:
        groups.setdefault(r.term_label, []).append(r)
    out = []
    for label, rs in groups.items():
        weights = [w for r in rs if (w := r.turkey.pardoned_weight_lb) is not None]
        laughs = [float(r.transcript.laughter) for r in rs if r.transcript]
        words = [float(r.transcript.words) for r in rs if r.transcript]
        row: Json = {
            "term": label,
            "president": rs[0].turkey.president,
            "president_qid": rs[0].president_qid,
            "party": rs[0].party,
            "years": [r.year for r in rs],
            "turkeys": [r.turkey.pardoned_name for r in rs],
            "mean_weight_lb": _mean(weights),
            "mean_laughter": _mean(laughs),
            "mean_words": _mean(words),
            "returns": {},
        }
        for h in FACTOR_HORIZONS:
            vals = [v for r in rs if (v := r.returns[PRIMARY_ASSET][h]) is not None]
            row["returns"][h] = {"n": len(vals), "mean": _mean(vals), "hit": _hit(vals)}
        out.append(row)
    return out


def _board(
    records: Sequence[YearRecord], key: Callable[[YearRecord], float | None], *, reverse: bool
) -> list[Json]:
    scored = [(r, v) for r in records if (v := key(r)) is not None]
    scored.sort(key=lambda rv: rv[1], reverse=reverse)
    return [
        {
            "year": r.year,
            "label": r.turkey.pardoned_name,
            "president": r.turkey.president,
            "value": v,
        }
        for r, v in scored[:RECORD_COUNT]
    ]


def _spx6(r: YearRecord) -> float | None:
    return r.returns[PRIMARY_ASSET]["6m"]


def _weight(r: YearRecord) -> float | None:
    return r.turkey.pardoned_weight_lb


def _laughs(r: YearRecord) -> float | None:
    return r.transcript.laughter if r.transcript else None


def _words(r: YearRecord) -> float | None:
    return r.transcript.words if r.transcript else None


def _gobbles(r: YearRecord) -> float | None:
    return r.transcript.gobble_annotations if r.transcript else None


def _lead_days(r: YearRecord) -> float | None:
    return r.days_before_thanksgiving


def records_board(records: Sequence[YearRecord]) -> list[Json]:
    real = real_dinner(records)
    dinner = real.get
    lb, pct, usd = T("lb", "lb"), T("%", "%"), T("USD", "USD")
    boards: list[tuple[str, T, Callable[[YearRecord], float | None], bool, T]] = [
        ("heaviest", T("最重的火雞", "Heaviest turkey"), _weight, True, lb),
        ("lightest", T("最輕的火雞", "Lightest turkey"), _weight, False, lb),
        ("most_laughs", T("最多笑聲的演講", "Most laughs"), _laughs, True, T("次", "laughs")),
        ("longest_speech", T("最長的演講", "Longest speech"), _words, True, T("字", "words")),
        ("shortest_speech", T("最短的演講", "Shortest speech"), _words, False, T("字", "words")),
        ("most_gobbles", T("火雞最吵", "Loudest turkey"), _gobbles, True, T("次", "gobbles")),
        (
            "earliest_pardon",
            T("最早赦免", "Earliest pardon"),
            _lead_days,
            True,
            T("天前", "days early"),
        ),
        ("best_6m", T("赦免後 6 個月最賺", "Best 6 months after"), _spx6, True, pct),
        ("worst_6m", T("赦免後 6 個月最慘", "Worst 6 months after"), _spx6, False, pct),
        (
            "priciest_dinner",
            T("最貴的晚餐 (實質)", "Priciest dinner (real)"),
            lambda r: dinner(r.year),
            True,
            usd,
        ),
        (
            "cheapest_dinner",
            T("最便宜的晚餐 (實質)", "Cheapest dinner (real)"),
            lambda r: dinner(r.year),
            False,
            usd,
        ),
    ]
    return [
        {
            "id": i,
            "title_zh": title.zh,
            "title_en": title.en,
            "unit": unit.zh,
            "unit_en": unit.en,
            "entries": _board(records, key, reverse=rev),
        }
        for i, title, key, rev, unit in boards
    ]


def reading(records: Sequence[YearRecord], results: Sequence[Result]) -> Json:
    """Where the latest turkey sits on every group factor at the longest factor horizon.

    For entertainment: each signal is the historical mean of the group the latest year falls in,
    minus the all-years mean.
    """
    latest = records[-1]
    horizon = FACTOR_HORIZONS[-1]
    signals = []
    for res in results:
        if res.method != "group" or res.target != f"{PRIMARY_ASSET}:{horizon}" or not res.latest:
            continue
        tilt = res.latest["group_mean"] - res.latest["overall_mean"]
        signals.append(
            {
                "id": res.id,
                "name_zh": res.name_zh,
                "name_en": res.name_en,
                "group": res.latest["group"],
                "group_en": res.latest["group_en"],
                "group_mean": res.latest["group_mean"],
                "tilt": tilt,
                "grade": res.grade,
            }
        )
    signals.sort(key=lambda s: s["tilt"], reverse=True)
    overall = signals[0]["group_mean"] - signals[0]["tilt"] if signals else None
    return {
        "year": latest.year,
        "turkey": latest.turkey.pardoned_name,
        "alternate": latest.turkey.alternate_name,
        "president": latest.turkey.president,
        "horizon": horizon,
        "asset": PRIMARY_ASSET,
        "overall_mean": overall,
        "bullish": sum(s["tilt"] > 0 for s in signals),
        "bearish": sum(s["tilt"] < 0 for s in signals),
        "mean_tilt": statistics.fmean(s["tilt"] for s in signals) if signals else None,
        "signals": signals,
    }
