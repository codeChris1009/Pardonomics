from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends

from pardonomics_api.features.dinner import service
from pardonomics_api.features.dinner.schemas import DinnerPoint
from pardonomics_api.kernel.store import DataStore, get_store

router = APIRouter(prefix="/dinner", tags=["dinner"])


@router.get("", summary="AFBF Thanksgiving dinner cost, nominal and real")
async def series(store: Annotated[DataStore, Depends(get_store)]) -> list[DinnerPoint]:
    return await service.series(store)
