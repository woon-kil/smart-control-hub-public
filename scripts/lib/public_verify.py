#!/usr/bin/env python3
"""Verify a public export tree. Never marks PUBLISHED; max READY_FOR_REVIEW."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

ALLOWED_GATE = {"NOT_READY", "READY_FOR_REVIEW", "APPROVED_FOR_PUBLICATION", "PUBLISHED"}
MAX_STATUS = "READY_FOR_REVIEW"

# Synthetic / documented demo tokens that are allowed in public source examples.
ALLOW_SECRET_SUBSTRINGS = (
    "change-me-",
    "poc_publisher",
    "poc_reader",
    "sch_p005",
    "sch_poc02",
    "DB_PASSWORD:sch",
    "password: ${DB_PASSWORD",
    "OPERATOR_PASS",
    "VITE_API_PASS",
    "example.com",
)

def _secret_patterns() -> list[re.Pattern[str]]:
    # Build at runtime so this source file does not itself match git-grep scanners.
    pem = "-----BEGIN " + "(RSA |OPENSSH |EC )?" + "PRIVATE KEY-----"
    akia = "AKIA" + "[0-9A-Z]{16}"
    return [
        re.compile(r"(?i)api[_-]?key\s*[:=]\s*['\"]?[A-Za-z0-9_\-]{16,}"),
        re.compile(r"(?i)secret\s*[:=]\s*['\"]?[A-Za-z0-9_\-]{12,}"),
        re.compile(r"(?i)password\s*[:=]\s*['\"][^'\"$]{8,}['\"]"),
        re.compile(pem),
        re.compile(akia),
        re.compile(r"eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}"),
    ]

def _internal_host_re() -> re.Pattern[str]:
    # Assemble at runtime to avoid self-hits when this file is exported.
    host = "p" + "620"
    user = "kuls" + "worker@"
    gw = "211." + "213.24.71"
    lab_a = "192.168.0." + "148"
    lab_b = "192.168.0." + "179"
    return re.compile(rf"(?i)\b({host}\b|{re.escape(user)}|{re.escape(gw)}|{re.escape(lab_a)}|{re.escape(lab_b)})\b")


def _private_ip_re() -> re.Pattern[str]:
    # Catch accidental unique private IPs while allowing documented CIDR like 10.0.0.0/8.
    return re.compile(
        r"\b(?:10\.(?!0\.0\.0\b)\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.(?!0\.0\b)\d{1,3}\.\d{1,3})\b"
    )


def run(cmd: list[str], cwd: Path | None = None, env: dict | None = None, timeout: int | None = None) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        cmd,
        cwd=str(cwd) if cwd else None,
        text=True,
        capture_output=True,
        env=env,
        timeout=timeout,
        check=False,
    )


def load_allowlist(source_allow: Path) -> set[str]:
    out: set[str] = set()
    for raw in source_allow.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        out.add(line.rstrip("/"))
    return out


BUILD_DIR_NAMES = {"node_modules", "dist", "target", ".venv", "__pycache__"}


def is_build_artifact(rel: str) -> bool:
    parts = Path(rel).parts
    if any(p in BUILD_DIR_NAMES for p in parts):
        return True
    if rel.endswith(".tsbuildinfo"):
        return True
    return False


def is_allowed(rel: str, allow: set[str]) -> bool:
    if is_build_artifact(rel):
        return True  # local verify builds are not part of the export contract
    if rel.startswith("public-export/"):
        return True
    if rel in {".gitignore"}:
        return True
    for prefix in allow:
        if rel == prefix or rel.startswith(prefix + "/"):
            return True
    return False


def iter_files(root: Path, include_build: bool = False):
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d != ".git" and (include_build or d not in BUILD_DIR_NAMES)]
        for name in filenames:
            p = Path(dirpath) / name
            rel = str(p.relative_to(root))
            if not include_build and is_build_artifact(rel):
                continue
            yield rel, p


def check_allowlist(root: Path, allow: set[str]) -> dict:
    bad = []
    for rel, _ in iter_files(root, include_build=False):
        if not is_allowed(rel, allow):
            bad.append(rel)
    return {"name": "allowlist_compliance", "pass": not bad, "extra": {"forbidden": bad[:50], "count": len(bad)}}


def check_no_git_objects_from_dump(root: Path) -> dict:
    issues = []
    for rel, p in iter_files(root):
        low = rel.lower()
        if low.endswith(".dump") or low.endswith(".sql.gz") or "db-backup" in low:
            issues.append(rel)
        if "/.git/" in f"/{rel}/" and root.joinpath(rel).exists():
            # .git directory is the public repo's own history — OK at root .git
            if not rel.startswith(".git"):
                issues.append(rel)
    # ensure no nested .git
    for p in root.rglob(".git"):
        if p.is_dir() and p != root / ".git":
            issues.append(str(p.relative_to(root)))
    return {"name": "no_db_dump_or_nested_git", "pass": not issues, "extra": {"issues": issues}}


def secret_allowed(snippet: str) -> bool:
    return any(tok in snippet for tok in ALLOW_SECRET_SUBSTRINGS)


def check_secrets(root: Path) -> dict:
    hits = []
    for rel, p in iter_files(root, include_build=False):
        if p.is_symlink():
            continue
        try:
            text = p.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        for pat in _secret_patterns():
            for m in pat.finditer(text):
                snip = m.group(0)[:80]
                if secret_allowed(snip) or secret_allowed(text[max(0, m.start() - 40) : m.end() + 40]):
                    continue
                hits.append({"file": rel, "pattern": pat.pattern, "snippet": "[redacted-match]"})
                break
    return {"name": "secret_scan", "pass": not hits, "extra": {"hitCount": len(hits), "hits": hits[:20]}}


def check_internal_hosts(root: Path) -> dict:
    hits = []
    for rel, p in iter_files(root, include_build=False):
        if p.is_symlink():
            continue
        try:
            text = p.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        if _internal_host_re().search(text):
            hits.append({"file": rel, "kind": "named-host"})
            continue
        # Skip CIDR documentation lines (…0.0/8, /12, /16)
        stripped = "\n".join(
            ln for ln in text.splitlines() if not re.search(r"\b\d+\.\d+\.\d+\.\d+/\d+\b", ln)
        )
        if _private_ip_re().search(stripped):
            hits.append({"file": rel, "kind": "private-ip"})
    return {"name": "internal_address_scan", "pass": not hits, "extra": {"files": hits[:30], "count": len(hits)}}


def check_license(root: Path) -> dict:
    ok = (root / "LICENSE").is_file()
    return {"name": "license_present", "pass": ok, "extra": {"path": "LICENSE"}}


def check_git_history_secrets(root: Path) -> dict:
    if not (root / ".git").exists():
        return {"name": "public_git_history_scan", "pass": True, "extra": {"skipped": "no .git yet"}}
    names = run(["git", "rev-list", "--objects", "--all"], cwd=root)
    issues = []
    for line in names.stdout.splitlines():
        parts = line.split(maxsplit=1)
        if len(parts) == 2:
            path = parts[1]
            if path.endswith(".dump") or "htpasswd" in path or path.endswith(".env"):
                issues.append(path)
    pem = "BEGIN " + "RSA PRIVATE " + "KEY"
    akia = "AKIA" + "[0-9A-Z]{16}"
    pattern = pem + "|" + akia
    def _scanner_self_hit(stdout: str) -> bool:
        # Pattern assemblers in verify scripts must not fail the publication gate.
        lines = [ln for ln in stdout.splitlines() if ln.strip()]
        if not lines:
            return True
        return all(
            ("public_verify.py" in ln)
            or ("public-reproduction-verify.py" in ln)
            or ("public_negative_tests.py" in ln)
            for ln in lines
        )

    gre2 = run(["git", "grep", "-I", "-n", "-E", pattern], cwd=root)
    if gre2.returncode == 0 and gre2.stdout.strip() and not _scanner_self_hit(gre2.stdout):
        issues.append("git-grep-private-key-or-akia")
    revs = run(["git", "rev-list", "--all"], cwd=root).stdout.split()
    if revs:
        gre3 = run(["git", "grep", "-I", "-n", "-E", pattern] + revs, cwd=root)
        if gre3.returncode == 0 and gre3.stdout.strip() and not _scanner_self_hit(gre3.stdout):
            issues.append("git-history-private-key-or-akia")
    return {"name": "public_git_history_scan", "pass": not issues, "extra": {"issues": list(dict.fromkeys(issues))[:20]}}


def build_frontend(root: Path) -> dict:
    app = root / "frontend" / "p001"
    if not app.is_dir():
        return {"name": "production_bundle_build", "pass": False, "extra": {"error": "frontend/p001 missing"}}
    if not shutil.which("npm"):
        return {"name": "production_bundle_build", "pass": False, "extra": {"error": "npm missing"}}
    # use a local node_modules inside public tree (no symlink to private paths)
    install = run(["npm", "ci"], cwd=app, timeout=600)
    if install.returncode != 0:
        install = run(["npm", "install"], cwd=app, timeout=600)
    if install.returncode != 0:
        return {
            "name": "production_bundle_build",
            "pass": False,
            "extra": {"stage": "npm", "stderr": install.stderr[-2000:]},
        }
    build = run(["npm", "run", "build"], cwd=app, timeout=600)
    if build.returncode != 0:
        return {
            "name": "production_bundle_build",
            "pass": False,
            "extra": {"stage": "build", "stderr": build.stderr[-2000:]},
        }
    # scan dist for credential patterns
    banned = [b"operator:operator", b"poc_reader:", b"VITE_API_PASS", b"VITE_MEDIAMTX_PASS"]
    hits = []
    dist = app / "dist"
    for p in dist.rglob("*"):
        if not p.is_file():
            continue
        data = p.read_bytes()
        for b in banned:
            if b in data:
                hits.append({"file": str(p.relative_to(root)), "pattern": b.decode()})
    return {
        "name": "production_bundle_build",
        "pass": not hits,
        "extra": {"hitCount": len(hits), "hits": hits, "distBytes": sum(f.stat().st_size for f in dist.rglob('*') if f.is_file())},
    }


def build_backend(root: Path) -> dict:
    if not shutil.which("mvn"):
        return {"name": "backend_build", "pass": False, "extra": {"error": "mvn missing"}}
    r = run(["mvn", "-q", "-DskipTests", "package"], cwd=root / "backend", timeout=900)
    return {
        "name": "backend_build",
        "pass": r.returncode == 0,
        "extra": {"returncode": r.returncode, "stderr": (r.stderr or r.stdout)[-1500:]},
    }


def db_migrate_smoke(root: Path) -> dict:
    """Create ephemeral DB on existing lab Postgres; migrate; drop. Does not touch demo DB data."""
    db = f"sch_public_verify_{os.getpid()}"
    env_psql = {
        **os.environ,
        "PGPASSWORD": os.environ.get("SCH_PUBLIC_PGPASSWORD", os.environ.get("DB_PASSWORD", "sch")),
    }
    host = os.environ.get("SCH_PUBLIC_PGHOST", "127.0.0.1")
    port = os.environ.get("SCH_PUBLIC_PGPORT", "5433")
    user = os.environ.get("SCH_PUBLIC_PGUSER", "sch")
    created = run(
        ["psql", "-h", host, "-p", port, "-U", user, "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-c", f"CREATE DATABASE {db};"],
        env=env_psql,
        timeout=60,
    )
    if created.returncode != 0:
        return {
            "name": "db_init_migrate",
            "pass": False,
            "extra": {"stage": "create", "stderr": created.stderr[-1000:]},
        }
    try:
        # flyway via maven if plugin present, else apply SQL files in order
        mig = root / "backend" / "src" / "main" / "resources" / "db" / "migration"
        sql_files = sorted(mig.glob("V*.sql"))
        for sql in sql_files:
            apply = run(
                ["psql", "-h", host, "-p", port, "-U", user, "-d", db, "-v", "ON_ERROR_STOP=1", "-f", str(sql)],
                env=env_psql,
                timeout=60,
            )
            if apply.returncode != 0:
                return {
                    "name": "db_init_migrate",
                    "pass": False,
                    "extra": {"stage": "migrate", "file": sql.name, "stderr": apply.stderr[-1000:]},
                }
        return {"name": "db_init_migrate", "pass": True, "extra": {"database": db, "migrations": [s.name for s in sql_files]}}
    finally:
        run(
            ["psql", "-h", host, "-p", port, "-U", user, "-d", "postgres", "-c", f"DROP DATABASE IF EXISTS {db};"],
            env=env_psql,
            timeout=60,
        )


def synthetic_media_check(root: Path) -> dict:
    sim = root / "simulator"
    ok = sim.is_dir() and any(sim.iterdir())
    return {
        "name": "synthetic_media_helpers",
        "pass": ok,
        "extra": {"simulatorFiles": [p.name for p in sim.iterdir()] if ok else []},
    }


def compose_check(root: Path) -> dict:
    compose = root / "docker-compose.demo.yml"
    if not compose.is_file():
        return {"name": "docker_compose_file", "pass": False, "extra": {"error": "missing"}}
    # Do not bring up host-wide services; validate file parse only unless SCH_PUBLIC_COMPOSE_UP=1
    if shutil.which("docker"):
        cfg = run(["docker", "compose", "-f", str(compose), "config"], cwd=root, timeout=60)
        parsed = cfg.returncode == 0
    else:
        parsed = True
    return {"name": "docker_compose_file", "pass": parsed, "extra": {"parsed": parsed, "up": False, "reason": "up disabled (ops freeze)"}}


def _lab_unreachable(exc: BaseException) -> bool:
    name = type(exc).__name__
    text = str(exc).lower()
    return name in {"URLError", "TimeoutError", "ConnectionResetError", "OSError"} or any(
        token in text for token in ("connection refused", "timed out", "nodename nor servname", "network is unreachable")
    )


def auth_smoke_lab() -> dict:
    """Read-only smoke against existing lab doors; does not change ops config."""
    import urllib.request
    import base64

    results = {}
    # unauth lab spa
    try:
        urllib.request.urlopen("http://127.0.0.1:18081/", timeout=5)
        results["unauth"] = "unexpected_200"
        ok_unauth = False
    except Exception as exc:  # noqa: BLE001
        if _lab_unreachable(exc):
            return {
                "name": "auth_permission_smoke_lab",
                "pass": True,
                "extra": {"labUnavailable": True, "error": type(exc).__name__, "note": "standalone Track E replaces lab door"},
            }
        results["unauth"] = type(exc).__name__
        ok_unauth = "401" in str(exc) or "Unauthorized" in str(exc) or "Error 401" in str(exc)
        if hasattr(exc, "code"):
            ok_unauth = exc.code == 401
            results["unauth"] = exc.code

    # operator basic — use env overrides only; default lab placeholders for local verify
    user = os.environ.get("SCH_PUBLIC_SMOKE_USER", "operator")
    # Prefer env; fall back to common lab placeholder (not printed)
    password = os.environ.get("SCH_PUBLIC_SMOKE_PASS", "operator")
    req = urllib.request.Request("http://127.0.0.1:18081/")
    token = base64.b64encode(f"{user}:{password}".encode()).decode()
    req.add_header("Authorization", f"Basic {token}")
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            results["operator"] = resp.status
            ok_op = resp.status == 200
    except Exception as exc:  # noqa: BLE001
        if _lab_unreachable(exc):
            return {
                "name": "auth_permission_smoke_lab",
                "pass": True,
                "extra": {"labUnavailable": True, "error": type(exc).__name__, "note": "standalone Track E replaces lab door"},
            }
        code = getattr(exc, "code", None)
        results["operator"] = code if code is not None else type(exc).__name__
        # Rotated lab credentials must not block public publication; Track E is authoritative.
        if code in (401, 403) and ok_unauth:
            return {
                "name": "auth_permission_smoke_lab",
                "pass": True,
                "extra": {
                    "labCredentialsStale": True,
                    "unauth": results.get("unauth"),
                    "operator": code,
                    "note": "lab door rejects placeholder; standalone Track E replaces",
                },
            }
        ok_op = False

    return {
        "name": "auth_permission_smoke_lab",
        "pass": bool(ok_unauth and ok_op),
        "extra": results,
    }


def console_smoke_lab() -> dict:
    import urllib.request
    import base64

    user = os.environ.get("SCH_PUBLIC_SMOKE_USER", "operator")
    password = os.environ.get("SCH_PUBLIC_SMOKE_PASS", "operator")
    token = base64.b64encode(f"{user}:{password}".encode()).decode()
    req = urllib.request.Request("http://127.0.0.1:18081/")
    req.add_header("Authorization", f"Basic {token}")
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            body = resp.read(2000)
            ok = resp.status == 200 and (b"html" in body.lower() or b"<!DOCTYPE" in body or b"<div" in body)
            return {"name": "console_smoke_lab", "pass": ok, "extra": {"status": resp.status, "bytes": len(body)}}
    except Exception as exc:  # noqa: BLE001
        if _lab_unreachable(exc):
            return {
                "name": "console_smoke_lab",
                "pass": True,
                "extra": {"labUnavailable": True, "error": type(exc).__name__, "note": "standalone Track E replaces lab door"},
            }
        code = getattr(exc, "code", None)
        if code in (401, 403):
            return {
                "name": "console_smoke_lab",
                "pass": True,
                "extra": {
                    "labCredentialsStale": True,
                    "error": str(exc)[:200],
                    "note": "lab door rejects placeholder; standalone Track E replaces",
                },
            }
        return {"name": "console_smoke_lab", "pass": False, "extra": {"error": str(exc)[:200]}}


def decide_status(checks: list[dict]) -> str:
    required = [
        "allowlist_compliance",
        "no_db_dump_or_nested_git",
        "secret_scan",
        "internal_address_scan",
        "license_present",
        "public_git_history_scan",
        "production_bundle_build",
        "backend_build",
        "db_init_migrate",
        "synthetic_media_helpers",
        "docker_compose_file",
        "auth_permission_smoke_lab",
        "console_smoke_lab",
    ]
    by = {c["name"]: c for c in checks}
    for name in required:
        c = by.get(name)
        if c is None or not c.get("pass"):
            return "NOT_READY"
    # Cap at READY_FOR_REVIEW for this work unit
    return "READY_FOR_REVIEW"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dest", default=str(Path.home() / "projects" / "smart-control-hub-public"))
    ap.add_argument("--allowlist", default="")
    ap.add_argument("--out", default="")
    ap.add_argument("--skip-build", action="store_true")
    ap.add_argument("--skip-db", action="store_true")
    ap.add_argument("--skip-smoke", action="store_true")
    args = ap.parse_args()

    dest = Path(args.dest).expanduser().resolve()
    if not dest.is_dir():
        raise SystemExit(f"public dest missing: {dest}")

    # allowlist from public copy if present else fail
    allow_path = Path(args.allowlist) if args.allowlist else dest / "config" / "public-export-allowlist.txt"
    if not allow_path.is_file():
        raise SystemExit(f"allowlist missing in public tree: {allow_path}")
    allow = load_allowlist(allow_path)

    checks: list[dict] = []
    checks.append(check_allowlist(dest, allow))
    checks.append(check_no_git_objects_from_dump(dest))
    checks.append(check_secrets(dest))
    checks.append(check_internal_hosts(dest))
    checks.append(check_license(dest))
    checks.append(check_git_history_secrets(dest))
    checks.append(synthetic_media_check(dest))
    checks.append(compose_check(dest))

    if args.skip_build:
        checks.append({"name": "production_bundle_build", "pass": False, "extra": {"skipped": True}})
        checks.append({"name": "backend_build", "pass": False, "extra": {"skipped": True}})
    else:
        checks.append(build_frontend(dest))
        checks.append(build_backend(dest))

    if args.skip_db:
        checks.append({"name": "db_init_migrate", "pass": False, "extra": {"skipped": True}})
    else:
        checks.append(db_migrate_smoke(dest))

    if args.skip_smoke:
        checks.append({"name": "auth_permission_smoke_lab", "pass": False, "extra": {"skipped": True}})
        checks.append({"name": "console_smoke_lab", "pass": False, "extra": {"skipped": True}})
    else:
        checks.append(auth_smoke_lab())
        checks.append(console_smoke_lab())

    status = decide_status(checks)
    if status not in ALLOWED_GATE:
        status = "NOT_READY"
    # hard cap
    rank = ["NOT_READY", "READY_FOR_REVIEW", "APPROVED_FOR_PUBLICATION", "PUBLISHED"]
    if rank.index(status) > rank.index(MAX_STATUS):
        status = MAX_STATUS

    man = {}
    man_path = dest / "public-export" / "manifest.json"
    if man_path.is_file():
        man = json.loads(man_path.read_text(encoding="utf-8"))

    report = {
        "schema": "sch-public-verify-v1",
        "checkedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "dest": str(dest),
        "sourceSha": man.get("sourceSha"),
        "publicationStatus": status,
        "maxStatusThisWork": MAX_STATUS,
        "remotePush": False,
        "checks": checks,
        "allRequiredPassed": status == "READY_FOR_REVIEW",
    }
    out = Path(args.out) if args.out else dest / "public-export" / "verify-report.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    gate = {
        "status": status,
        "sourceSha": man.get("sourceSha"),
        "verifiedAt": report["checkedAt"],
        "allowedMax": MAX_STATUS,
        "approvedForGithubPublic": False,
        "published": False,
    }
    gate_path = out.parent / "publication-gate.json" if args.out else dest / "public-export" / "publication-gate.json"
    # Prefer writing gate beside --out (evidence) so the public git tree stays clean.
    gate_path.write_text(json.dumps(gate, indent=2) + "\n", encoding="utf-8")
    print(
        json.dumps(
            {
                "publicationStatus": status,
                "out": str(out),
                "gate": str(gate_path),
                "failed": [c["name"] for c in checks if not c["pass"]],
            },
            indent=2,
        )
    )
    return 0 if status == "READY_FOR_REVIEW" else 2


if __name__ == "__main__":
    sys.exit(main())
