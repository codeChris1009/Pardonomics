from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from pardonomics_api.features.indicators import service
from pardonomics_api.features.indicators.schemas import (
    Family,
    Grade,
    IndicatorDetail,
    IndicatorSummary,
    Method,
)
from pardonomics_api.kernel.store import DataStore, get_store

router = APIRouter(prefix="/indicators", tags=["indicators"])

Store = Annotated[DataStore, Depends(get_store)]


@router.get("", summary="List indicators with their evidence grade")
async def list_indicators(
    store: Store,
    family: Family | None = None,
    grade: Grade | None = None,
    method: Method | None = None,
    target: Annotated[str | None, Query(examples=["spx:6m"])] = None,
) -> list[IndicatorSummary]:
    return await service.list_indicators(
        store, family=family, grade=grade, method=method, target=target
    )


@router.get("/{indicator_id}", summary="One indicator with chart data")
async def get_indicator(store: Store, indicator_id: str) -> IndicatorDetail:
    return await service.get_indicator(store, indicator_id)
