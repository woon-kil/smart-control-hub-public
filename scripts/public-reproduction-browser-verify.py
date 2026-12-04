#!/usr/bin/env python3
"""Real Chromium verification against sch-public-repro (not lab)."""

from __future__ import annotations

import base64
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(
    os.environ.get(
        "SCH_PUBLIC_BROWSER_OUT",
        str(ROOT / "evidence" / "P-005-PUBLIC-REPRODUCTION-01-R1"),
    )
)
RUNTIME = Path(
    os.environ.get(
        "SCH_PUBLIC_RUNTIME_DIR",
        str(ROOT / ".runtime" / "public-repro"),
    )
)


def load_env() -> dict[str, str]:
    envf = RUNTIME / "env.sh"
    if not envf.is_file():
        raise SystemExit(f"missing runtime env: {envf}")
    env: dict[str, str] = {}
    for line in envf.read_text().splitlines():
        if not line.startswith("export "):
            continue
        body = line[len("export ") :]
        k, _, v = body.partition("=")
        env[k] = v.strip().strip("'").strip('"')
    os.environ.update(env)
    return env


def basic(user: str, password: str) -> str:
    return "Basic " + base64.b64encode(f"{user}:{password}".encode()).decode()


def api_json(method: str, url: str, user: str, password: str, body: dict | None = None):
    data = None if body is None else json.dumps(body).encode()
    headers = {"Authorization": basic(user, password)}
    if body is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, method=method, headers=headers)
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


def video_probe_js() -> str:
    return """async () => {
  const v = document.querySelector('video');
  if (!v) return { hasVideo: false };
  const stream = v.srcObject;
  let framesDecoded = null;
  let bytesReceived = null;
  let ice = null;
  let connectionState = null;
  const pcs = window.__schPcRegistry?.active
    ? Array.from(window.__schPcRegistry.active)
    : [];
  const pc = pcs[0] || null;
  if (pc) {
    connectionState = pc.connectionState;
    ice = pc.iceConnectionState;
    const stats = await pc.getStats();
    stats.forEach((r) => {
      if (r.type === 'inbound-rtp' && r.kind === 'video') {
        framesDecoded = r.framesDecoded ?? framesDecoded;
        bytesReceived = r.bytesReceived ?? bytesReceived;
      }
    });
  }
  const uiText = document.body.innerText.slice(0, 2500);
  const m = uiText.match(/디코딩\\s+(\\d+)프레임/);
  return {
    hasVideo: true,
    readyState: v.readyState,
    videoWidth: v.videoWidth,
    videoHeight: v.videoHeight,
    paused: v.paused,
    uiDecodedFrames: m ? Number(m[1]) : null,
    framesDecoded,
    bytesReceived,
    connectionState,
    iceConnectionState: ice,
    pcActive: pcs.length,
  };
}"""


def portfolio_login(page, http: str, expected_user: str) -> dict:
    page.goto(f"{http}/login.html", wait_until="domcontentloaded", timeout=90_000)
    page.wait_for_timeout(400)
    user_val = page.input_value("#user")
    pass_val = page.input_value("#pass")
    page.click("#go")
    page.wait_for_url(lambda u: "/login.html" not in u, timeout=60_000)
    page.wait_for_timeout(800)
    return {
        "prefillUser": user_val == expected_user,
        "hasPass": bool(pass_val),
        "entered": "login.html" not in page.url,
        "url": page.url,
    }


