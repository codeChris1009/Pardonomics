"""National Turkey Federation press releases on the pardon (tier 3, official news).

NTF raises and presents the turkeys, and its release is usually the only official source for
the farm, the grower, the weights and where the birds retire. The wording changes every year, so
each field is matched independently and simply left out when no pattern fits.
"""

from __future__ import annotations

import re

from pardonomics.facts import Fact, Table
from pardonomics.sources import webpage

SOURCE = "ntf"
INDEX_URL = "https://www.eatturkey.org/sitemap_index.xml"
"""Sitemap index; press releases live in post-sitemap.xml."""
BODY_MARKER = 'class="post-content'
"""Start of the release body; related posts about other years follow it."""

_NAME = r"[A-Z][a-z']+(?: [A-Z][a-z']+)?"
_Q = r"[\"“”]?"
_NAMED_RE = re.compile(
    rf"National Thanksgiving Turkeys? named {_Q}({_NAME}){_Q}(?: and {_Q}({_NAME}){_Q})?"
)
_TITLE_PAIR_RE = re.compile(rf"\bTurkeys, ({_NAME}) and ({_NAME}),")
_ORIGIN_RE = re.compile(
    r"\b(?:were|was) raised in ([A-Z][\w .'-]*?), ([A-Z][a-z]+(?: [A-Z][a-z]+)?)"
    r",? (?:by|under the (?:direction|supervision) of) ([^.;]+?)(?= in coordination| under |[.;])"
)
_WEIGHTS_RE = re.compile(
    r"\bweigh(?:s|ed)? (\d{2}(?:\.\d)?) and (\d{2}(?:\.\d)?) ?(?:lbs?|pounds)\b"
)
_HOME_RE = re.compile(
    r"\b(?:reside|live|retire)\s+(?:on the campus of|at|in|to)\s+(?:the\s+)?"
    r"([A-Z][^,.;]*?)(?=\s+(?:in|under|where|with|for)\s|[,.;])"
)


def _alternate_re(pardoned: str) -> re.Pattern[str]:
    return re.compile(
        rf"{re.escape(pardoned)}{_Q},? and (?:his |its )?(?:alternate,? )?{_Q}({_NAME})"
        r"[,\"“”]* (?:received|stayed|will|weigh|were|are)\b"
    )


def release_urls(year: int, *, offline: bool) -> list[str]:
    def keep(url: str) -> bool:
        slug = url.rstrip("/").rsplit("/", 1)[-1]
        return f"/{year}/11/" in url and ("pardon" in slug or "thanksgiving-turkey" in slug)

    return webpage.sitemap_pages(
        INDEX_URL, keep_sitemap=lambda u: "/post-sitemap" in u, keep_page=keep, offline=offline
    )


def parse(text: str, url: str) -> list[Fact]:
    facts: list[Fact] = []

    def add(table: Table, field: str, value: str) -> None:
        facts.append(Fact(table, field, value, SOURCE, url))

    pardoned = alternate = ""
    if m := _NAMED_RE.search(text):
        pardoned, alternate = m.group(1), m.group(2) or ""
    elif m := _TITLE_PAIR_RE.search(text):
        pardoned, alternate = m.group(1), m.group(2)
    if pardoned and not alternate and (m := _alternate_re(pardoned).search(text)):
        alternate = m.group(1)
    if pardoned:
        add("turkeys", "pardoned_name", pardoned)
    if alternate:
        add("turkeys", "alternate_name", alternate)
    if (m := _ORIGIN_RE.search(text)) and m.group(2) in webpage.STATE_CODES:
        code = webpage.STATE_CODES[m.group(2)]
        add("turkeys", "origin", f"{m.group(1).strip()}, {code}")
        add("turkeys", "state", code)
        add("turkeys", "producer", m.group(3).strip())
    if m := _WEIGHTS_RE.search(text):
        add("turkeys", "pardoned_weight_lb", m.group(1))
        add("turkeys", "alternate_weight_lb", m.group(2))
    if m := _HOME_RE.search(text):
        add("turkeys", "destination", m.group(1).strip())
    return facts


def load(year: int, *, offline: bool = False) -> list[Fact]:
    facts: list[Fact] = []
    for url in release_urls(year, offline=offline):
        page = webpage.get(url, offline=offline)
        facts += parse(webpage.text(page, start_marker=BODY_MARKER), url)
    return facts
