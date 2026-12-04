#!/usr/bin/env python3
"""Seed isolated P-005 demo DB via REAL API — 50 ops devices + reproducible alarms.

Does not touch sch_poc02. Requires demo API (default :8084).
Counts are computed from API responses (no fake hard-coded totals in UI).
"""
from __future__ import annotations

import base64
import json
import os
import urllib.error
import urllib.request
from datetime import datetime, timezone

API = os.environ.get("P005_DEMO_API", "http://127.0.0.1:8084").rstrip("/")
USER = os.environ.get("P001_API_USER", "operator")
PASS = os.environ.get("P001_API_PASS", "operator")
LAT0, LON0 = 37.5665, 126.9780

# Business-oriented names (Seoul industrial park fiction — demo only)
SITE_NAMES = [
    "1공장 정문",
    "1공장 조립라인 A",
    "1공장 조립라인 B",
    "2공장 입구",
    "2공장 포장구역",
    "물류창고 동측",
    "물류창고 서측",
    "변전실 복도",
    "옥외 주차북",
    "옥외 주차남",
]


def auth() -> str:
    return "Basic " + base64.b64encode(f"{USER}:{PASS}".encode()).decode()


def request(method: str, path: str, body: dict | None = None) -> tuple[int, object | None]:
    data = None if body is None else json.dumps(body).encode()
    headers = {"Authorization": auth()}
    if body is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(f"{API}{path}", data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            raw = resp.read().decode()
            return resp.status, json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        raw = e.read().decode() if e.fp else ""
        try:
            parsed = json.loads(raw) if raw else None
        except json.JSONDecodeError:
            parsed = raw
        return e.code, parsed


def main() -> int:
    created = 0
    skipped = 0
    for i in range(50):
        row, col = divmod(i, 10)
        lat = LAT0 + (row - 2) * 0.012 + (i % 3) * 0.001
        lon = LON0 + (col - 4) * 0.014 + (i % 5) * 0.0007
        site = SITE_NAMES[i % len(SITE_NAMES)]
        key = f"ops-{i:02d}"
        # Hero 9: distinct cam1–cam9. every 7th: 미설정. else shared cam1 (UI labels 공유).
        hero_streams = {
            "ops-01": "cam1",
            "ops-05": "cam2",
            "ops-15": "cam3",
            "ops-25": "cam4",
            "ops-02": "cam5",
            "ops-03": "cam6",
            "ops-04": "cam7",
            "ops-06": "cam8",
            "ops-08": "cam9",
        }
        hero_names = {
            "ops-01": "1공장 조립라인 A · CAM-01 · 정상(시연)",
            "ops-05": "물류창고 동측 · CAM-05 · 침입(시연)",
            "ops-15": "2공장 포장구역 · CAM-15 · 연기(시연)",
            "ops-25": "변전실 복도 · CAM-25 · 비상문(시연)",
        }
        if key in hero_streams:
            stream = hero_streams[key]
        elif i % 7 == 0:
            stream = ""
        else:
            stream = "cam1"
        body = {
            "deviceKey": key,
            "name": hero_names.get(key, f"{site} · CAM-{i:02d}"),
            "streamPath": stream,
            "latitude": None if i == 0 else round(lat, 6),
            "longitude": None if i == 0 else round(lon, 6),
        }
        code, _ = request("POST", "/api/v1/devices", body)
        if code in (200, 201):
            created += 1
        elif code == 409:
            skipped += 1
        else:
            raise SystemExit(f"create ops-{i:02d} failed HTTP {code}")

        if i in (5, 15, 25):
            request("PATCH", f"/api/v1/devices/ops-{i:02d}/status", {"status": "ALARM"})

    # Reproducible alarm scenario (3 unacked + 1 already for ACK flow after seed)
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    # Copy must match device site names + lavfi burn-in (F-043). Simulation only.
    alarm_specs = [
        ("ops-05", "demo-alarm-intrusion-01", "침입 감지 — 물류창고 동측 (시연 시뮬레이션)"),
        ("ops-15", "demo-alarm-smoke-01", "연기 감지 — 2공장 포장구역 (시연 시뮬레이션)"),
        ("ops-25", "demo-alarm-door-01", "비상문 개방 — 변전실 복도 (시연 시뮬레이션)"),
        ("ops-01", "demo-alarm-acked-01", "과거 확인 완료 샘플 — 조립라인 A"),
    ]
    ingested = 0
    for device_id, source_id, payload in alarm_specs:
        code, _ = request(
            "POST",
            "/api/v1/ingest/events",
            {
                "deviceId": device_id,
                "sourceEventId": source_id,
                "eventType": "ALARM",
                "occurredAt": now,
                "payload": json.dumps({"summary": payload, "demo": True}, ensure_ascii=False),
            },
        )
        if code in (200, 201, 202, 204):
            ingested += 1
        elif code == 409:
            ingested += 0
        else:
            # ingest may return 200 with body
            if code >= 400:
                raise SystemExit(f"ingest {source_id} failed HTTP {code}")

    # ACK the sample that should show as 확인 완료
    code, events = request("GET", "/api/v1/events?limit=50")
    if code != 200 or not isinstance(events, list):
        raise SystemExit(f"list events failed HTTP {code}")
    for ev in events:
        if ev.get("sourceEventId") == "demo-alarm-acked-01" and not ev.get("ackedAt"):
            eid = ev.get("id")
            request("PATCH", f"/api/v1/events/{eid}/ack", {})

    code, devices = request("GET", "/api/v1/devices")
    code2, events2 = request("GET", "/api/v1/events?limit=200")
    devices = devices if isinstance(devices, list) else []
    events2 = events2 if isinstance(events2, list) else []
    with_coords = sum(
        1
        for d in devices
        if d.get("hasCoordinates")
        or (d.get("latitude") is not None and d.get("longitude") is not None)
    )
    unacked = sum(1 for e in events2 if not e.get("ackedAt"))
    summary = {
        "api": API,
        "devicesTotal": len(devices),
        "devicesCreatedThisRun": created,
        "devicesSkippedConflict": skipped,
        "withCoordinates": with_coords,
        "withoutCoordinates": len(devices) - with_coords,
        "streamConfigured": sum(1 for d in devices if (d.get("streamPath") or "").strip()),
        "eventsSample": len(events2),
        "unackedSample": unacked,
        "alarmsIngestedAttempt": len(alarm_specs),
        "alarmsIngestOk": ingested,
    }
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
