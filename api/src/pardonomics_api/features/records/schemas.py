"""Records slice contract: leaderboards."""

from __future__ import annotations

from pydantic import BaseModel


class Entry(BaseModel):
    year: int
    label: str
    president: str
    value: float


class Board(BaseModel):
    id: str
    title_zh: str
    unit: str
    entries: list[Entry]
