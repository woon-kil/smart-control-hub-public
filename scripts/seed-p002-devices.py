#!/usr/bin/env python3
"""Seed 50 geo devices for P-002 (REAL API + PostgreSQL)."""
from __future__ import annotations

import base64
import json
import math
import os
import urllib.error
import urllib.request

API = os.environ.get("P001_API_BASE", "http://127.0.0.1:8082").rstrip("/")
USER = os.environ.get("P001_API_USER", "operator")
PASS = os.environ.get("P001_API_PASS", "operator")
# Seoul vicinity grid
LAT0, LON0 = 37.5665, 126.9780


def auth() -> str:
    return "Basic " + base64.b64encode(f"{USER}:{PASS}".encode()).decode()


def post(path: str, body: dict) -> int:
    data = json.dumps(body).encode()
    req = urllib.request.Request(
        f"{API}{path}",
        data=data,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "Authorization": auth(),
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            return resp.status
    except urllib.error.HTTPError as e:
        return e.code


def main() -> int:
    created = 0
    for i in range(50):
        row, col = divmod(i, 10)
        lat = LAT0 + (row - 2) * 0.012 + (i % 3) * 0.001
        lon = LON0 + (col - 4) * 0.014 + (i % 5) * 0.0007
        # device 0: no coordinates (미등록) — must not plot
        body = {
            "deviceKey": f"map-{i:02d}",
            "name": f"MapCam {i:02d}",
            "streamPath": "cam1" if i % 7 != 0 else "",
            "latitude": None if i == 0 else round(lat, 6),
            "longitude": None if i == 0 else round(lon, 6),
        }
        code = post("/api/v1/devices", body)
        if code in (200, 201, 409):
            created += 1 if code != 409 else 0
        else:
            raise SystemExit(f"create map-{i:02d} failed HTTP {code}")
        if i in (5, 15, 25):
            # alarm-looking status for color demo
            req = urllib.request.Request(
                f"{API}/api/v1/devices/map-{i:02d}/status",
                data=json.dumps({"status": "ALARM"}).encode(),
                method="PATCH",
                headers={
                    "Content-Type": "application/json",
                    "Authorization": auth(),
                },
            )
            with urllib.request.urlopen(req, timeout=15):
                pass
    print(json.dumps({"seeded": 50, "created": created, "center": [LAT0, LON0]}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
