"""Presidents slice queries over terms.json."""

from __future__ import annotations

from typing import Any

from pardonomics_api.features.presidents.schemas import Term
from pardonomics_api.kernel.store import DataStore


async def list_terms(store: DataStore, party: str | None = None) -> list[Term]:
    rows: list[dict[str, Any]] = await store.get("terms")
    return [Term.model_validate(r) for r in rows if party is None or r["party"] == party]
