"""Speech metrics from pardon ceremony transcripts.

Two publishers carry the same Public Papers text: GovInfo's Compilation of Presidential Documents
(official, US GPO) and the American Presidency Project (UCSB archive). Their bracketed stage notes
match, so counts are comparable across years whichever one a year uses. Presidential remarks are
US government works; only derived counts are stored in the repo.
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
_GOVINFO_TITLE_RE = re.compile(r"<h1[^>]*>(.*?)</h1>", re.S)
_GOVINFO_DATE_RE = re.compile(r"\b([A-Z][a-z]+ \d{1,2}, \d{4})\b")
_GOVINFO_END_RE = re.compile(r"\bN\s?OTE\s?:")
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


def _metrics(date: dt.date, title: str, body: str) -> Transcript:
    notes = [a.strip().lower() for a in _ANNOTATION_RE.findall(body)]
    spoken = _ANNOTATION_RE.sub(" ", body)
    return Transcript(
        date=date,
        title=title,
        words=len(_WORD_RE.findall(spoken)),
        laughter=sum("laughter" in a for a in notes),
        applause=sum("applause" in a for a in notes),
        gobble_annotations=sum("gobbl" in a for a in notes),
        turkey_mentions=len(re.findall(r"\bturkeys?\b", spoken, re.I)),
    )


def parse(page: str) -> Transcript:
    """An American Presidency Project document page."""
    date_m, title_m = _DATE_RE.search(page), _TITLE_RE.search(page)
    if not date_m or not title_m:
        raise ValueError("transcript date or title not found")
    return _metrics(
        dt.date.fromisoformat(date_m.group(1)[:10]),
        html.unescape(title_m.group(1).strip()),
        _body(page),
    )


def parse_govinfo(page: str) -> Transcript:
    """A GovInfo DCPD HTML rendition: header, title, date line, remarks, then a NOTE footer."""
    title_m = _GOVINFO_TITLE_RE.search(page)
    if not title_m:
        raise ValueError("GovInfo title not found")
    title = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", title_m.group(1))).split())
    rest = html.unescape(re.sub(r"<[^>]+>", " ", page[title_m.end() :])).replace("\xa0", " ")
    rest = " ".join(rest.split())
    date_m = _GOVINFO_DATE_RE.search(rest)
    if not date_m:
        raise ValueError("GovInfo date not found")
    end = _GOVINFO_END_RE.search(rest, date_m.end())
    body = rest[date_m.end() : end.start() if end else len(rest)]
    return _metrics(dt.datetime.strptime(date_m.group(1), "%B %d, %Y").date(), title, body)


def load(url: str, *, offline: bool = False) -> Transcript:
    slug = url.rstrip("/").rsplit("/", 1)[-1]
    raw = fetch(url, f"transcripts/{slug}.html", offline=offline).decode("utf-8", "ignore")
    return parse_govinfo(raw) if "govinfo.gov" in url else parse(raw)
