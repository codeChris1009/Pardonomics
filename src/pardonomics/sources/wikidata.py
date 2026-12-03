"""US presidential terms of office from Wikidata."""

from __future__ import annotations

import datetime as dt
import json
import urllib.parse
from dataclasses import dataclass

from pardonomics.config import WIKIMEDIA_USER_AGENT
from pardonomics.http import fetch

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


def load_terms(*, offline: bool = False) -> list[Term]:
    url = f"{SPARQL_ENDPOINT}?{urllib.parse.urlencode({'query': TERMS_QUERY})}"
    raw = fetch(
        url,
        "wikidata/president_terms.json",
        accept="application/sparql-results+json",
        user_agent=WIKIMEDIA_USER_AGENT,
        offline=offline,
    )
    return parse_terms(raw)


def term_on(terms: list[Term], day: dt.date) -> Term:
    matches = [t for t in terms if t.covers(day)]
    if len(matches) != 1:
        raise ValueError(f"{day}: expected exactly one president, got {[t.label for t in matches]}")
    return matches[0]
