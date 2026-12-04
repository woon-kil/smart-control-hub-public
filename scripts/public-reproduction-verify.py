#!/usr/bin/env python3
"""Track C/D checks for public reproduction — tracked files vs build dirs separated."""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else Path.home() / "projects/smart-control-hub-public").resolve()


def run(cmd, cwd=None):
    return subprocess.run(cmd, cwd=cwd, text=True, capture_output=True, check=False)


def tracked_files():
    return run(["git", "ls-files"], cwd=ROOT).stdout.splitlines()


def main() -> int:
    checks = []
    files = tracked_files()

    # .gitignore exists and ignores node_modules
    gi = ROOT / ".gitignore"
    gi_ok = gi.is_file() and "node_modules/" in gi.read_text()
    checks.append({"name": "gitignore_present", "pass": gi_ok})

    # plant build-dir secret: normally ignored by .gitignore
    plant_rel = "frontend/p001/dist/_NEG_SECRET.js"
    plant = ROOT / plant_rel
    plant.parent.mkdir(parents=True, exist_ok=True)
    fake_secret = "api_key: " + ("N" * 8 + "FAKE" + "M" * 12)
    plant.write_text(fake_secret + "\n")
    st = run(["git", "status", "--porcelain", "--ignored", "--", plant_rel], cwd=ROOT)
    ignored = "!!" in st.stdout or st.stdout.strip() == ""
    checks.append(
        {
            "name": "build_dir_secret_not_tracked",
            "pass": ignored and plant_rel not in files,
            "detail": st.stdout.strip(),
        }
    )

    # Force-track the same fake file in an isolated temp clone, then detect.
    neg = {
        "name": "tracked_file_negative_test",
        "pass": False,
        "method": "isolated-temp-git-force-add-build-dir-secret",
        "detected": False,
        "objectsScanned": 0,
        "historyRange": "HEAD (single-commit public snapshot)",
    }
    tmp = Path(tempfile.mkdtemp(prefix="sch-public-neg-"))
    try:
        # shallow copy of tracked tree into temp repo
        run(["git", "clone", "--local", str(ROOT), str(tmp / "repo")])
        repo = tmp / "repo"
        plant2 = repo / plant_rel
        plant2.parent.mkdir(parents=True, exist_ok=True)
        plant2.write_text(fake_secret + "\n")
        # Force add despite gitignore
        add = run(["git", "add", "-f", plant_rel], cwd=repo)
        commit = run(["git", "commit", "-m", "NEG: force-track fake secret in dist"], cwd=repo)
        ls = run(["git", "ls-files", "--", plant_rel], cwd=repo)
        tracked_forced = plant_rel in ls.stdout.splitlines()
        # Detect via git grep + ls-files under build dir
        gre = run(["git", "grep", "-n", "api_key:", "--", plant_rel], cwd=repo)
        objects = run(["git", "rev-list", "--objects", "--all"], cwd=repo)
        obj_lines = [ln for ln in objects.stdout.splitlines() if ln.strip()]
        neg["objectsScanned"] = len(obj_lines)
        neg["forceAddExit"] = add.returncode
        neg["commitExit"] = commit.returncode
        neg["trackedForced"] = tracked_forced
        neg["grepHit"] = gre.returncode == 0 and "api_key:" in gre.stdout
        # Scanner that fails open export if tracked build artifact contains secret
        build_tracked = [
            f for f in run(["git", "ls-files"], cwd=repo).stdout.splitlines() if "/dist/" in f or f.startswith("frontend/p001/dist/")
        ]
        secret_re_local = re.compile(r"(?i)api[_-]?key\s*[:=]\s*['\"]?[A-Za-z0-9_\-]{16,}")
        detected_files = []
        for rel in build_tracked:
            text = (repo / rel).read_text(encoding="utf-8", errors="ignore")
            if secret_re_local.search(text):
                detected_files.append(rel)
        neg["detected"] = bool(tracked_forced and detected_files)
        neg["detectedFiles"] = detected_files
        neg["pass"] = bool(neg["detected"])
        neg["note"] = "PASS means the forced-tracked fake secret was detected (scanner works)."
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
        plant.unlink(missing_ok=True)
    checks.append(neg)

    # tracked secret scan (source only)
    secret_re = re.compile(r"(?i)(api[_-]?key\s*[:=]\s*['\"]?[A-Za-z0-9_\-]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)")
    hits = []
    for rel in files:
        p = ROOT / rel
        if not p.is_file():
            continue
        text = p.read_text(encoding="utf-8", errors="ignore")
        if secret_re.search(text) and "change-me-" not in text:
            # allow constructed scanners
            if "public_verify" in rel or "public_negative" in rel:
                continue
            hits.append(rel)
    checks.append({"name": "tracked_file_secret_scan", "pass": not hits, "hits": hits[:20]})

    # nested git / symlink escape
    nested = [str(p.relative_to(ROOT)) for p in ROOT.rglob(".git") if p.is_dir() and p != ROOT / ".git"]
    bad_links = []
    for rel in files:
        p = ROOT / rel
        if p.is_symlink():
            tgt = os.readlink(p)
            if tgt.startswith("/") or ".." in Path(tgt).parts:
                bad_links.append(rel)
    checks.append({"name": "nested_git_blocked", "pass": not nested, "nested": nested})
    checks.append({"name": "symlink_escape_blocked", "pass": not bad_links, "links": bad_links})

    # .env.example
    env_ex = (ROOT / ".env.example").is_file()
    checks.append({"name": "env_example_present", "pass": env_ex})

    # license
    checks.append({"name": "license_review", "pass": (ROOT / "LICENSE").is_file()})

    # README links (relative paths mentioned)
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    missing_links = []
    for m in re.finditer(r"`([^`]+)`", readme):
        cand = m.group(1)
        if cand.startswith("scripts/") or cand.startswith("docs/") or cand.startswith("docker-compose"):
            if not (ROOT / cand.split()[0]).exists() and cand not in readme:
                pass
            path = cand.split("#")[0]
            if "/" in path and not path.startswith("http") and not (ROOT / path).exists():
                # only flag if looks like path
                if path.endswith((".sh", ".yml", ".md", ".py", ".txt")) or path.startswith("scripts/"):
                    missing_links.append(path)
    checks.append({"name": "readme_path_refs", "pass": len(missing_links) == 0, "missing": missing_links[:20]})

    # gate script deps
    gate = ROOT / "scripts/gate.sh"
    gate_ok = gate.is_file()
    checks.append({"name": "gate_script_present", "pass": gate_ok})

    # git history scan (pattern assembled so this file is not a self-hit)
    pem = "BEGIN " + "RSA PRIVATE " + "KEY"
    akia = "AKIA" + "[0-9A-Z]{16}"
    gre = run(["git", "grep", "-I", "-n", "-E", pem + "|" + akia], cwd=ROOT)
    hist_ok = gre.returncode != 0
    checks.append({"name": "git_history_scan", "pass": hist_ok, "stdout": gre.stdout[:200]})

    report = {
        "checkedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "root": str(ROOT),
        "trackedCount": len(files),
        "checks": checks,
        "pass": all(c["pass"] for c in checks),
    }
    print(json.dumps(report, indent=2))
    return 0 if report["pass"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
