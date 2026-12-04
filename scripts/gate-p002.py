#!/usr/bin/env python3
"""P-002 product feature gate — map console REAL evidence (≠ structure gate)."""
from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(os.environ.get("GATE_ROOT", Path(__file__).resolve().parents[1]))
RAW = ROOT / "evidence" / "P-002" / "raw"
RESULTS = ROOT / "evidence" / "P-002" / "RESULTS.md"
IR = ROOT / "evidence" / "P-002" / "INDEPENDENT-REVIEW.md"

SHA_RE = re.compile(r"\b[0-9a-f]{40}\b", re.I)
VERDICT_RE = re.compile(r"판정:\s*\*\*(PASS|PASS_WITH_GAPS|FAIL|NOT PASS)\*\*")


def fail(msg: str) -> None:
    print(f"P002_GATE FAIL: {msg}", file=sys.stderr)
    raise SystemExit(1)


def load(name: str) -> dict:
    p = RAW / name
    if not p.is_file():
        fail(f"missing {p}")
    return json.loads(p.read_text())


def check_ir() -> str:
    if not IR.is_file() or not IR.read_text().strip():
        fail("missing INDEPENDENT-REVIEW.md")
    text = IR.read_text()
    m = VERDICT_RE.search(text)
    if not m:
        fail("IR missing structured 판정:**…**")
    if m.group(1) != "PASS":
        fail(f"IR verdict={m.group(1)} blocked")
    if "판정: **PASS_WITH_GAPS**" in text or "판정:**PASS_WITH_GAPS**" in text:
        fail("IR PASS_WITH_GAPS not accepted as product PASS")
    shas = SHA_RE.findall(text + "\n" + (RESULTS.read_text() if RESULTS.is_file() else ""))
    if not shas:
        fail("no 40-char SHA in IR/RESULTS")
    return m.group(1)


def main() -> int:
    summary = load("p002-summary.json")
    if not summary.get("pass"):
        fail("p002-summary.pass is not true")
    if int(summary.get("deviceCount") or 0) < 50:
        fail("deviceCount < 50")
    if int(summary.get("withCoordinates") or 0) < 49:
        fail("withCoordinates < 49")
    if int(summary.get("withoutCoordinates") or 0) < 1:
        fail("withoutCoordinates < 1 (null coords required)")

    video = load("video-play-status.json")
    if video.get("machineStatus") != "playing" or not video.get("pass"):
        fail("video machine status must be playing (screenshot alone insufficient)")

    status = load("status-change.json")
    if not status.get("pass") or not status.get("uiShowsAlarm"):
        fail("status change not reflected in UI")

    browser = load("map-browser.json")
    if not browser.get("pass"):
        fail("map-browser pass false")
    if "좌표 미등록" not in (browser.get("sidePreview") or ""):
        fail("browser evidence missing 좌표 미등록 distinction")

    it = load("it-summary.json")
    for key in ("tests", "failures", "errors", "skipped"):
        if key not in it:
            fail(f"it-summary missing {key}")
    if it["tests"] < 1 or it["failures"] or it["errors"] or it["skipped"]:
        fail(f"GeoDevicesIT not clean: {it}")

    shots = list(RAW.glob("ui-*.png"))
    if len(shots) < 3:
        fail("need >=3 ui-*.png screenshots")

    lib = summary.get("library") or {}
    if lib.get("paidService") is True:
        fail("paid map service forbidden")

    verdict = check_ir()
    if not RESULTS.is_file() or not RESULTS.read_text().strip():
        fail("missing RESULTS.md")
    print(f"P002_PRODUCT_GATE PASS ir={verdict}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
