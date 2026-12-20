"""Immutable evaluation harness. Human-owned. Do not edit during experiments.

Status: UNCONFIGURED. Fail closed. This migration does not define a metric,
dataset, or benchmark, and it does not run an evaluation.
"""

import sys


def main() -> int:
    print(
        "UNCONFIGURED: lab/prepare.py has no approved dataset, metric, or harness.",
        file=sys.stderr,
    )
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
