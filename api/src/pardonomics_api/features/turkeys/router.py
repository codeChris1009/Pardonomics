from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query

from pardonomics_api.features.turkeys import service
from pardonomics_api.features.turkeys.schemas import Party, TurkeySummary, TurkeyYear
from pardonomics_api.kernel.store import DataStore, get_store

router = APIRouter(prefix="/turkeys", tags=["turkeys"])

Store = Annotated[DataStore, Depends(get_store)]


@router.get("", summary="List pardoned turkeys")
async def list_turkeys(
    store: Store,
    president: Annotated[str | None, Query(description="Case-insensitive substring")] = None,
    party: Party | None = None,
    name_theme: Annotated[str | None, Query(examples=["food"])] = None,
    state: Annotated[str | None, Query(examples=["MN"])] = None,
) -> list[TurkeySummary]:
    return await service.list_turkeys(
        store, president=president, party=party, name_theme=name_theme, state=state
    )


@router.get("/{year}", summary="One Thanksgiving: turkey, ceremony, speech, dinner and markets")
async def get_year(store: Store, year: Annotated[int, Path(ge=1987, le=2100)]) -> TurkeyYear:
    return await service.get_year(store, year)
