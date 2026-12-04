#!/usr/bin/env python3
"""P-003 product feature gate — ops stabilization REAL evidence."""
from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
# GATE_ROOT isolates evidence for failure injection; git object checks always use REPO.
ROOT = Path(os.environ.get("GATE_ROOT", REPO))
RAW = ROOT / "evidence" / "P-003" / "raw"
RESULTS = ROOT / "evidence" / "P-003" / "RESULTS.md"
IR = ROOT / "evidence" / "P-003" / "INDEPENDENT-REVIEW.md"
AC = ROOT / "evidence" / "P-003" / "AC-FROZEN.md"

SHA_RE = re.compile(r"\b[0-9a-f]{40}\b", re.I)
VERDICT_RE = re.compile(r"판정:\s*\*\*(PASS|PASS_WITH_GAPS|FAIL|NOT PASS)\*\*")


def fail(msg: str) -> None:
    print(f"P003_GATE FAIL: {msg}", file=sys.stderr)
    raise SystemExit(1)


def load(name: str) -> dict:
    p = RAW / name
    if not p.is_file():
        fail(f"missing {p}")
    return json.loads(p.read_text())


def _git_commit_exists(sha: str) -> bool:
    """True if sha is a commit object in this repo (works in CI checkout)."""
    import subprocess

    r = subprocess.run(
        ["git", "cat-file", "-e", f"{sha}^{{commit}}"],
        cwd=REPO,
        capture_output=True,
        text=True,
    )
    return r.returncode == 0


def require_sha_match() -> str:
    """Require IR/RESULTS SHAs to be real git commit objects; optional code-sha pin."""
    if not IR.is_file() or not RESULTS.is_file():
        fail("missing IR/RESULTS")
    text = IR.read_text() + "\n" + RESULTS.read_text()
    m = VERDICT_RE.search(IR.read_text())
    if not m:
        fail("IR missing structured 판정:**…**")
    if m.group(1) != "PASS":
        fail(f"IR verdict={m.group(1)}")
    if "판정: **PASS_WITH_GAPS**" in IR.read_text() or "판정:**PASS_WITH_GAPS**" in IR.read_text():
        fail("PASS_WITH_GAPS not accepted")
    shas = SHA_RE.findall(text)
    if not shas:
        fail("no 40-char SHA")
    for s in shas:
        if s == "0" * 40 or s == "f" * 40:
            fail(f"rejected placeholder SHA {s}")
        if not _git_commit_exists(s):
            fail(f"SHA not a git commit object: {s}")
    # code-sha.txt pins measurement/runtime commit (no chicken-egg with docs tip).
    code_path = RAW / "code-sha.txt"
    if code_path.is_file():
        code = code_path.read_text().strip()
        if not SHA_RE.fullmatch(code):
            fail(f"code-sha.txt invalid: {code!r}")
        if code in ("0" * 40, "f" * 40) or not _git_commit_exists(code):
            fail(f"code-sha not a real commit: {code}")
        if code not in text:
            fail(f"code-sha {code} must be referenced in IR/RESULTS")
    tip_path = RAW / "tip-sha.txt"
    if tip_path.is_file():
        tip = tip_path.read_text().strip()
        if tip in ("0" * 40, "f" * 40):
            fail(f"rejected placeholder tip-sha {tip}")
        if not SHA_RE.fullmatch(tip):
            fail(f"tip-sha.txt not a 40-char sha: {tip!r}")
        if not _git_commit_exists(tip):
            fail(f"tip-sha not a git commit object: {tip}")
    return m.group(1)


def main() -> int:
    if not AC.is_file():
        fail("missing AC-FROZEN.md")
    soak = load("load-soak.json")
    if not soak.get("pass"):
        fail("load-soak pass false")
    ac = soak.get("ac") or {}
    if int(ac.get("devices") or 0) < 50:
        fail("devices < 50")
    if int(ac.get("sessions") or 0) < 10:
        fail("sessions < 10")
    if int(ac.get("durationSec") or 0) < 600:
        fail("durationSec < 600")
    disp = soak.get("displayLatencyMs") or {}
    if disp.get("p95") is None or float(disp["p95"]) > 1000.0:
        fail(f"display p95>{disp.get('p95')}")
    missing = soak.get("eventsMissingOnSse")
    if missing is None or int(missing) != 0:
        fail(f"SSE missing events: {missing!r}")


    authz = load("authz-matrix.json")
    if not authz.get("pass"):
        fail("authz-matrix failed")

    fault = load("fault-recovery.json")
    if not fault.get("pass"):
        fail("fault-recovery failed")

    leak = load("resource-leak.json")
    if not leak.get("pass"):
        fail("resource-leak failed")

    it = load("it-summary.json")
    for k in ("tests", "failures", "errors", "skipped"):
        if k not in it:
            fail(f"it-summary missing {k}")
    if it["tests"] < 1 or it["failures"] or it["errors"] or it["skipped"]:
        fail(f"IT not clean: {it}")

    d020 = load("d020-regression.json")
    if not d020.get("pass"):
        fail("d020 regression failed")

    integ = load("integration-regression.json")
    if not integ.get("pass"):
        fail("integration regression failed")

    verdict = require_sha_match()
    print(f"P003_PRODUCT_GATE PASS ir={verdict}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
