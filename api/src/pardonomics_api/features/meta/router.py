from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends

from pardonomics_api.features.meta import service
from pardonomics_api.features.meta.schemas import Meta
from pardonomics_api.kernel.store import DataStore, get_store

router = APIRouter(prefix="/meta", tags=["meta"])


@router.get("", summary="Build time, data freshness, sources")
async def meta(store: Annotated[DataStore, Depends(get_store)]) -> Meta:
    return await service.meta(store)
