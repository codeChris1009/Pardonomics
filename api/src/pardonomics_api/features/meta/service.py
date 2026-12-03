"""Meta slice."""

from __future__ import annotations

from pardonomics_api.features.meta.schemas import Meta
from pardonomics_api.kernel.store import DataStore


async def meta(store: DataStore) -> Meta:
    return Meta.model_validate(await store.get("meta"))
