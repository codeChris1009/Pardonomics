"""Command line entry point: `pardonomics build | update | rehearse`."""

from __future__ import annotations

import argparse
import datetime as dt
import logging
import sys
from collections import Counter
from pathlib import Path

from pardonomics import autoupdate, build, rehearsal
from pardonomics.config import N_RESAMPLES


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="pardonomics")
    sub = parser.add_subparsers(dest="cmd", required=True)
    b = sub.add_parser("build", help="fetch data, compute indicators, write outputs")
    b.add_argument("--offline", action="store_true", help="use only the local download cache")
    b.add_argument("--resamples", type=int, default=N_RESAMPLES)
    u = sub.add_parser("update", help="add this season's turkey, ceremony and AFBF data")
    u.add_argument("--offline", action="store_true", help="use only the local download cache")
    u.add_argument("--today", type=dt.date.fromisoformat, help="pretend today is YYYY-MM-DD")
    u.add_argument(
        "--missing-out",
        type=Path,
        help="write values the finished season still lacks to this file (empty when complete)",
    )
    r = sub.add_parser("rehearse", help="rebuild the last season from official sources, compare")
    r.add_argument("--year", type=int, help="season to rebuild (default: the latest on record)")
    r.add_argument("--offline", action="store_true", help="use only the local download cache")
    args = parser.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")

    if args.cmd == "build":
        results = build.run(offline=args.offline, resamples=args.resamples)
        print(
            f"{len(results)} indicators: {dict(Counter(r.grade or 'descriptive' for r in results))}"
        )
        return 0
    if args.cmd == "rehearse":
        result = rehearsal.run(args.year, offline=args.offline)
        print(result.markdown())
        return 0 if result.ok else 1
    try:
        report = autoupdate.run(args.today, offline=args.offline)
    except autoupdate.UpdateRejected as e:
        print("\n".join(["update rejected, nothing written:", *e.problems]), file=sys.stderr)
        return 2
    print(report.markdown())
    if args.missing_out:
        args.missing_out.write_text("".join(f"- {m}\n" for m in report.missing), encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
