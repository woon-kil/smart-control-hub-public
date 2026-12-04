#!/usr/bin/env python3
"""Render nginx conf from template with HOST_IP / LAB_PORT / MTX Authorization."""
from __future__ import annotations

import argparse
from pathlib import Path


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--template", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--host-ip", required=True)
    ap.add_argument("--lab-port", default="")
    ap.add_argument("--mtx-auth-file", required=True)
    args = ap.parse_args()

    text = Path(args.template).read_text()
    text = text.replace("__HOST_IP__", args.host_ip)
    if args.lab_port:
        text = text.replace("__LAB_PORT__", args.lab_port)
    mtx = Path(args.mtx_auth_file).read_text().strip()
    text = text.replace("__MTX_AUTHORIZATION__", mtx)
    Path(args.out).write_text(text)
    print(f"rendered {args.out} mtx_auth_set={bool(mtx)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
