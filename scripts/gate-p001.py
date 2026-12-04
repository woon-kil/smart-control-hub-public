#!/usr/bin/env python3
"""P-001 product feature gate — require REAL evidence artifacts (≠ structure gate)."""
from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(os.environ.get("GATE_ROOT", Path(__file__).resolve().parents[1]))
RAW = ROOT / "evidence" / "P-001" / "raw"
RESULTS = ROOT / "evidence" / "P-001" / "RESULTS.md"
IR = ROOT / "evidence" / "P-001" / "INDEPENDENT-REVIEW.md"

SHA_RE = re.compile(r"\b[0-9a-f]{40}\b", re.I)
VERDICT_RE = re.compile(r"판정:\s*\*\*(PASS|PASS_WITH_GAPS|FAIL|NOT PASS)\*\*")
IT_FAIL_RE = re.compile(r"Failures:\s*([1-9]\d*)|Errors:\s*([1-9]\d*)|Tests run:.*,\s*Skipped:\s*([1-9]\d*)")


def fail(msg: str) -> None:
    print(f"P001_GATE FAIL: {msg}", file=sys.stderr)
    raise SystemExit(1)


def load(name: str) -> dict:
    p = RAW / name
    if not p.is_file():
        fail(f"missing {p}")
    return json.loads(p.read_text())


def require_list_field(obj: dict, key: str) -> list:
    if key not in obj:
        fail(f"missing required field {key!r} (null/absent ≠ empty list)")
    val = obj[key]
    if not isinstance(val, list):
        fail(f"{key} must be list, got {type(val).__name__}")
    return val


def check_d020_ids(d020: dict) -> None:
    prefix = d020.get("prefix")
    n = d020.get("n")
    if not prefix or not isinstance(n, int) or n < 1:
        fail("d020 missing prefix/n")
    missing = require_list_field(d020, "missing")
    if missing:
        fail(f"missing events: {missing}")
    # Prefer explicit seen set when present; else reconstruct expected IDs.
    expected = {f"{prefix}:e-{i:04d}" for i in range(n)}
    seen = d020.get("seen")
    if isinstance(seen, list) and seen:
        got = set(seen)
        if got != expected and not expected.issubset(got):
            # allow supersets only if every expected id present
            fail(f"event id set mismatch absent={sorted(expected - got)[:5]}")
    alarm = d020.get("alarmFeed") or {}
    if "prefixMissing" in alarm:
        pm = alarm["prefixMissing"]
        if not isinstance(pm, list):
            fail("alarmFeed.prefixMissing must be list")
        if pm:
            fail(f"alarmFeed.prefixMissing={pm}")


def check_ir() -> str:
    if not IR.is_file() or not IR.read_text().strip():
        fail("missing INDEPENDENT-REVIEW.md")
    text = IR.read_text()
    m = VERDICT_RE.search(text)
    if not m:
        fail("IR missing structured 판정:**…**")
    if m.group(1) != "PASS":
        fail(f"IR verdict={m.group(1)} blocked")
    # Substring 'PASS' alone must not accept PASS_WITH_GAPS as sole verdict
    if "판정: **PASS_WITH_GAPS**" in text or "판정:**PASS_WITH_GAPS**" in text:
        fail("IR PASS_WITH_GAPS not accepted as product PASS")
    shas = SHA_RE.findall(text + "\n" + (RESULTS.read_text() if RESULTS.is_file() else ""))
    if not shas:
        fail("RESULTS/IR lack 40-char git SHA")
    return m.group(1)


def check_it_summary() -> None:
    summary = RAW / "it-summary.json"
    log = RAW / "mvn-it.log"
    if summary.is_file():
        data = json.loads(summary.read_text())
        if data.get("failures", 0) != 0 or data.get("errors", 0) != 0:
            fail(f"IT summary failures/errors: {data}")
        if data.get("skipped", 0) != 0:
            fail(f"IT summary skipped={data.get('skipped')} (skip not allowed)")
        if data.get("tests", 0) < 1:
            fail("IT summary tests < 1")
        print(f"P001_GATE it-summary PASS tests={data.get('tests')}")
        return
    if log.is_file():
        text = log.read_text(errors="replace")
        if "BUILD SUCCESS" not in text:
            fail("mvn-it.log lacks BUILD SUCCESS")
        if IT_FAIL_RE.search(text):
            # allow "Failures: 0" — pattern requires 1+
            fail("mvn-it.log reports non-zero failures/errors/skipped")
        if "Tests run:" not in text:
            fail("mvn-it.log lacks Tests run")
        print("P001_GATE it-log PASS")
        return
    fail("missing it-summary.json and mvn-it.log")


def check_video_machine_readable() -> None:
    p = RAW / "video-play-status.json"
    if not p.is_file():
        fail("missing video-play-status.json (screenshot alone insufficient)")
    data = json.loads(p.read_text())
    if data.get("status") != "playing":
        fail(f"video status={data.get('status')!r} want playing")
    if not data.get("streamPath"):
        fail("video-play-status missing streamPath")
    if data.get("configured") is not True:
        fail("video-play-status configured!=true")
    print(f"P001_GATE video PASS path={data.get('streamPath')}")


def check_rollback_replay_markers() -> None:
    text = (RESULTS.read_text() if RESULTS.is_file() else "") + "\n" + IR.read_text()
    if "rolledBackIngest" not in text and "롤백" not in text:
        fail("RESULTS/IR lack rollback evidence marker")
    if "replayLiveRace" not in text and "경합" not in text:
        fail("RESULTS/IR lack replay/live race evidence marker")


def main() -> int:
    if not RESULTS.is_file() or not RESULTS.read_text().strip():
        fail("missing RESULTS.md")

    d020 = load("d020-browser-e2e.json")
    if d020.get("pass") is not True:
        fail("d020-browser-e2e pass!=true")
    if d020.get("uniqueCount") != 100:
        fail(f"uniqueCount={d020.get('uniqueCount')}")
    require_list_field(d020, "missing")
    if d020["missing"]:
        fail(f"missing={d020['missing']}")
    if d020.get("uiDuplicateBusinessCount") != 0:
        fail("ui dup != 0")
    if float(d020.get("disconnectSeconds") or 0) < 30:
        fail("disconnectSeconds < 30")
    if "sseClient" not in str(d020.get("clientModule")):
        fail("clientModule must be product sseClient")
    check_d020_ids(d020)

    restart = load("d020-restart-e2e.json")
    if restart.get("pass") is not True:
        fail("d020-restart-e2e pass!=true")
    require_list_field(restart, "missing")
    if restart["missing"]:
        fail(f"restart missing={restart['missing']}")

    for shot in (
        "ui-devices.png",
        "ui-alarms.png",
        "ui-device-video.png",
        "ui-device-unconfigured.png",
    ):
        p = RAW / shot
        if not p.is_file() or p.stat().st_size < 1000:
            fail(f"missing/small screenshot {shot}")

    check_video_machine_readable()
    check_it_summary()
    check_rollback_replay_markers()
    verdict = check_ir()
    print(f"P001_PRODUCT_GATE PASS ir={verdict}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
