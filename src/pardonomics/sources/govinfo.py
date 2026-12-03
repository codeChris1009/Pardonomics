"""Pardon ceremony remarks in GovInfo's Compilation of Presidential Documents (tier 1).

The search API needs a key, but the collection RSS feed and the document renditions do not. The
feed lists roughly the last six weeks of new documents, which the daily runs in the season and
the monthly runs afterwards both cover; anything GovInfo publishes later than that is picked up
from the American Presidency Project instead.
"""

from __future__ import annotations

import html
import re

from pardonomics.facts import Fact
from pardonomics.sources import transcripts, webpage

SOURCE = "govinfo"
RSS_URL = "https://www.govinfo.gov/rss/dcpd.xml"
"""New-items feed of the DCPD collection."""
CONTENT_URL = "https://www.govinfo.gov/content/pkg/{pkg}/html/{pkg}.htm"
"""HTML rendition of one package."""
TITLE_KEY = "thanksgiving turkey presentation"
"""Every pardon remark since 1989 carries this phrase in its title."""

_ITEM_RE = re.compile(r"<title>\s*(DCPD-(\d{4})\d+)\s*-\s*([^<]+?)\s*</title>", re.S)


def packages(year: int, *, offline: bool) -> list[str]:
    feed = webpage.get(RSS_URL, offline=offline)
    return [
        pkg
        for pkg, pkg_year, title in _ITEM_RE.findall(feed)
        if int(pkg_year) == year and TITLE_KEY in html.unescape(title).lower()
    ]


def load(year: int, *, offline: bool = False) -> list[Fact]:
    facts: list[Fact] = []
    for pkg in packages(year, offline=offline):
        url = CONTENT_URL.format(pkg=pkg)
        t = transcripts.load(url, offline=offline)
        if t.date.year != year:
            continue
        facts += [
            Fact("ceremonies", "date", t.date.isoformat(), SOURCE, url),
            Fact("ceremonies", "title", t.title, SOURCE, url),
            Fact("ceremonies", "transcript_url", url, SOURCE, url),
        ]
    return facts
