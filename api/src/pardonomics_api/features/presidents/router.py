from __future__ import annotations

from typing import Annotated, Literal

from fastapi import APIRouter, Depends

from pardonomics_api.features.presidents import service
from pardonomics_api.features.presidents.schemas import Term
from pardonomics_api.kernel.store import DataStore, get_store

router = APIRouter(prefix="/presidents", tags=["presidents"])


@router.get("", summary="Presidential terms compared: turkeys, speeches, markets")
async def list_terms(
    store: Annotated[DataStore, Depends(get_store)], party: Literal["R", "D"] | None = None
) -> list[Term]:
    return await service.list_terms(store, party)
