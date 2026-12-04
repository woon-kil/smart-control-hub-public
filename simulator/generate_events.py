#!/usr/bin/env python3
"""Generate N ingest events against POC-02 API (REAL HTTP)."""
from __future__ import annotations

import argparse
import json
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone


def post(base: str, n: int, device: str) -> int:
    body = {
        "deviceId": device,
        "sourceEventId": f"src-{n}",
        "eventType": "ALARM",
        "occurredAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "payload": json.dumps({"n": n}),
    }
    req = urllib.request.Request(
        base.rstrip("/") + "/api/v1/ingest/events",
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return resp.status
    except urllib.error.HTTPError as e:
        return e.code


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("--base", default="http://127.0.0.1:8082")
    p.add_argument("--count", type=int, default=100)
    p.add_argument("--start", type=int, default=1)
    p.add_argument("--delay-ms", type=int, default=50)
    p.add_argument("--device", default="cam-1")
    args = p.parse_args()
    ok = 0
    for i in range(args.start, args.start + args.count):
        code = post(args.base, i, args.device)
        print(f"n={i} http={code}")
        ok += 1 if code in (200, 201) else 0
        time.sleep(args.delay_ms / 1000.0)
    print(f"ok={ok}/{args.count}")
    return 0 if ok == args.count else 1


if __name__ == "__main__":
    raise SystemExit(main())
