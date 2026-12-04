"""US presidential terms of office from Wikidata."""

from __future__ import annotations

import csv
import datetime as dt
import io
import json
import logging
import urllib.error
import urllib.parse
from dataclasses import dataclass
from pathlib import Path

from pardonomics.config import CURATED_DIR, WIKIMEDIA_USER_AGENT
from pardonomics.http import FetchError, fetch

log = logging.getLogger(__name__)

SPARQL_ENDPOINT = "https://query.wikidata.org/sparql"
"""Wikidata Query Service."""
TERMS_QUERY = """
SELECT ?p ?pLabel ?start ?end WHERE {
  ?p wdt:P31 wd:Q5 ; p:P39 ?st .
  ?st ps:P39 wd:Q11696 ; pq:P580 ?start .
  FILTER NOT EXISTS { ?st wikibase:rank wikibase:DeprecatedRank }
  OPTIONAL { ?st pq:P582 ?end }
  FILTER(?start >= "1981-01-01"^^xsd:dateTime)
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
"""
"""Humans (Q5) holding President of the United States (Q11696). The P31 filter is required:
fictional characters (e.g. Q107054330 from the TV series Supergirl) carry this P39 claim too."""


@dataclass(frozen=True, slots=True)
class Term:
    qid: str
    name: str
    start: dt.date
    end: dt.date | None

    @property
    def label(self) -> str:
        return f"{self.name} ({self.start.year}-{self.end.year if self.end else ''})"

    def covers(self, day: dt.date) -> bool:
        return self.start <= day and (self.end is None or day < self.end)


def parse_terms(raw: bytes) -> list[Term]:
    bindings = json.loads(raw)["results"]["bindings"]
    terms = [
        Term(
            qid=b["p"]["value"].rsplit("/", 1)[-1],
            name=b["pLabel"]["value"],
            start=dt.date.fromisoformat(b["start"]["value"][:10]),
            end=dt.date.fromisoformat(b["end"]["value"][:10]) if "end" in b else None,
        )
        for b in bindings
    ]
    if not terms:
        raise ValueError("Wikidata returned no presidential terms")
    return sorted(terms, key=lambda t: t.start)


TERMS_SNAPSHOT = CURATED_DIR / "president_terms.csv"
"""Last good terms, committed. Scheduled runs start with a cold download cache (Actions evicts
caches unused for 7 days), so without it a Wikidata Query Service outage or 429 stops the run."""
SNAPSHOT_COLUMNS = ("qid", "name", "start", "end")


def terms_csv(terms: list[Term]) -> str:
    out = io.StringIO()
    w = csv.writer(out, lineterminator="\n")
    w.writerow(SNAPSHOT_COLUMNS)
    for t in sorted(terms, key=lambda t: t.start):
        w.writerow([t.qid, t.name, t.start.isoformat(), t.end.isoformat() if t.end else ""])
    return out.getvalue()


def read_snapshot(path: Path) -> list[Term]:
    with path.open(newline="", encoding="utf-8") as f:
        terms = [
            Term(
                r["qid"],
                r["name"],
                dt.date.fromisoformat(r["start"]),
                dt.date.fromisoformat(r["end"]) if r["end"] else None,
            )
            for r in csv.DictReader(f)
        ]
    if not terms:
        raise ValueError(f"{path.name} has no presidential terms")
    return terms


def load_terms(*, offline: bool = False, snapshot: Path = TERMS_SNAPSHOT) -> list[Term]:
    """Terms from Wikidata, kept in `snapshot`; the snapshot answers when Wikidata cannot."""
    url = f"{SPARQL_ENDPOINT}?{urllib.parse.urlencode({'query': TERMS_QUERY})}"
    try:
        raw = fetch(
            url,
            "wikidata/president_terms.json",
            accept="application/sparql-results+json",
            user_agent=WIKIMEDIA_USER_AGENT,
            offline=offline,
        )
        terms = parse_terms(raw)
    except (FetchError, urllib.error.URLError, TimeoutError, ValueError) as e:
        log.warning("Wikidata terms unavailable (%s); using %s", e, snapshot.name)
        return read_snapshot(snapshot)
    text = terms_csv(terms)
    if not snapshot.exists() or snapshot.read_text(encoding="utf-8") != text:
        snapshot.write_text(text, encoding="utf-8")
    return terms


def term_on(terms: list[Term], day: dt.date) -> Term:
    matches = [t for t in terms if t.covers(day)]
    if len(matches) != 1:
        raise ValueError(f"{day}: expected exactly one president, got {[t.label for t in matches]}")
    return matches[0]


ENTITY_URL = "https://www.wikidata.org/wiki/Special:EntityData/{qid}.json"
"""Entity JSON; unlike the query service it is not rate limited during WDQS outages."""
PARTY_CODES: dict[str, str] = {"Q29468": "R", "Q29552": "D"}
"""Republican Party and Democratic Party (United States)."""


def parse_party(raw: bytes, qid: str) -> str:
    """Code of the one current member-of-political-party (P102) claim of `qid`.

    Current means no end time (P582) and not deprecated; a preferred-rank claim wins over normal.
    """
    claims = json.loads(raw)["entities"][qid]["claims"].get("P102", [])
    current = [
        c for c in claims if c["rank"] != "deprecated" and "P582" not in c.get("qualifiers", {})
    ]
    preferred = [c for c in current if c["rank"] == "preferred"] or current
    parties = {PARTY_CODES.get(c["mainsnak"]["datavalue"]["value"]["id"], "?") for c in preferred}
    if len(parties) != 1 or parties == {"?"}:
        raise ValueError(f"{qid}: expected one current R/D party, got {sorted(parties)}")
    return parties.pop()


def load_party(qid: str, *, offline: bool = False) -> str:
    """Party code of a president who is not yet in data/curated/presidents.csv."""
    raw = fetch(
        ENTITY_URL.format(qid=qid),
        f"wikidata/entity_{qid}.json",
        accept="application/json",
        user_agent=WIKIMEDIA_USER_AGENT,
        offline=offline,
    )
    return parse_party(raw, qid)
