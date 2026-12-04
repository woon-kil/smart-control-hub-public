#!/usr/bin/env bash
# Publish synthetic H.264 to MediaMTX via RTSP.
# testsrc2 embeds a visible clock/counter (no drawtext/libfreetype required).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
set -a
# shellcheck disable=SC1091
source .env
set +a

RTSP_URL="rtsp://${MTX_PUBLISHER_USER}:${MTX_PUBLISHER_PASS}@127.0.0.1:8554/cam1"
echo "publishing synthetic H.264 (testsrc2) to rtsp://***@127.0.0.1:8554/cam1"

exec ffmpeg -hide_banner -loglevel info -re \
  -f lavfi -i "testsrc2=size=1280x720:rate=30" \
  -f lavfi -i "sine=frequency=1000:sample_rate=48000" \
  -c:v libx264 -preset ultrafast -tune zerolatency -profile:v baseline -pix_fmt yuv420p \
  -g 30 -keyint_min 30 -b:v 2M \
  -c:a aac -b:a 128k -ar 48000 \
  -f rtsp -rtsp_transport tcp \
  "$RTSP_URL"
