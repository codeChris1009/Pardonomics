"""White House releases about the National Thanksgiving Turkey (tier 3, official news).

whitehouse.gov blocks its WordPress API, so releases are discovered through the public sitemap.
"""

from __future__ import annotations

import datetime as dt
import re

from pardonomics.facts import Fact, Table
from pardonomics.sources import webpage

SOURCE = "whitehouse"
INDEX_URL = "https://www.whitehouse.gov/sitemap_index.xml"
"""Sitemap index; releases live in the post-sitemap*.xml children."""
BODY_MARKER = 'class="entry-content'
"""Start of the release body in the page markup."""

_NAME = r"[A-Z][a-z']+(?: [A-Z][a-z']+)?"
_NAMES_RE = re.compile(rf"\bnamed ({_NAME}) and ({_NAME})\b")
_STATE_RE = re.compile(r"\braised in ([A-Z][a-z]+(?: [A-Z][a-z]+)?)[,.]")
_FARM_RE = re.compile(r"\b((?:[A-Z][\w'-]*\s){1,4}Farms?)\b")
_DATE_RE = re.compile(r"\bceremony on (?:[A-Z][a-z]+day, )?([A-Z][a-z]+ \d{1,2}, \d{4})")


def release_urls(year: int, *, offline: bool) -> list[str]:
    def keep(url: str) -> bool:
        slug = url.rstrip("/").rsplit("/", 1)[-1]
        return f"/releases/{year}/11/" in url and "turkey" in slug and "thanksgiving" in slug

    return webpage.sitemap_pages(
        INDEX_URL, keep_sitemap=lambda u: "/post-sitemap" in u, keep_page=keep, offline=offline
    )


def parse(text: str, year: int, url: str) -> list[Fact]:
    facts: list[Fact] = []

    def add(table: Table, field: str, value: str) -> None:
        facts.append(Fact(table, field, value, SOURCE, url))

    if m := _NAMES_RE.search(text):
        add("turkeys", "pardoned_name", m.group(1))
        add("turkeys", "alternate_name", m.group(2))
    if (m := _STATE_RE.search(text)) and m.group(1) in webpage.STATE_CODES:
        add("turkeys", "state", webpage.STATE_CODES[m.group(1)])
    if m := _FARM_RE.search(text):
        add("turkeys", "producer", m.group(1).strip())
    if m := _DATE_RE.search(text):
        day = dt.datetime.strptime(m.group(1), "%B %d, %Y").date()
        if day.year == year:
            add("ceremonies", "date", day.isoformat())
    return facts


def load(year: int, *, offline: bool = False) -> list[Fact]:
    facts: list[Fact] = []
    for url in release_urls(year, offline=offline):
        page = webpage.get(url, offline=offline)
        facts += parse(webpage.text(page, start_marker=BODY_MARKER), year, url)
    return facts
