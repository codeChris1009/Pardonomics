"""Indicators slice queries over indicators.json."""

from __future__ import annotations

from typing import Any

from pardonomics_api.features.indicators.schemas import (
    Family,
    Grade,
    IndicatorDetail,
    IndicatorSummary,
    Method,
)
from pardonomics_api.kernel.errors import NotFound
from pardonomics_api.kernel.store import DataStore


async def list_indicators(
    store: DataStore,
    *,
    family: Family | None = None,
    grade: Grade | None = None,
    method: Method | None = None,
    target: str | None = None,
) -> list[IndicatorSummary]:
    rows: list[dict[str, Any]] = await store.get("indicators")
    return [
        IndicatorSummary.model_validate(r)
        for r in rows
        if (family is None or r["family"] == family)
        and (grade is None or r["grade"] == grade)
        and (method is None or r["method"] == method)
        and (target is None or r["target"] == target)
    ]


async def get_indicator(store: DataStore, indicator_id: str) -> IndicatorDetail:
    rows: list[dict[str, Any]] = await store.get("indicators")
    for r in rows:
        if r["id"] == indicator_id:
            return IndicatorDetail.model_validate(r)
    raise NotFound(f"no indicator {indicator_id!r}")
