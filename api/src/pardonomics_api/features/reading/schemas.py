"""Reading slice contract: the latest turkey scored on every group factor."""

from __future__ import annotations

from pydantic import BaseModel, Field


class Signal(BaseModel):
    id: str
    name_zh: str
    name_en: str
    group: str = Field(description="Group the latest year falls into")
    group_en: str
    group_mean: float
    tilt: float = Field(description="Group mean minus all-years mean")
    grade: str


class Reading(BaseModel):
    year: int
    turkey: str
    alternate: str
    president: str
    horizon: str
    asset: str
    overall_mean: float | None
    bullish: int
    bearish: int
    mean_tilt: float | None
    signals: list[Signal]
    disclaimer: str = "For entertainment. Not investment advice."
