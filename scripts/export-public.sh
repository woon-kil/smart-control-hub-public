#!/usr/bin/env bash
# Export a pinned verified SHA into ~/projects/smart-control-hub-public (local only).
# Never pushes to GitHub. Never copies source .git history.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
exec "$(command -v python3)" "$ROOT/scripts/lib/public_export.py" "$@"
