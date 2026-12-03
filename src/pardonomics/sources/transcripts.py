"""Speech metrics from American Presidency Project ceremony transcripts.

Presidential remarks are US government works; only derived counts are stored in the repo.
"""

from __future__ import annotations

import datetime as dt
import html
import re
from dataclasses import dataclass

from pardonomics.http import fetch

_DATE_RE = re.compile(r'dc:date"[^>]*content="([^"]+)"')
_TITLE_RE = re.compile(r"<title>(.*?)\s*\|", re.S)
_ANNOTATION_RE = re.compile(r"\[([^\]]{1,80})\]")
_WORD_RE = re.compile(r"[A-Za-z']+")
_BODY_END_MARKERS = (
    "field-docs-footnote",
    "field-docs-location",
    '<div class="field-docs-attributes',
)


@dataclass(frozen=True, slots=True)
class Transcript:
    date: dt.date
    title: str
    words: int
    laughter: int
    applause: int
    gobble_annotations: int
    """Bracketed stage notes such as "[At this point, a turkey gobbled.]"."""
    turkey_mentions: int


def _body(page: str) -> str:
    marker = page.find('class="field-docs-content"')
    if marker < 0:
        raise ValueError("transcript body not found")
    start = page.index(">", marker) + 1
    ends = [i for m in _BODY_END_MARKERS if (i := page.find(m, start)) > 0]
    stop = page.rfind("<", start, min(ends)) if ends else len(page)
    text = re.sub(r"<[^>]+>", " ", page[start:stop])
    return html.unescape(text).replace("\xa0", " ")


def parse(page: str) -> Transcript:
    date_m, title_m = _DATE_RE.search(page), _TITLE_RE.search(page)
    if not date_m or not title_m:
        raise ValueError("transcript date or title not found")
    body = _body(page)
    notes = [a.strip().lower() for a in _ANNOTATION_RE.findall(body)]
    spoken = _ANNOTATION_RE.sub(" ", body)
    return Transcript(
        date=dt.date.fromisoformat(date_m.group(1)[:10]),
        title=html.unescape(title_m.group(1).strip()),
        words=len(_WORD_RE.findall(spoken)),
        laughter=sum("laughter" in a for a in notes),
        applause=sum("applause" in a for a in notes),
        gobble_annotations=sum("gobbl" in a for a in notes),
        turkey_mentions=len(re.findall(r"\bturkeys?\b", spoken, re.I)),
    )


def load(url: str, *, offline: bool = False) -> Transcript:
    slug = url.rstrip("/").rsplit("/", 1)[-1]
    raw = fetch(url, f"transcripts/{slug}.html", offline=offline)
    return parse(raw.decode("utf-8", "ignore"))