def main() -> int:
    env = load_env()
    http = f"http://127.0.0.1:{env['SCH_PUBLIC_HTTP_PORT']}"
    api = f"http://127.0.0.1:{env['SCH_PUBLIC_API_PORT']}"
    op_u = env["SCH_PUBLIC_OPERATOR_USER"]
    op_p = env["SCH_PUBLIC_OPERATOR_PASS"]
    vw_u = env["SCH_PUBLIC_VIEWER_USER"]
    vw_p = env["SCH_PUBLIC_VIEWER_PASS"]

    for banned in ("18081", "18443", "8084", "8085", "18080"):
        if banned in (env.get("SCH_PUBLIC_HTTP_PORT"), env.get("SCH_PUBLIC_API_PORT")):
            raise SystemExit(f"refusing lab port: {banned}")

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "raw").mkdir(exist_ok=True)

    browser_smoke: dict = {"pass": False, "checks": []}
    sse_ack: dict = {"pass": False}
    webrtc: dict = {"pass": False, "ffmpegSeparate": True}

    def add(name: str, ok: bool, **extra):
        browser_smoke["checks"].append({"name": name, "pass": bool(ok), **extra})

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        page = ctx.new_page()

        # --- Portfolio login (prefill + session) ---
        login_meta = portfolio_login(page, http, op_u)
        add(
            "login_prefill",
            bool(login_meta["prefillUser"] and login_meta["hasPass"]),
            **login_meta,
        )
        add("login_enter", bool(login_meta["entered"]), url=login_meta["url"])

        # --- Console DOM ---
        page.goto(f"{http}/", wait_until="domcontentloaded", timeout=90_000)
        page.wait_for_timeout(2000)
        # Prefer devices page for countable list
        page.goto(f"{http}/devices", wait_until="domcontentloaded", timeout=90_000)
        page.wait_for_timeout(2500)
        # count device rows
        rows = page.locator("table tbody tr, .list li, [data-device-key], .device-row")
        # fallback: text ops-
        body = page.inner_text("body")
        ops_count = len(re.findall(r"\bops-\d{2}\b", body))
        row_count = rows.count()
        devices_ok = max(row_count, ops_count) >= 40  # seed 50; allow some UI virtualization
        add(
            "browser_dom_devices",
            devices_ok and ("ops-01" in body or row_count >= 40),
            rowCount=row_count,
            opsMentions=ops_count,
            sample=body[:300],
        )
        page.screenshot(path=str(OUT / "browser-console.png"), full_page=True)

        # Map + select
        page.goto(f"{http}/map", wait_until="domcontentloaded", timeout=90_000)
        page.wait_for_timeout(2500)
        map_ok = page.locator("canvas, .ol-viewport, .map").count() > 0 or "OpenStreetMap" in page.content() or page.locator(".list").count() > 0
        if page.locator('input[aria-label="장비 검색"]').count():
            page.fill('input[aria-label="장비 검색"]', "ops-01")
            if page.locator('button:has-text("검색")').count():
                page.click('button:has-text("검색")')
            page.wait_for_timeout(500)
            if page.locator(".list li").count():
                page.locator(".list li").first.click()
                page.wait_for_timeout(800)
        add("browser_map_select", map_ok, mapOk=map_ok)

        # SSE: ingest then wait for UI
        src = f"repro-r1-sse-{int(time.time())}"
        now = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        code, _ = api_json(
            "POST",
            f"{api}/api/v1/ingest/events",
            op_u,
            op_p,
            {
                "deviceId": "ops-01",
                "sourceEventId": src,
                "eventType": "ALARM",
                "occurredAt": now,
                "payload": json.dumps({"summary": "public-r1 browser sse", "demo": True}),
            },
        )
        page.goto(f"{http}/alarms", wait_until="domcontentloaded", timeout=90_000)
        page.wait_for_timeout(2000)
        # also open console feed if alarms route differs
        if src not in page.inner_text("body"):
            page.goto(f"{http}/", wait_until="domcontentloaded", timeout=90_000)
            page.wait_for_timeout(2500)
        # poll up to 20s for source id in DOM (SSE or list refresh)
        seen = False
        for _ in range(20):
            txt = page.inner_text("body")
            if src in txt or "public-r1 browser sse" in txt:
                seen = True
                break
            page.wait_for_timeout(1000)
        code_e, events = api_json("GET", f"{api}/api/v1/events?limit=50", op_u, op_p)
        target = None
        if isinstance(events, list):
            target = next((e for e in events if e.get("sourceEventId") == src), None)
        if target and not seen:
            page.goto(f"{http}/alarms", wait_until="domcontentloaded", timeout=60_000)
            page.wait_for_timeout(2000)
            page.goto(f"{http}/", wait_until="domcontentloaded", timeout=60_000)
            page.wait_for_timeout(2500)
            body_txt = page.inner_text("body")
            seen = str(target.get("id")) in body_txt or src in body_txt or "public-r1 browser sse" in body_txt
        add(
            "browser_sse_event",
            bool(seen and code in (200, 201, 202) and target),
            ingestStatus=code,
            sourceEventId=src,
            eventId=(target or {}).get("id"),
            seenInDom=seen,
        )

        # ACK + audit
        ack_ok = False
        audit_ok = False
        if target and target.get("id"):
            c2, _ = api_json("PATCH", f"{api}/api/v1/events/{target['id']}/ack", op_u, op_p, {})
            ack_ok = c2 in (200, 204)
            page.goto(f"{http}/audit", wait_until="domcontentloaded", timeout=90_000)
            page.wait_for_timeout(2000)
            audit_txt = page.inner_text("body")
            audit_ok = page.locator("table, .audit, tr").count() > 0 and len(audit_txt) > 80
            # API audit non-empty
            c3, audit = api_json("GET", f"{api}/api/v1/audit?limit=30", op_u, op_p)
            audit_ok = audit_ok and c3 == 200 and isinstance(audit, list) and len(audit) > 0
        add("browser_ack_audit", ack_ok and audit_ok, ack=ack_ok, auditUi=audit_ok)
        sse_ack = {
            "pass": bool(
                any(c["name"] == "browser_sse_event" and c["pass"] for c in browser_smoke["checks"])
                and ack_ok
                and audit_ok
            ),
            "sourceEventId": src,
            "eventId": (target or {}).get("id"),
            "ack": ack_ok,
            "audit": audit_ok,
        }

        # Legacy
        page.goto(f"{http}/legacy/console", wait_until="domcontentloaded", timeout=90_000)
        page.wait_for_timeout(1500)
        leg = page.inner_text("body")
        add("browser_legacy_render", len(leg) > 40 and ("legacy" in leg.lower() or "console" in leg.lower() or "event" in leg.lower() or len(page.query_selector_all("*")) > 5), bytes=len(leg))

        # Logout returns to login (button path preferred)
        page.goto(f"{http}/", wait_until="domcontentloaded", timeout=60_000)
        page.wait_for_timeout(800)
        logout_btn = page.locator("button.logout")
        if logout_btn.count():
            logout_btn.first.click()
            page.wait_for_timeout(1500)
            add("logout_to_login", "login.html" in page.url, url=page.url, via="button")
        else:
            page.evaluate(
                """() => {
                  try { sessionStorage.removeItem('sch_p005_demo_basic'); } catch (e) {}
                  try { document.cookie = 'sch_p005_basic=; Path=/; Max-Age=0; SameSite=Strict'; } catch (e) {}
                }"""
            )
            page.goto(f"{http}/", wait_until="domcontentloaded", timeout=30_000)
            page.wait_for_timeout(1000)
            add("logout_to_login", "login.html" in page.url, url=page.url, via="sessionAndCookieClear")

        # Viewer blocked on audit (API path — no ops credentials)
        ctx.close()
        c_v, _ = api_json("GET", f"{api}/api/v1/audit", vw_u, vw_p)
        add("viewer_audit_blocked", c_v in (401, 403), apiStatus=c_v)

        # --- WebRTC on device detail ops-01 / cam1 ---
        ctx2 = browser.new_context(viewport={"width": 1440, "height": 900})
        page = ctx2.new_page()
        portfolio_login(page, http, op_u)
        # Capture WHEP responses
        whep_meta: dict = {"requests": []}

        def on_response(resp):
            try:
                u = resp.url
                if "/whep" in u or "/mtx/" in u:
                    whep_meta["requests"].append(
                        {"url": u, "status": resp.status, "ok": resp.ok}
                    )
            except Exception:
                pass

        page.on("response", on_response)
        page.goto(f"{http}/devices/ops-01", wait_until="domcontentloaded", timeout=90_000)
        page.wait_for_timeout(3000)
        # wait for playing / frames (poll up to ~20s)
        probe1 = page.evaluate(video_probe_js())
        for _ in range(10):
            page.wait_for_timeout(2000)
            mid = page.evaluate(video_probe_js())
            f = mid.get("framesDecoded")
            ui = mid.get("uiDecodedFrames")
            if (isinstance(f, int) and f > 0) or (isinstance(ui, int) and ui > 0) or mid.get("iceConnectionState") in (
                "connected",
                "completed",
            ):
                break
        probe2 = page.evaluate(video_probe_js())
        page.screenshot(path=str(OUT / "browser-video.png"), full_page=True)

        # Prefer getStats framesDecoded; fallback UI counter
        f1 = probe1.get("framesDecoded")
        f2 = probe2.get("framesDecoded")
        ui1 = probe1.get("uiDecodedFrames")
        ui2 = probe2.get("uiDecodedFrames")
        increased = False
        if isinstance(f1, int) and isinstance(f2, int):
            increased = f2 > f1 and f2 > 0
        elif isinstance(ui1, int) and isinstance(ui2, int):
            increased = ui2 > ui1 and ui2 > 0

        whep_ok = any(r.get("status") in (201, 200) for r in whep_meta["requests"])
        ice_ok = probe2.get("iceConnectionState") in ("connected", "completed") or probe2.get(
            "connectionState"
        ) in ("connected",)
        dim_ok = (probe2.get("videoWidth") or 0) > 0 and (probe2.get("videoHeight") or 0) > 0
        ready_ok = (probe2.get("readyState") or 0) >= 2

        # close / leave page — resource release
        before_pc = page.evaluate("() => window.__schPcRegistry ? {active: window.__schPcRegistry.active.size, opened: window.__schPcRegistry.opened, closed: window.__schPcRegistry.closed} : null")
        page.goto(f"{http}/devices", wait_until="domcontentloaded", timeout=60_000)
        page.wait_for_timeout(1000)
        after_pc = page.evaluate("() => window.__schPcRegistry ? {active: window.__schPcRegistry.active.size, opened: window.__schPcRegistry.opened, closed: window.__schPcRegistry.closed} : null")

        webrtc = {
            "pass": bool(whep_ok and increased and (ice_ok or (dim_ok and ready_ok))),
            "whepHttpOk": whep_ok,
            "whepRequests": whep_meta["requests"][:10],
            "probe1": probe1,
            "probe2": probe2,
            "framesDecodedIncreased": increased,
            "iceOk": ice_ok,
            "videoDimensionsOk": dim_ok,
            "readyStateOk": ready_ok,
            "pcBeforeNav": before_pc,
            "pcAfterNav": after_pc,
            "resourceReleased": bool(
                after_pc is None
                or (after_pc.get("active", 1) == 0)
                or (after_pc.get("closed", 0) >= 1)
            ),
            "note": "FFmpeg decode is recorded separately; this object is browser WebRTC only.",
            "ffmpegSeparate": True,
            "labPortsUsed": False,
            "httpBase": http,
        }
        add(
            "browser_webrtc_decode",
            webrtc["pass"],
            increased=increased,
            whepHttpOk=whep_ok,
            iceOk=ice_ok,
        )
        ctx2.close()
        browser.close()

    browser_smoke["pass"] = all(c["pass"] for c in browser_smoke["checks"])
    browser_smoke["checkedAt"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    browser_smoke["http"] = http
    browser_smoke["labPortsUsed"] = False

    (OUT / "browser-smoke.json").write_text(json.dumps(browser_smoke, indent=2, ensure_ascii=False) + "\n")
    (OUT / "browser-sse-ack-audit.json").write_text(json.dumps(sse_ack, indent=2, ensure_ascii=False) + "\n")
    (OUT / "browser-webrtc-decode.json").write_text(json.dumps(webrtc, indent=2, ensure_ascii=False) + "\n")
    print(json.dumps({"browserSmoke": browser_smoke["pass"], "sseAck": sse_ack["pass"], "webrtc": webrtc["pass"]}, indent=2))
    return 0 if browser_smoke["pass"] and webrtc["pass"] and sse_ack["pass"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
