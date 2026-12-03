"""Dinner slice contract: AFBF Thanksgiving dinner cost survey."""

from __future__ import annotations

from pydantic import BaseModel, Field


class DinnerPoint(BaseModel):
    year: int
    nominal: float = Field(description="Classic dinner for 10, USD")
    real: float | None = Field(description="In latest-year dollars (October CPI)")
    turkey_16lb: float | None
