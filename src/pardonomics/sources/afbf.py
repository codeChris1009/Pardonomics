"""AFBF Thanksgiving dinner cost survey, from AFBF's own releases (tier 1: AFBF publishes it).

The survey landing page is rendered client side and its URL has served the previous year's
survey, so the year is read from the release text instead: the Nth annual survey is year 1985 + N
(the first survey was 1986).
"""

from __future__ import annotations

import re

from pardonomics.facts import Fact
from pardonomics.sources import webpage

SOURCE = "afbf"
INDEX_URL = "https://www.fb.org/sitemap.xml"
"""Sitemap index of fb.org."""
FIRST_SURVEY_YEAR = 1986
"""Year of AFBF's 1st annual Thanksgiving dinner survey."""
SEARCH_WINDOW = 400
"""Characters after the "Nth annual" phrase searched for the headline dinner cost."""

_ORDINAL_RE = re.compile(r"\b(\d{1,3})\s?(?:st|nd|rd|th) annual Thanksgiving dinner", re.I)
_DOLLARS_RE = re.compile(r"\$(\d{2,3}\.\d\d)\b")
_TURKEY_RE = re.compile(r"\b16[- ]pound[^$]{0,80}\$(\d{1,2}\.\d\d)\b")


def release_urls(*, offline: bool) -> list[str]:
    def keep(url: str) -> bool:
        slug = url.rstrip("/").rsplit("/", 1)[-1]
        section = "/news-release/" in url or "/intel/markets/" in url
        return section and "thanksgiving" in slug and ("dinner" in slug or "cost" in slug)

    return webpage.sitemap_pages(
        INDEX_URL, keep_sitemap=lambda _: True, keep_page=keep, offline=offline
    )


def parse(text: str, url: str) -> tuple[int, list[Fact]] | None:
    """Survey year and the headline values, or None when the page is not a survey release."""
    m = _ORDINAL_RE.search(text)
    if not m:
        return None
    year = FIRST_SURVEY_YEAR - 1 + int(m.group(1))
    facts: list[Fact] = []
    if total := _DOLLARS_RE.search(text, m.end(), m.end() + SEARCH_WINDOW):
        facts.append(Fact("afbf_dinner", "classic_dinner_usd", total.group(1), SOURCE, url))
    if turkey := _TURKEY_RE.search(text):
        facts.append(Fact("afbf_dinner", "turkey_16lb_usd", turkey.group(1), SOURCE, url))
    return year, facts


def load(year: int, *, offline: bool = False) -> list[Fact]:
    facts: list[Fact] = []
    for url in release_urls(offline=offline):
        parsed = parse(webpage.text(webpage.get(url, offline=offline)), url)
        if parsed and parsed[0] == year:
            facts += parsed[1]
    return facts
