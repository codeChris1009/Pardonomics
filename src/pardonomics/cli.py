"""Command line entry point: `pardonomics build | detect`."""

from __future__ import annotations

import argparse
import logging
import sys
from collections import Counter

from pardonomics import build, detect
from pardonomics.config import N_RESAMPLES


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="pardonomics")
    sub = parser.add_subparsers(dest="cmd", required=True)
    b = sub.add_parser("build", help="fetch data, compute indicators, write outputs")
    b.add_argument("--offline", action="store_true", help="use only the local download cache")
    b.add_argument("--resamples", type=int, default=N_RESAMPLES)
    sub.add_parser("detect", help="look for new turkeys, transcripts and AFBF surveys")
    args = parser.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")

    if args.cmd == "build":
        results = build.run(offline=args.offline, resamples=args.resamples)
        print(
            f"{len(results)} indicators: {dict(Counter(r.grade or 'descriptive' for r in results))}"
        )
    else:
        print(detect.run())
    return 0


if __name__ == "__main__":
    sys.exit(main())
