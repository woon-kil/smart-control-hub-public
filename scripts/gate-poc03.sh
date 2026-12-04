#!/usr/bin/env bash
# POC-03 product feature gate (REAL evidence JSON). Structure gate.sh ≠ this.
set -euo pipefail
cd "$(dirname "$0")/.."
exec python3 scripts/gate-poc03.py
