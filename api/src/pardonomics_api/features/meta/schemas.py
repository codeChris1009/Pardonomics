"""Meta slice contract: build provenance."""

from __future__ import annotations

from pydantic import BaseModel, Field


class Asset(BaseModel):
    key: str
    label: str
    label_zh: str


class SourceRef(BaseModel):
    id: str
    title: str
    url: str


class Meta(BaseModel):
    built_at: str
    latest_year: int
    n_resamples: int
    seed: int
    series_through: dict[str, str] = Field(description="Last observation date per series")
    cross_validation_max_diff: dict[str, float] = Field(description="Yahoo vs FRED max diff")
    grades: dict[str, int]
    assets: list[Asset]
    sources: list[SourceRef]
