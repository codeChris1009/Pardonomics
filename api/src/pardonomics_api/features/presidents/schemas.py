"""Presidents slice contract: one row per presidential term."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class ReturnStats(BaseModel):
    n: int
    mean: float | None
    hit: float | None = Field(description="Share of years with a positive return")


class Term(BaseModel):
    term: str = Field(examples=["Barack Obama (2009-2017)"])
    president: str
    president_qid: str = Field(description="Wikidata QID")
    party: Literal["R", "D"]
    years: list[int]
    turkeys: list[str]
    mean_weight_lb: float | None
    mean_laughter: float | None
    mean_words: float | None
    returns: dict[str, ReturnStats] = Field(description="S&P 500 forward returns by horizon")
