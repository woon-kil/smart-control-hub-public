#!/usr/bin/env bash
# Verify public export tree. Max publication status: READY_FOR_REVIEW.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
exec "$(command -v python3)" "$ROOT/scripts/lib/public_verify.py" "$@"
