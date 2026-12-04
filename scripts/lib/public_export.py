#!/usr/bin/env python3
"""Export a verified SHA into an isolated public project tree (no source .git)."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

DENY_SUBSTRINGS = (
    "/.git/",
    "/node_modules/",
    "/target/",
    "/dist/",
    "/.venv/",
    "/evidence/",
    "/infra/nginx/runtime/",
    ".generated.conf",
    "/__pycache__/",
)

DENY_NAMES = {
    ".env",
    ".env.local",
    "htpasswd",
    "mtx-authorization.header",
    ".DS_Store",
}


def run(cmd: list[str], cwd: Path | None = None, check: bool = True) -> subprocess.CompletedProcess[str]:
    return subprocess.run(cmd, cwd=str(cwd) if cwd else None, text=True, capture_output=True, check=check)


def run_bin(cmd: list[str], cwd: Path | None = None) -> bytes:
    p = subprocess.run(cmd, cwd=str(cwd) if cwd else None, capture_output=True, check=True)
    return p.stdout


def load_allowlist(path: Path) -> list[str]:
    entries: list[str] = []
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        entries.append(line.rstrip("/"))
    if not entries:
        raise SystemExit(f"empty allowlist: {path}")
    return entries


def denied(rel: str) -> bool:
    norm = "/" + rel.replace("\\", "/").lstrip("/")
    name = Path(norm).name
    if name in DENY_NAMES:
        return True
    if name.endswith(".dump") or name.endswith(".sql.gz") or name.endswith(".pyc"):
        return True
    # Allow committed placeholder .env.example; deny other env files.
    if name == ".env" or (name.startswith(".env.") and name != ".env.example"):
        return True
    for token in DENY_SUBSTRINGS:
        if token in norm:
            return True
    return False


def resolve_source_root() -> Path:
    top = run(["git", "rev-parse", "--show-toplevel"]).stdout.strip()
    return Path(top)


def assert_sha(source: Path, sha: str) -> str:
    try:
        full = run(["git", "rev-parse", "--verify", f"{sha}^{{commit}}"], cwd=source).stdout.strip()
    except subprocess.CalledProcessError as exc:
        raise SystemExit(f"unknown source SHA: {sha}\n{exc.stderr}") from exc
    return full


def git_paths_at_sha(source: Path, sha: str, allow: list[str]) -> list[str]:
    listed = run(["git", "ls-tree", "-r", "--name-only", sha], cwd=source).stdout.splitlines()
    out: list[str] = []
    for rel in listed:
        if denied(rel):
            continue
        for prefix in allow:
            if rel == prefix or rel.startswith(prefix + "/"):
                out.append(rel)
                break
    return sorted(set(out))


def extract_blob(source: Path, sha: str, rel: str, dest_file: Path) -> None:
    mode = run(["git", "ls-tree", sha, "--", rel], cwd=source).stdout.split()[0]
    dest_file.parent.mkdir(parents=True, exist_ok=True)
    data = run_bin(["git", "cat-file", "-p", f"{sha}:{rel}"], cwd=source)
    if mode == "120000":
        target = data.decode("utf-8", errors="replace").strip()
        if target.startswith("/") or ".." in Path(target).parts:
            raise SystemExit(f"refusing symlink with external/escaping target: {rel} -> {target}")
        dest_file.symlink_to(target)
        return
    dest_file.write_bytes(data)


def content_sha256(path: Path) -> str:
    h = hashlib.sha256()
    if path.is_symlink():
        h.update(b"SYMLINK:")
        h.update(os.readlink(path).encode())
    else:
        h.update(path.read_bytes())
    return h.hexdigest()


def public_dirty(dest: Path) -> bool:
    if not (dest / ".git").exists():
        return False
    st = run(["git", "status", "--porcelain"], cwd=dest, check=False)
    return bool(st.stdout.strip())


def sync_tree(staging: Path, dest: Path, dry_run: bool) -> list[str]:
    managed_file = dest / "public-export" / "managed-paths.txt"
    previous: set[str] = set()
    if managed_file.exists():
        previous = {ln.strip() for ln in managed_file.read_text().splitlines() if ln.strip()}

    new_paths: list[str] = []
    for root, _dirs, files in os.walk(staging):
        for name in files:
            p = Path(root) / name
            rel = str(p.relative_to(staging))
            new_paths.append(rel)
        # include symlinks that are not dirs walked as files — os.walk follows?
        # symlinks to files appear in files list; symlinks to dirs may be walked — we created file symlinks only.

    # also capture top-level symlinks via rglob
    for p in staging.rglob("*"):
        if p.is_symlink() and p.is_file():
            rel = str(p.relative_to(staging))
            if rel not in new_paths:
                new_paths.append(rel)

    new_set = set(new_paths)
    actions: list[str] = []

    for rel in sorted(previous - new_set):
        target = dest / rel
        actions.append(f"DELETE {rel}")
        if dry_run:
            continue
        if target.exists() or target.is_symlink():
            target.unlink()
            parent = target.parent
            while parent != dest and parent.exists() and not any(parent.iterdir()):
                parent.rmdir()
                parent = parent.parent

    for rel in sorted(new_set):
        src = staging / rel
        dst = dest / rel
        actions.append(f"WRITE {rel}")
        if dry_run:
            continue
        dst.parent.mkdir(parents=True, exist_ok=True)
        if dst.is_symlink() or dst.is_file():
            dst.unlink()
        elif dst.exists() and dst.is_dir():
            shutil.rmtree(dst)
        if src.is_symlink():
            dst.symlink_to(os.readlink(src))
        else:
            shutil.copy2(src, dst)

    if not dry_run:
        managed_file.parent.mkdir(parents=True, exist_ok=True)
        managed_file.write_text("\n".join(sorted(new_set)) + "\n", encoding="utf-8")
        actions.append("WRITE public-export/managed-paths.txt")
    return actions


def build_manifest(
    source_sha: str,
    files: dict[str, str],
    allowlist_hash: str,
    dry_run: bool,
    exported_at: str,
) -> dict:
    body = {
        "schema": "sch-public-export-v1",
        "sourceSha": source_sha,
        "allowlistSha256": allowlist_hash,
        "fileCount": len(files),
        "files": files,
    }
    body_bytes = json.dumps(body, sort_keys=True, separators=(",", ":")).encode()
    body["contentMerkleSha256"] = hashlib.sha256(body_bytes).hexdigest()
    body["exportedAt"] = exported_at
    body["dryRun"] = dry_run
    return body


def main() -> int:
    ap = argparse.ArgumentParser(description="Export pinned SHA to public project tree")
    ap.add_argument("--sha", required=True, help="Verified source commit SHA")
    ap.add_argument(
        "--dest",
        default=str(Path.home() / "projects" / "smart-control-hub-public"),
        help="Public project directory",
    )
    ap.add_argument("--allowlist", default="config/public-export-allowlist.txt")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--allow-dirty-public", action="store_true")
    ap.add_argument("--init-git", action="store_true", help="git init public repo if missing (local only)")
    args = ap.parse_args()

    source = resolve_source_root()
    dest = Path(args.dest).expanduser().resolve()
    allow_path = source / args.allowlist
    if not allow_path.is_file():
        raise SystemExit(f"allowlist missing: {allow_path}")

    # Refuse exporting dirty worktree content: always SHA objects only (implicit).
    sha = assert_sha(source, args.sha)
    allow = load_allowlist(allow_path)
    allow_hash = hashlib.sha256(allow_path.read_bytes()).hexdigest()

    if dest.exists() and public_dirty(dest) and not args.allow_dirty_public:
        raise SystemExit(f"public project has uncommitted changes; abort: {dest}")

    paths = git_paths_at_sha(source, sha, allow)
    if not paths:
        raise SystemExit("no files matched allowlist at SHA")

    exported_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    staging = Path(tempfile.mkdtemp(prefix="sch-public-export-"))
    try:
        file_hashes: dict[str, str] = {}
        for rel in paths:
            out = staging / rel
            extract_blob(source, sha, rel, out)
            if out.is_symlink():
                resolved = out.resolve()
                try:
                    resolved.relative_to(staging.resolve())
                except ValueError as exc:
                    raise SystemExit(f"symlink escapes staging: {rel}") from exc
            file_hashes[rel] = content_sha256(out)

        manifest = build_manifest(sha, file_hashes, allow_hash, args.dry_run, exported_at)
        man_dir = staging / "public-export"
        man_dir.mkdir(parents=True, exist_ok=True)
        (man_dir / "manifest.json").write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")
        stable = {
            "schema": manifest["schema"],
            "sourceSha": manifest["sourceSha"],
            "allowlistSha256": manifest["allowlistSha256"],
            "fileCount": manifest["fileCount"],
            "files": manifest["files"],
            "contentMerkleSha256": manifest["contentMerkleSha256"],
        }
        (man_dir / "manifest.stable.json").write_text(
            json.dumps(stable, indent=2, sort_keys=True) + "\n", encoding="utf-8"
        )

        if args.dry_run:
            print(
                json.dumps(
                    {
                        "ok": True,
                        "dryRun": True,
                        "sourceSha": sha,
                        "fileCount": len(paths),
                        "contentMerkleSha256": manifest["contentMerkleSha256"],
                        "sample": paths[:10],
                    },
                    indent=2,
                    sort_keys=True,
                )
            )
            return 0

        dest.mkdir(parents=True, exist_ok=True)
        if args.init_git and not (dest / ".git").exists():
            run(["git", "init", "-b", "main"], cwd=dest)

        public_gitignore = "\n".join(
            [
                ".env",
                ".env.local",
                "node_modules/",
                "dist/",
                "backend/target/",
                ".venv/",
                "infra/nginx/runtime/",
                "*.generated.conf",
                "__pycache__/",
                "*.tsbuildinfo",
                "public-export/verify-report.json",
                "public-export/publication-gate.json",
                "",
            ]
        )
        (staging / ".gitignore").write_text(public_gitignore, encoding="utf-8")

        actions = sync_tree(staging, dest, dry_run=False)
        (dest / "public-export" / "LAST_SOURCE_SHA.txt").write_text(sha + "\n", encoding="utf-8")

        summary = {
            "ok": True,
            "dryRun": False,
            "sourceSha": sha,
            "dest": str(dest),
            "fileCount": len(paths),
            "contentMerkleSha256": manifest["contentMerkleSha256"],
            "exportedAt": exported_at,
            "actions": len(actions),
            "remotePush": False,
        }
        print(json.dumps(summary, indent=2, sort_keys=True))
        return 0
    finally:
        shutil.rmtree(staging, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
