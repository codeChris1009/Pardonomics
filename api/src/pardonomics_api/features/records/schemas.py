"""Records slice contract: leaderboards."""

from __future__ import annotations

from pydantic import BaseModel, Field


class Entry(BaseModel):
    year: int
    label: str = Field(description="Turkey name; empty when the turkey was never named")
    president: str
    value: float


class Board(BaseModel):
    id: str
    title_zh: str
    title_en: str
    unit: str
    unit_en: str
    entries: list[Entry]
