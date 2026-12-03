from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends

from pardonomics_api.features.reading import service
from pardonomics_api.features.reading.schemas import Reading
from pardonomics_api.kernel.store import DataStore, get_store

router = APIRouter(prefix="/reading", tags=["reading"])


@router.get("/latest", summary="This year's turkey read through every group factor")
async def latest(store: Annotated[DataStore, Depends(get_store)]) -> Reading:
    return await service.latest(store)
