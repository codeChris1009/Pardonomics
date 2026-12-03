"""Turkeys slice queries over years.json."""

from __future__ import annotations

from typing import Any

from pardonomics_api.features.turkeys.schemas import (
    Ceremony,
    Dinner,
    Party,
    Speech,
    TurkeySummary,
    TurkeyYear,
)
from pardonomics_api.kernel.errors import NotFound
from pardonomics_api.kernel.store import DataStore


def _year(row: dict[str, Any]) -> TurkeyYear:
    return TurkeyYear.model_validate(
        row
        | {
            "ceremony": Ceremony(
                date=row["ceremony_date"],
                type=row["ceremony_type"],
                days_before_thanksgiving=row["days_before_thanksgiving"],
                transcript_url=row["transcript_url"],
            ),
            "speech": Speech(
                words=row["speech_words"],
                laughter=row["speech_laughter"],
                applause=row["speech_applause"],
                gobbles=row["speech_gobbles"],
                turkey_mentions=row["speech_turkey_mentions"],
                laughs_per_100_words=row["laughs_per_100_words"],
            ),
            "dinner": Dinner(
                classic_dinner_usd=row["dinner_usd"],
                yoy=row["dinner_yoy"],
                turkey_16lb_usd=row["turkey_16lb_usd"],
                price_to_dinner=row["price_to_dinner"],
            ),
        }
    )


async def list_turkeys(
    store: DataStore,
    *,
    president: str | None = None,
    party: Party | None = None,
    name_theme: str | None = None,
    state: str | None = None,
) -> list[TurkeySummary]:
    rows: list[dict[str, Any]] = await store.get("years")
    out = []
    for r in rows:
        if president and president.lower() not in r["president"].lower():
            continue
        if party and r["party"] != party:
            continue
        if name_theme and r["name_theme"] != name_theme:
            continue
        if state and r["state"].upper() != state.upper():
            continue
        out.append(TurkeySummary.model_validate(r))
    return out


async def get_year(store: DataStore, year: int) -> TurkeyYear:
    rows: list[dict[str, Any]] = await store.get("years")
    for r in rows:
        if r["year"] == year:
            return _year(r)
    raise NotFound(f"no turkey for {year}")
