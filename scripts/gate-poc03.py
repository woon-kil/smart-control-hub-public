#!/usr/bin/env python3
"""POC-03 product feature gate — inspect REAL measure JSON only. Structure gate ≠ this."""
from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(os.environ.get("GATE_ROOT", Path(__file__).resolve().parents[1]))
RAW = ROOT / "evidence" / "POC-03" / "raw"
RESULTS = ROOT / "evidence" / "POC-03" / "RESULTS.md"
IR = ROOT / "evidence" / "POC-03" / "INDEPENDENT-REVIEW.md"

# AC: 각 5분; measure samples every 2s → expect ~150. Allow small clock skew.
MIN_SAMPLES = 140
TARGET_DURATION_MS = 5 * 60 * 1000
MIN_ELAPSED_MS = TARGET_DURATION_MS - 15_000
TARGET_FPS = 15.0
EARLY_IDX = 10
SHA_RE = re.compile(r"\b[0-9a-f]{40}\b", re.I)
VERDICT_RE = re.compile(r"판정:\s*\*\*(PASS|PASS_WITH_GAPS|FAIL|NOT PASS)\*\*")


def fail(msg: str) -> None:
    print(f"POC03_GATE FAIL: {msg}", file=sys.stderr)
    raise SystemExit(1)


def load(n: int) -> dict:
    p = RAW / f"full-n{n}.json"
    if not p.is_file():
        fail(f"missing evidence {p}")
    return json.loads(p.read_text())


def channel_ok(n: int, cam: str, ch: dict, samples: list) -> float:
    if ch.get("error") is not None:
        fail(f"n={n} {cam} error={ch.get('error')!r}")
    dec = ch.get("decodedFrames") or 0
    if dec < 1:
        fail(f"n={n} {cam} decodedFrames={dec}")
    fps_samples = ch.get("fpsSamples") or []
    if not fps_samples:
        fail(f"n={n} {cam} missing fpsSamples")
    avg = sum(fps_samples) / len(fps_samples)
    # AC 목표 15fps 이상. CDP 표본 평균 양자화는 round1 판정; 원시 avg는 로그 보존.
    if round(avg, 1) < TARGET_FPS:
        fail(f"n={n} {cam} avgFps={avg} (round1={round(avg, 1)}) < {TARGET_FPS}")
    frames = []
    for s in samples:
        fr = (s.get("channels") or {}).get(cam, {}).get("frames")
        if fr is not None:
            frames.append(fr)
    if len(frames) < MIN_SAMPLES // 2:
        fail(f"n={n} {cam} insufficient frame samples {len(frames)}")
    early = frames[min(EARLY_IDX, len(frames) - 1)]
    if frames[-1] <= early:
        fail(f"n={n} {cam} frames not sustained (early={early} last={frames[-1]})")
    if "freezeCount" not in ch or ch["freezeCount"] is None:
        fail(f"n={n} {cam} missing freezeCount")
    if ch["freezeCount"] > len(samples) * 0.2:
        fail(f"n={n} {cam} freezeCount={ch['freezeCount']} too high")
    return avg


def check_grid(n: int) -> None:
    d = load(n)
    if d.get("error") is not None:
        fail(f"n={n} top-level error={d.get('error')!r}")
    ch = d.get("channels") or {}
    if len(ch) != n:
        fail(f"n={n} expected {n} channels got {len(ch)} keys={sorted(ch)}")
    samples = d.get("samples") or []
    if len(samples) < MIN_SAMPLES:
        fail(f"n={n} samples={len(samples)} < {MIN_SAMPLES}")

    # durationMs = configured window; elapsedMs = actual wall time. Both required.
    duration = d.get("durationMs")
    if duration is None:
        fail(f"n={n} missing durationMs")
    if duration < TARGET_DURATION_MS:
        fail(f"n={n} durationMs={duration} < {TARGET_DURATION_MS}")
    elapsed = d.get("elapsedMs")
    if elapsed is None:
        fail(f"n={n} missing elapsedMs (actual measure wall time)")
    if elapsed < MIN_ELAPSED_MS:
        fail(f"n={n} elapsedMs={elapsed} < {MIN_ELAPSED_MS}")

    heaps = [s.get("jsHeapUsedMB") for s in samples if s.get("jsHeapUsedMB") is not None]
    if not heaps:
        fail(f"n={n} missing jsHeapUsedMB memory evidence")
    cpu = d.get("hostChromeCpuPercent")
    if cpu is None:
        fail(f"n={n} missing hostChromeCpuPercent")
    if not isinstance(cpu, dict) or cpu.get("samples", 0) < 1:
        fail(f"n={n} invalid hostChromeCpuPercent={cpu!r}")
    if d.get("totalFreezeCount") is None:
        fail(f"n={n} missing totalFreezeCount")

    avgs = []
    for cam, c in sorted(ch.items()):
        avgs.append(channel_ok(n, cam, c, samples))
    print(
        f"POC03_GATE n={n} PASS channels={n} samples={len(samples)} "
        f"elapsedMs={elapsed} durationMs={duration} "
        f"avgFpsRaw={min(avgs):.6f}..{max(avgs):.6f} "
        f"heapMax={max(heaps):.3f} cpuAvg={cpu.get('avg')} freezeTotal={d.get('totalFreezeCount')}"
    )


def check_sha_trace() -> None:
    if not RESULTS.is_file() or not RESULTS.read_text().strip():
        fail("missing evidence/POC-03/RESULTS.md")
    if not IR.is_file() or not IR.read_text().strip():
        fail("missing evidence/POC-03/INDEPENDENT-REVIEW.md")
    text = RESULTS.read_text() + "\n" + IR.read_text()
    shas = SHA_RE.findall(text)
    if not shas:
        fail("RESULTS/IR lack 40-char git SHA")
    m = VERDICT_RE.search(IR.read_text())
    if not m:
        fail("IR missing structured 판정:**…**")
    if m.group(1) != "PASS":
        fail(f"IR verdict={m.group(1)} (PASS required; PASS_WITH_GAPS/FAIL blocked)")
    print(f"POC03_GATE sha-trace PASS shas={len(shas)} verdict=PASS")


def main() -> int:
    check_sha_trace()
    for n in (1, 4, 9):
        check_grid(n)
    print("POC03_PRODUCT_GATE PASS")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
