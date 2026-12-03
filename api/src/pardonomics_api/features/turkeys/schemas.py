"""Turkeys slice contract: one pardoned turkey per Thanksgiving year."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

Party = Literal["R", "D"]
Horizon = Literal["tw", "1m", "3m", "6m", "12m"]


class TurkeySummary(BaseModel):
    year: int = Field(examples=[2026])
    president: str
    party: Party
    official_pardon: bool = Field(description="False for the 1987-1988 joke 'pardons'")
    pardoned_name: str = Field(description="Empty when the turkey was not named")
    alternate_name: str
    pardoned_weight_lb: float | None
    alternate_weight_lb: float | None
    origin: str
    state: str
    destination: str = Field(description="Where the turkeys retired")
    name_theme: str = Field(description="Hand label: food, patriotic, human, other, unnamed")


class Ceremony(BaseModel):
    date: str | None
    type: str | None
    days_before_thanksgiving: int | None
    transcript_url: str | None


class Speech(BaseModel):
    words: int | None
    laughter: int | None = Field(description="Count of [Laughter] annotations")
    applause: int | None
    gobbles: int | None = Field(description="Stage notes recording a turkey gobbling")
    turkey_mentions: int | None
    laughs_per_100_words: float | None


class Dinner(BaseModel):
    classic_dinner_usd: float | None = Field(description="AFBF classic Thanksgiving dinner for 10")
    yoy: float | None
    turkey_16lb_usd: float | None
    price_to_dinner: float | None = Field(description="S&P 500 points per dinner dollar")


class TurkeyYear(TurkeySummary):
    thanksgiving: str
    term: str
    term_year: int
    lame_duck: bool
    election_year: bool
    producer: str
    pair_style: str
    verified_by: str
    notes: str
    field_sources: dict[str, str] = Field(
        description="Official source that filled each field in automatically added years"
    )
    ceremony: Ceremony
    speech: Speech
    dinner: Dinner
    macro: dict[str, float | None]
    levels: dict[str, float | None]
    returns: dict[str, dict[Horizon, float | None]] = Field(
        description="Forward return by asset and horizon from the last close before Thanksgiving"
    )
