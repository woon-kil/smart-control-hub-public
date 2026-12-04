#!/usr/bin/env python3
"""Failure-injection tests for product gates. Never mutates original evidence."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def run_gate(script: str, gate_root: Path) -> int:
    env = os.environ.copy()
    env["GATE_ROOT"] = str(gate_root)
    r = subprocess.run(
        [sys.executable, str(ROOT / "scripts" / script)],
        env=env,
        capture_output=True,
        text=True,
    )
    return r.returncode


def expect_fail(label: str, script: str, gate_root: Path) -> None:
    code = run_gate(script, gate_root)
    if code == 0:
        raise SystemExit(f"INJECT FAIL expected non-zero: {label}")
    print(f"INJECT OK fail→{code}: {label}")


def expect_pass(label: str, script: str, gate_root: Path) -> None:
    code = run_gate(script, gate_root)
    if code != 0:
        raise SystemExit(f"BASELINE unexpected fail: {label} exit={code}")
    print(f"BASELINE OK: {label}")


def main() -> int:
    with tempfile.TemporaryDirectory(prefix="sch-gate-inj-") as tmp:
        base = Path(tmp)
        # --- POC-03 baseline copy ---
        poc = base / "poc03"
        shutil.copytree(ROOT / "evidence" / "POC-03", poc / "evidence" / "POC-03")
        (poc / "scripts").mkdir()
        expect_pass("poc03-baseline", "gate-poc03.py", poc)

        # delete elapsedMs
        n1 = json.loads((poc / "evidence/POC-03/raw/full-n1.json").read_text())
        n1.pop("elapsedMs", None)
        (poc / "evidence/POC-03/raw/full-n1.json").write_text(json.dumps(n1))
        expect_fail("poc03-missing-elapsedMs", "gate-poc03.py", poc)

        # restore from original and shorten elapsed
        shutil.rmtree(poc / "evidence" / "POC-03")
        shutil.copytree(ROOT / "evidence" / "POC-03", poc / "evidence" / "POC-03")
        n1 = json.loads((poc / "evidence/POC-03/raw/full-n1.json").read_text())
        n1["elapsedMs"] = 60_000
        (poc / "evidence/POC-03/raw/full-n1.json").write_text(json.dumps(n1))
        expect_fail("poc03-short-elapsed", "gate-poc03.py", poc)

        shutil.rmtree(poc / "evidence" / "POC-03")
        shutil.copytree(ROOT / "evidence" / "POC-03", poc / "evidence" / "POC-03")
        ir = (poc / "evidence/POC-03/INDEPENDENT-REVIEW.md").read_text()
        ir = ir.replace("판정: **PASS**", "판정: **PASS_WITH_GAPS**")
        (poc / "evidence/POC-03/INDEPENDENT-REVIEW.md").write_text(ir)
        expect_fail("poc03-bad-ir-verdict", "gate-poc03.py", poc)

        shutil.rmtree(poc / "evidence" / "POC-03")
        shutil.copytree(ROOT / "evidence" / "POC-03", poc / "evidence" / "POC-03")
        # wipe SHAs
        for name in ("RESULTS.md", "INDEPENDENT-REVIEW.md"):
            p = poc / "evidence/POC-03" / name
            text = SHA_STRIP(p.read_text())
            p.write_text(text)
        expect_fail("poc03-bad-sha", "gate-poc03.py", poc)

        # --- P-001 ---
        p001 = base / "p001"
        shutil.copytree(ROOT / "evidence" / "P-001", p001 / "evidence" / "P-001")
        expect_pass("p001-baseline", "gate-p001.py", p001)

        d020 = json.loads((p001 / "evidence/P-001/raw/d020-browser-e2e.json").read_text())
        d020.pop("missing", None)
        (p001 / "evidence/P-001/raw/d020-browser-e2e.json").write_text(json.dumps(d020))
        expect_fail("p001-missing-field-absent", "gate-p001.py", p001)

        shutil.rmtree(p001 / "evidence" / "P-001")
        shutil.copytree(ROOT / "evidence" / "P-001", p001 / "evidence" / "P-001")
        d020 = json.loads((p001 / "evidence/P-001/raw/d020-browser-e2e.json").read_text())
        d020["missing"] = [f"{d020['prefix']}:e-0000"]
        d020["pass"] = True
        (p001 / "evidence/P-001/raw/d020-browser-e2e.json").write_text(json.dumps(d020))
        expect_fail("p001-event-missing", "gate-p001.py", p001)

        shutil.rmtree(p001 / "evidence" / "P-001")
        shutil.copytree(ROOT / "evidence" / "P-001", p001 / "evidence" / "P-001")
        d020 = json.loads((p001 / "evidence/P-001/raw/d020-browser-e2e.json").read_text())
        d020["uiDuplicateBusinessCount"] = 3
        (p001 / "evidence/P-001/raw/d020-browser-e2e.json").write_text(json.dumps(d020))
        expect_fail("p001-ui-dup", "gate-p001.py", p001)

        shutil.rmtree(p001 / "evidence" / "P-001")
        shutil.copytree(ROOT / "evidence" / "P-001", p001 / "evidence" / "P-001")
        (p001 / "evidence/P-001/raw/it-summary.json").write_text(
            json.dumps({"tests": 7, "failures": 0, "errors": 0, "skipped": 2})
        )
        expect_fail("p001-it-skip", "gate-p001.py", p001)

        shutil.rmtree(p001 / "evidence" / "P-001")
        shutil.copytree(ROOT / "evidence" / "P-001", p001 / "evidence" / "P-001")
        ir = (p001 / "evidence/P-001/INDEPENDENT-REVIEW.md").read_text()
        ir = ir.replace("판정: **PASS**", "판정: **FAIL**")
        (p001 / "evidence/P-001/INDEPENDENT-REVIEW.md").write_text(ir)
        expect_fail("p001-ir-fail", "gate-p001.py", p001)

        shutil.rmtree(p001 / "evidence" / "P-001")
        shutil.copytree(ROOT / "evidence" / "P-001", p001 / "evidence" / "P-001")
        (p001 / "evidence/P-001/raw/video-play-status.json").unlink(missing_ok=True)
        expect_fail("p001-no-video-machine", "gate-p001.py", p001)


        # --- P-003 ---
        p003 = base / "p003"
        shutil.copytree(ROOT / "evidence" / "P-003", p003 / "evidence" / "P-003")
        expect_pass("p003-baseline", "gate-p003.py", p003)

        soak = json.loads((p003 / "evidence/P-003/raw/load-soak.json").read_text())
        soak["ac"]["durationSec"] = 60
        (p003 / "evidence/P-003/raw/load-soak.json").write_text(json.dumps(soak))
        expect_fail("p003-short-duration", "gate-p003.py", p003)

        shutil.rmtree(p003 / "evidence" / "P-003")
        shutil.copytree(ROOT / "evidence" / "P-003", p003 / "evidence" / "P-003")
        soak = json.loads((p003 / "evidence/P-003/raw/load-soak.json").read_text())
        soak["displayLatencyMs"]["p95"] = 5000
        soak["pass"] = True
        (p003 / "evidence/P-003/raw/load-soak.json").write_text(json.dumps(soak))
        expect_fail("p003-bad-p95", "gate-p003.py", p003)

        shutil.rmtree(p003 / "evidence" / "P-003")
        shutil.copytree(ROOT / "evidence" / "P-003", p003 / "evidence" / "P-003")
        for name in ("RESULTS.md", "INDEPENDENT-REVIEW.md"):
            path = p003 / "evidence/P-003" / name
            path.write_text(path.read_text().replace(Path(p003/"evidence/P-003/raw/tip-sha.txt").read_text().strip(), "0"*40))
        (p003 / "evidence/P-003/raw/tip-sha.txt").write_text("0"*40 + "\n")
        expect_fail("p003-zero-sha", "gate-p003.py", p003)

    print("GATE_FAILURE_INJECTION PASS")
    return 0


def SHA_STRIP(text: str) -> str:
    import re

    return re.sub(r"\b[0-9a-f]{40}\b", "SHA_REMOVED", text, flags=re.I)


if __name__ == "__main__":
    raise SystemExit(main())
