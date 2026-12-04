"""Indicators slice contract."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, JsonValue

Grade = Literal["significant", "fragile", "weak", "noise"]
Family = Literal[
    "gobblealpha",
    "turquant",
    "turketrics",
    "politics",
    "calendar",
    "kitchen",
    "macro",
    "trend",
    "spurious",
]
Method = Literal["baseline", "group", "rank", "trend", "spurious"]


class IndicatorSummary(BaseModel):
    id: str = Field(examples=["trend.laughter"])
    family: Family
    method: Method
    name_zh: str
    name_en: str
    target: str | None = Field(description="asset:horizon the factor is tested against")
    n: int
    effect: float | None
    effect_label: str
    p: float | None = Field(description="Permutation or bootstrap p-value")
    q: float | None = Field(description="Benjamini-Hochberg adjusted p-value")
    grade: Grade | None = Field(description="None for descriptive (spurious) exhibits")
    summary_zh: str
    summary_en: str


class IndicatorDetail(IndicatorSummary):
    question_zh: str
    question_en: str
    chart: dict[str, JsonValue] = Field(description="Chart-ready points (bars, groups, scatter)")
    latest: dict[str, JsonValue] | None = Field(description="Where the latest year sits")
    extra: dict[str, JsonValue]
