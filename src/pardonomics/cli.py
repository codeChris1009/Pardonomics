"""Command line entry point: `pardonomics build | update`."""

from __future__ import annotations

import argparse
import datetime as dt
import logging
import sys
from collections import Counter

from pardonomics import autoupdate, build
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
    args = parser.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")

    if args.cmd == "build":
        results = build.run(offline=args.offline, resamples=args.resamples)
        print(
            f"{len(results)} indicators: {dict(Counter(r.grade or 'descriptive' for r in results))}"
        )
        return 0
    try:
        report = autoupdate.run(args.today, offline=args.offline)
    except autoupdate.UpdateRejected as e:
        print("\n".join(["update rejected, nothing written:", *e.problems]), file=sys.stderr)
        return 2
    print(report.markdown())
    return 0


if __name__ == "__main__":
    sys.exit(main())
