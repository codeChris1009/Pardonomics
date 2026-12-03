"""Records slice."""

from __future__ import annotations

from typing import Any

from pardonomics_api.features.records.schemas import Board
from pardonomics_api.kernel.store import DataStore


async def boards(store: DataStore) -> list[Board]:
    rows: list[dict[str, Any]] = await store.get("records")
    return [Board.model_validate(r) for r in rows]
