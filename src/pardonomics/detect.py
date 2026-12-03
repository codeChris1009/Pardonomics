"""Detect new upstream data that needs a human-reviewed curated row.

Writes a Markdown report and candidate rows; the yearly GitHub workflow turns them into a PR.
Nothing here edits the source-of-truth CSVs.
"""

from __future__ import annotations

import csv
import datetime as dt
import json
import logging
import urllib.error
from dataclasses import asdict
from pathlib import Path

from pardonomics import curated
from pardonomics.calendar import thanksgiving
from pardonomics.config import APP_DOC_BASE, APP_SLUG_PREFIXES, DERIVED_DIR
from pardonomics.http import FetchError
from pardonomics.sources import transcripts, wikipedia

log = logging.getLogger(__name__)

APP_PROBE_AHEAD = 4
"""How many unseen numeric suffixes to probe past the highest known one per slug family."""
AFBF_RELEASE_MONTH_DAY = (11, 15)
"""AFBF usually publishes its survey a week or two before Thanksgiving."""
REPORT_PATH = DERIVED_DIR / "update_report.md"
"""Markdown summary used as the update PR body."""
CANDIDATES_PATH = DERIVED_DIR / "candidates.json"
"""Machine-readable candidate rows for reviewers."""


def _suffix(url: str, prefix: str) -> int | None:
    slug = url.rstrip("/").rsplit("/", 1)[-1]
    if slug == prefix:
        return -1
    if slug.startswith(prefix + "-") and slug[len(prefix) + 1 :].isdigit():
        return int(slug[len(prefix) + 1 :])
    return None


def probe_transcripts(ceremonies: list[curated.Ceremony], latest_year: int) -> list[dict[str, str]]:
    known_urls = {c.transcript_url for c in ceremonies}
    found: list[dict[str, str]] = []
    for prefix in APP_SLUG_PREFIXES:
        suffixes = [s for c in ceremonies if (s := _suffix(c.transcript_url, prefix)) is not None]
        start = max(suffixes, default=-1) + 1
        for n in range(start, start + APP_PROBE_AHEAD):
            url = f"{APP_DOC_BASE}{prefix}-{n}" if n >= 0 else f"{APP_DOC_BASE}{prefix}"
            if url in known_urls:
                continue
            try:
                t = transcripts.load(url)
            except (FetchError, urllib.error.HTTPError, ValueError) as e:
                log.info("no transcript at %s (%s)", url, e)
                continue
            if t.date.year >= latest_year - 1:
                found.append(
                    {
                        "year": str(t.date.year),
                        "date": t.date.isoformat(),
                        "title": t.title,
                        "transcript_url": url,
                    }
                )
    return found


def run(today: dt.date | None = None) -> str:
    today = today or dt.date.today()
    turkeys = curated.load_turkeys()
    ceremonies = curated.load_ceremonies()
    dinners = {d.year for d in curated.load_dinners()}
    have_turkey = {t.year for t in turkeys}
    have_transcript = {c.year for c in ceremonies if c.transcript_url}
    lines = [f"# Pardonomics update report ({today.isoformat()})", ""]
    candidates: dict[str, object] = {}

    revid, text = wikipedia.fetch_wikitext()
    bullets = wikipedia.list_bullets(text)
    new_years = sorted(y for y in bullets if y not in have_turkey)
    turkey_cands = [asdict(wikipedia.candidate(y, bullets[y])) for y in new_years]
    candidates["turkeys"] = turkey_cands
    lines.append(f"## Turkeys (Wikipedia revid {revid})")
    if turkey_cands:
        lines.append(
            "New years found. Verify against a second source, "
            "then add to `data/curated/turkeys.csv`:"
        )
        for c in turkey_cands:
            lines.append(
                f"- **{c['year']}**: {c['pardoned_name']} / {c['alternate_name']}, "
                f"{c['pardoned_weight_lb']} / {c['alternate_weight_lb']} lb, {c['origin']}"
            )
            lines.append(f"  > {c['raw_text'][:400]}")
    else:
        lines.append("No new years.")

    latest = max(have_turkey | set(new_years))
    found = [
        f for f in probe_transcripts(ceremonies, latest) if int(f["year"]) not in have_transcript
    ]
    candidates["transcripts"] = found
    lines += ["", "## Ceremony transcripts (American Presidency Project)"]
    lines += [f"- **{f['year']}** {f['date']}: {f['transcript_url']}" for f in found] or [
        "No new transcripts."
    ]

    lines += ["", "## AFBF Thanksgiving dinner survey"]
    season = dt.date(today.year, *AFBF_RELEASE_MONTH_DAY)
    if today >= season and today.year not in dinners:
        lines.append(
            f"- {today.year} survey missing: add it to `data/curated/afbf_dinner.csv` from fb.org"
        )
    else:
        lines.append("Up to date.")

    missing_ceremony = [
        y
        for y in have_turkey | set(new_years)
        if y >= 1989 and y not in {c.year for c in ceremonies}
    ]
    if missing_ceremony:
        lines += ["", "## Ceremony dates missing", *[f"- {y}" for y in sorted(missing_ceremony)]]
    tg = thanksgiving(today.year)
    lines += ["", f"_Thanksgiving {today.year}: {tg.isoformat()}_", ""]

    report = "\n".join(lines)
    REPORT_PATH.parent.mkdir(parents=True, exist_ok=True)
    REPORT_PATH.write_text(report, encoding="utf-8")
    CANDIDATES_PATH.write_text(
        json.dumps(candidates, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
    )
    if turkey_cands:
        _write_candidate_csv(DERIVED_DIR / "turkey_candidates.csv", turkey_cands)
    return report


def _write_candidate_csv(path: Path, rows: list[dict[str, object]]) -> None:
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
