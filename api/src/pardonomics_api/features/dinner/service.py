"""Dinner slice."""

from __future__ import annotations

from typing import Any

from pardonomics_api.features.dinner.schemas import DinnerPoint
from pardonomics_api.kernel.store import DataStore


async def series(store: DataStore) -> list[DinnerPoint]:
    rows: list[dict[str, Any]] = await store.get("dinner")
    return [DinnerPoint.model_validate(r) for r in rows]
