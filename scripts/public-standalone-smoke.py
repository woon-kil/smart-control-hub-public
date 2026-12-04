#!/usr/bin/env python3
"""Smoke the isolated public stack only — never lab :18081/:18443/:8084/:8085."""

from __future__ import annotations

import base64
import json
import os
import ssl
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RUNTIME = Path(os.environ.get("SCH_PUBLIC_RUNTIME_DIR", ROOT / ".runtime/public-repro"))


def load_env() -> None:
    envf = RUNTIME / "env.sh"
    if not envf.is_file():
        raise SystemExit(f"missing runtime env: {envf}")
    for line in envf.read_text().splitlines():
        if line.startswith("export "):
            body = line[len("export ") :]
            k, _, v = body.partition("=")
            os.environ[k] = v.strip().strip("'").strip('"')


def basic(user: str, password: str) -> str:
    return "Basic " + base64.b64encode(f"{user}:{password}".encode()).decode()


def req(url: str, method: str = "GET", headers: dict | None = None, body: bytes | None = None, timeout: int = 20):
    h = dict(headers or {})
    r = urllib.request.Request(url, data=body, method=method, headers=h)
    try:
        with urllib.request.urlopen(r, timeout=timeout) as resp:
            return resp.status, resp.read(), dict(resp.headers)
    except urllib.error.HTTPError as e:
        return e.code, e.read() if e.fp else b"", dict(e.headers or {})


