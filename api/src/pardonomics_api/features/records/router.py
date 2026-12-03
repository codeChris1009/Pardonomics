from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends

from pardonomics_api.features.records import service
from pardonomics_api.features.records.schemas import Board
from pardonomics_api.kernel.store import DataStore, get_store

router = APIRouter(prefix="/records", tags=["records"])


@router.get("", summary="Leaderboards: heaviest turkey, longest speech, best 6 months")
async def boards(store: Annotated[DataStore, Depends(get_store)]) -> list[Board]:
    return await service.boards(store)
