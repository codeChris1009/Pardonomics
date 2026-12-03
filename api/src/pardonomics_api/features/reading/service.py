"""Reading slice."""

from __future__ import annotations

from pardonomics_api.features.reading.schemas import Reading
from pardonomics_api.kernel.store import DataStore


async def latest(store: DataStore) -> Reading:
    return Reading.model_validate(await store.get("reading"))
