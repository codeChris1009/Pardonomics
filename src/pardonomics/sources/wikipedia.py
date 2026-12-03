"""Pardoned-turkey list from the English Wikipedia article, used to detect new years.

The article is free text, so parsing yields review candidates, never source-of-truth rows.
"""

from __future__ import annotations

import json
import re
import urllib.parse
from dataclasses import dataclass

from pardonomics.config import WIKIMEDIA_USER_AGENT, WIKIPEDIA_PAGE
from pardonomics.http import fetch

API = "https://en.wikipedia.org/w/api.php"
"""MediaWiki Action API."""

_BULLET_RE = re.compile(r"^\*\s*(\d{4}):\s*(.+)$", re.M)
_REF_RE = re.compile(r"<ref[^>]*/>|<ref[^>]*>.*?</ref>", re.S)
_LINK_RE = re.compile(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]")
_CONVERT_RE = re.compile(r"\{\{convert\|([\d.]+)\|(?:and\|([\d.]+)\|)?lbs?[^}]*\}\}")
_PAIR_RE = re.compile(
    r"\b([A-Z][a-z]+(?: [A-Z][a-z]+)?)\b,?\s+(?:and|along with|chosen over|"
    r"chosen along with|and (?:his |its )?(?:back-?up|alternate(?: bird)?))\s+"
    r"(?:alternate(?: bird)?\s+|back-?up\s+)?([A-Z][a-z]+(?: [A-Z][a-z]+)?)"
)
_PAIR_FALLBACK_RE = re.compile(
    r"^([A-Z][a-z]+(?: [A-Z][a-z]+)?),.*?\b(?:along with|chosen over|and) ([A-Z][a-z]+)"
)
"""'Liberty, a 42.5 lb turkey, along with Bell' style entries."""
_PLACE_RE = re.compile(
    r"\b(?:from|in|of) ([A-Z][A-Za-z.]*(?: [A-Z][A-Za-z.]*)*, [A-Z][a-z]+(?: [A-Z][a-z]+)?)"
)
"""'City/County, State' after 'from', 'in' or 'of'; the first match is the farm location."""


@dataclass(frozen=True, slots=True)
class Candidate:
    year: int
    raw_text: str
    pardoned_name: str
    alternate_name: str
    pardoned_weight_lb: str
    alternate_weight_lb: str
    origin: str


def fetch_wikitext(*, offline: bool = False) -> tuple[int, str]:
    params = {
        "action": "parse",
        "page": WIKIPEDIA_PAGE,
        "prop": "wikitext|revid",
        "format": "json",
        "formatversion": "2",
    }
    raw = fetch(
        f"{API}?{urllib.parse.urlencode(params)}",
        "wikipedia/turkey_presentation.json",
        user_agent=WIKIMEDIA_USER_AGENT,
        offline=offline,
    )
    parsed = json.loads(raw)["parse"]
    return int(parsed["revid"]), str(parsed["wikitext"])


def clean(text: str) -> str:
    text = _REF_RE.sub("", text)
    text = _CONVERT_RE.sub(
        lambda m: f"{m.group(1)} lb" + (f" and {m.group(2)} lb" if m.group(2) else ""), text
    )
    text = _LINK_RE.sub(r"\1", text)
    return re.sub(r"\{\{[^}]*\}\}", "", text).strip()


def list_bullets(wikitext: str) -> dict[int, str]:
    start = wikitext.find("List of turkeys pardoned")
    end = wikitext.find("==State ceremonies", start)
    section = wikitext[start : end if end > 0 else None]
    return {int(y): clean(t) for y, t in _BULLET_RE.findall(section)}


def candidate(year: int, text: str) -> Candidate:
    pair = _PAIR_RE.search(text) or _PAIR_FALLBACK_RE.search(text)
    weights = re.findall(r"([\d.]+)[- ](?:lb|pound)", text)
    places = _PLACE_RE.findall(text)
    return Candidate(
        year=year,
        raw_text=text,
        pardoned_name=pair.group(1) if pair else "",
        alternate_name=pair.group(2) if pair else "",
        pardoned_weight_lb=weights[0] if weights else "",
        alternate_weight_lb=weights[1] if len(weights) > 1 else "",
        origin=places[0] if places else "",
    )