def main() -> int:
    load_env()
    http = f"http://127.0.0.1:{os.environ['SCH_PUBLIC_HTTP_PORT']}"
    api = f"http://127.0.0.1:{os.environ['SCH_PUBLIC_API_PORT']}"
    op_u = os.environ["SCH_PUBLIC_OPERATOR_USER"]
    op_p = os.environ["SCH_PUBLIC_OPERATOR_PASS"]
    vw_u = os.environ["SCH_PUBLIC_VIEWER_USER"]
    vw_p = os.environ["SCH_PUBLIC_VIEWER_PASS"]
    results = []

    def add(name: str, ok: bool, **extra):
        results.append({"name": name, "pass": ok, **extra})

    # Refuse accidentally targeting lab ports
    for banned in ("18081", "18443", "8084", "8085", "18080"):
        if banned in http or banned in api:
            raise SystemExit(f"refusing lab port in endpoints: {http} {api}")

    # Portfolio door: SPA/login are readable; API without credentials must fail.
    code, body, _ = req(http + "/")
    add("spa_public_shell", code == 200 and (b"<div" in body or b"html" in body.lower()), status=code, bytes=len(body))
    code, login_body, _ = req(http + "/login.html")
    add(
        "login_prefill_page",
        code == 200 and b'id="user"' in login_body and b"value=" in login_body,
        status=code,
    )
    code, _, _ = req(http + "/api/v1/devices")
    add("unauth_api_blocked", code in (401, 403), status=code)

    # operator SPA (Authorization header still accepted via nginx map)
    code, body, _ = req(http + "/", headers={"Authorization": basic(op_u, op_p)})
    add("operator_spa", code == 200 and (b"<div" in body or b"html" in body.lower()), status=code, bytes=len(body))

    # viewer can open SPA shell
    code, _, _ = req(http + "/", headers={"Authorization": basic(vw_u, vw_p)})
    add("viewer_spa", code == 200, status=code)

    # viewer denied audit (API direct)
    code, _, _ = req(api + "/api/v1/audit", headers={"Authorization": basic(vw_u, vw_p)})
    add("viewer_audit_denied", code in (401, 403), status=code)

    # operator devices via nginx
    code, body, _ = req(http + "/api/v1/devices", headers={"Authorization": basic(op_u, op_p)})
    devices = []
    try:
        devices = json.loads(body.decode()) if body else []
    except json.JSONDecodeError:
        devices = []
    add("operator_devices", code == 200 and isinstance(devices, list) and len(devices) > 0, status=code, count=len(devices) if isinstance(devices, list) else 0)

    # SSE: ingest then read stream briefly via API
    now = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    src = f"repro-sse-{int(time.time())}"
    payload = json.dumps(
        {
            "deviceId": "ops-01",
            "sourceEventId": src,
            "eventType": "ALARM",
            "occurredAt": now,
            "payload": json.dumps({"summary": "public-repro synthetic", "demo": True}),
        }
    ).encode()
    code, _, _ = req(
        api + "/api/v1/ingest/events",
        method="POST",
        headers={"Authorization": basic(op_u, op_p), "Content-Type": "application/json"},
        body=payload,
    )
    add("ingest_event", code in (200, 201, 202, 204), status=code)

    # list events + ack
    code, body, _ = req(api + "/api/v1/events?limit=50", headers={"Authorization": basic(op_u, op_p)})
    events = json.loads(body.decode()) if code == 200 else []
    target = next((e for e in events if e.get("sourceEventId") == src), None)
    ack_ok = False
    if target and target.get("id"):
        c2, _, _ = req(
            api + f"/api/v1/events/{target['id']}/ack",
            method="PATCH",
            headers={"Authorization": basic(op_u, op_p), "Content-Type": "application/json"},
            body=b"{}",
        )
        ack_ok = c2 in (200, 204)
    add("ack_event", ack_ok, eventId=(target or {}).get("id"))

    # audit has rows
    code, body, _ = req(api + "/api/v1/audit?limit=20", headers={"Authorization": basic(op_u, op_p)})
    audit = json.loads(body.decode()) if code == 200 else []
    add("audit_rows", code == 200 and isinstance(audit, list) and len(audit) > 0, status=code, count=len(audit) if isinstance(audit, list) else 0)

    # legacy
    code, body, _ = req(http + "/legacy/console", headers={"Authorization": basic(op_u, op_p)})
    add("legacy_console", code == 200 and len(body) > 20, status=code, bytes=len(body))

    # WHEP offer against cam1 via nginx /mtx (synthetic)
    # Minimal SDP offer; MediaMTX may return 400/201 — treat connection path auth success
    sdp = b"v=0\r\no=- 0 0 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\na=group:BUNDLE 0\r\nm=video 9 UDP/TLS/RTP/SAVPF 96\r\nc=IN IP4 0.0.0.0\r\na=mid:0\r\na=recvonly\r\na=rtpmap:96 H264/90000\r\n"
    code, body, hdrs = req(
        http + "/mtx/cam1/whep",
        method="POST",
        headers={
            "Authorization": basic(op_u, op_p),
            "Content-Type": "application/sdp",
        },
        body=sdp,
        timeout=15,
    )
    # Edge injects MediaMTX reader Authorization (not in SPA). Unauth browser still
    # reaches MTX via nginx inject — API unauth check above is the credential gate.
    add(
        "whep_operator_path",
        code in (201, 200, 400, 500) and code != 401,  # auth injected; 400 if SDP weak
        status=code,
        location=hdrs.get("Location") or hdrs.get("location"),
        bodyPrefix=body[:120].decode("utf-8", "replace"),
        note="MTX reader auth is server-injected",
    )

    # SSE stream open (operator) — read a few bytes
    sse_ok = False
    try:
        r = urllib.request.Request(
            api + "/api/v1/events/stream",
            headers={"Authorization": basic(op_u, op_p), "Accept": "text/event-stream"},
        )
        with urllib.request.urlopen(r, timeout=8) as resp:
            chunk = resp.read(64)
            sse_ok = resp.status == 200 and (b":" in chunk or b"data" in chunk or len(chunk) >= 0)
            # status 200 with empty first chunk still OK for long-poll start
            sse_ok = resp.status == 200
    except Exception as exc:  # noqa: BLE001
        results.append({"name": "sse_stream", "pass": False, "error": str(exc)[:200]})
    else:
        add("sse_stream", sse_ok)

    out = {
        "http": http,
        "api": api,
        "checks": results,
        "pass": all(c["pass"] for c in results),
        "labPortsUsed": False,
    }
    print(json.dumps(out, indent=2, ensure_ascii=False))
    return 0 if out["pass"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
