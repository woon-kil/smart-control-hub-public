#!/usr/bin/env python3
"""P-004 product feature gate — simulated legacy SSR + Vue island evidence."""
from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(os.environ.get("GATE_ROOT", Path(__file__).resolve().parents[1]))
RAW = ROOT / "evidence" / "P-004" / "raw"
RESULTS = ROOT / "evidence" / "P-004" / "RESULTS.md"
IR = ROOT / "evidence" / "P-004" / "INDEPENDENT-REVIEW.md"

SHA_RE = re.compile(r"\b[0-9a-f]{40}\b", re.I)
VERDICT_RE = re.compile(r"판정:\s*\*\*(PASS|PASS_WITH_GAPS|FAIL|NOT PASS)\*\*")


def fail(msg: str) -> None:
    print(f"P004_GATE FAIL: {msg}", file=sys.stderr)
    raise SystemExit(1)


def main() -> int:
    cmp_path = RAW / "compare.json"
    if not cmp_path.is_file():
        fail(f"missing {cmp_path}")
    data = json.loads(cmp_path.read_text())
    if not data.get("pass"):
        fail("compare.pass is not true")
    if data.get("customerLegacyCode") is True:
        fail("must declare customerLegacyCode=false (simulation)")
    if not data.get("simulation"):
        fail("simulation flag required")
    before = data.get("before") or {}
    after = data.get("after") or {}
    if before.get("mode") != "baseline":
        fail("before.mode must be baseline")
    if after.get("mode") != "enhanced":
        fail("after.mode must be enhanced")
    if "Vue island" not in (after.get("islandText") or ""):
        fail("enhanced island text missing Vue island")
    if "loading" in (after.get("islandText") or "").lower():
        fail("enhanced still loading")
    if int(after.get("apiRequestCount") or 0) < 1:
        fail("enhanced must hit product API/SSE")
    for name in ("ui-baseline.png", "ui-enhanced.png"):
        if not (RAW / name).is_file():
            fail(f"missing screenshot {name}")
    if not IR.is_file() or not IR.read_text().strip():
        fail("missing INDEPENDENT-REVIEW.md")
    text = IR.read_text()
    m = VERDICT_RE.search(text)
    if not m or m.group(1) != "PASS":
        fail("IR missing 판정:**PASS**")
    if "판정: **PASS_WITH_GAPS**" in text or "판정:**PASS_WITH_GAPS**" in text:
        fail("PASS_WITH_GAPS not accepted")
    if not SHA_RE.search(text + "\n" + (RESULTS.read_text() if RESULTS.is_file() else "")):
        fail("no 40-char SHA in IR/RESULTS")
    if not RESULTS.is_file() or not RESULTS.read_text().strip():
        fail("missing RESULTS.md")
    print("P004_PRODUCT_GATE PASS ir=PASS")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
