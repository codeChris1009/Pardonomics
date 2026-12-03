"""Shared plumbing for official web pages: sitemap discovery and visible-text extraction."""

from __future__ import annotations

import html
import re
import urllib.parse
from collections.abc import Callable

from pardonomics.http import fetch

_LOC_RE = re.compile(r"<loc>\s*([^<\s]+)\s*</loc>")
_DROP_RE = re.compile(r"<(script|style|noscript|svg)\b.*?</\1>", re.S | re.I)
_TAG_RE = re.compile(r"<[^>]+>")
_SPACE_RE = re.compile(r"\s+")
_UNSAFE_RE = re.compile(r"[^A-Za-z0-9._-]+")

STATE_CODES: dict[str, str] = {
    "Alabama": "AL",
    "Alaska": "AK",
    "Arizona": "AZ",
    "Arkansas": "AR",
    "California": "CA",
    "Colorado": "CO",
    "Connecticut": "CT",
    "Delaware": "DE",
    "Florida": "FL",
    "Georgia": "GA",
    "Hawaii": "HI",
    "Idaho": "ID",
    "Illinois": "IL",
    "Indiana": "IN",
    "Iowa": "IA",
    "Kansas": "KS",
    "Kentucky": "KY",
    "Louisiana": "LA",
    "Maine": "ME",
    "Maryland": "MD",
    "Massachusetts": "MA",
    "Michigan": "MI",
    "Minnesota": "MN",
    "Mississippi": "MS",
    "Missouri": "MO",
    "Montana": "MT",
    "Nebraska": "NE",
    "Nevada": "NV",
    "New Hampshire": "NH",
    "New Jersey": "NJ",
    "New Mexico": "NM",
    "New York": "NY",
    "North Carolina": "NC",
    "North Dakota": "ND",
    "Ohio": "OH",
    "Oklahoma": "OK",
    "Oregon": "OR",
    "Pennsylvania": "PA",
    "Rhode Island": "RI",
    "South Carolina": "SC",
    "South Dakota": "SD",
    "Tennessee": "TN",
    "Texas": "TX",
    "Utah": "UT",
    "Vermont": "VT",
    "Virginia": "VA",
    "Washington": "WA",
    "West Virginia": "WV",
    "Wisconsin": "WI",
    "Wyoming": "WY",
}
"""US state names to USPS codes, used to normalize "raised in <State>" phrases."""


def locs(xml: str) -> list[str]:
    """All `<loc>` URLs in a sitemap or sitemap index."""
    return _LOC_RE.findall(xml)


def text(page: str, *, start_marker: str = "") -> str:
    """Visible text of `page` with whitespace collapsed.

    With `start_marker`, text before the first occurrence is dropped so the article body comes
    before sidebars and "related posts" that repeat other years' facts.
    """
    if start_marker and (i := page.find(start_marker)) >= 0:
        page = page[i:]
    body = _TAG_RE.sub(" ", _DROP_RE.sub(" ", page))
    return _SPACE_RE.sub(" ", html.unescape(body).replace("\xa0", " ")).strip()


def cache_name(url: str) -> str:
    """Stable cache file name for a URL under data/raw/official/."""
    parts = urllib.parse.urlsplit(url)
    slug = _UNSAFE_RE.sub("_", parts.path.strip("/")) or "index"
    return f"official/{parts.netloc}/{slug}.html"


def get(url: str, *, offline: bool) -> str:
    return fetch(url, cache_name(url), offline=offline).decode("utf-8", "replace")


def sitemap_pages(
    index_url: str,
    *,
    keep_sitemap: Callable[[str], bool],
    keep_page: Callable[[str], bool],
    offline: bool,
) -> list[str]:
    """Page URLs from every child sitemap of `index_url` that pass both filters, in order."""
    pages: list[str] = []
    for child in locs(get(index_url, offline=offline)):
        if keep_sitemap(child):
            pages += [u for u in locs(get(child, offline=offline)) if keep_page(u)]
    return list(dict.fromkeys(pages))
