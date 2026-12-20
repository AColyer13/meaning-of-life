"""Sole mutable experiment script.

Status: UNCONFIGURED. Fail closed. Do not run until research/program.md
is approved. This placeholder computes no metric and writes no ledger row.
"""

import sys


def main() -> int:
    print(
        "UNCONFIGURED: lab/train.py refuses to run. program.md is DRAFT/BLOCKED.",
        file=sys.stderr,
    )
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
