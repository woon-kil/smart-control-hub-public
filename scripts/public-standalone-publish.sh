#!/usr/bin/env bash
# Publish synthetic lavfi streams from a detached container (survives agent shells).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RUNTIME_DIR="${SCH_PUBLIC_RUNTIME_DIR:-$ROOT/.runtime/public-repro}"
# shellcheck disable=SC1090
source "$RUNTIME_DIR/env.sh"

NET=sch-public-repro
IMG="${SCH_PUBLIC_FFMPEG_IMAGE:-linuxserver/ffmpeg:version-7.1-cli}"
USER="${MTX_PUBLISHER_USER:?}"
PASS="${MTX_PUBLISHER_PASS:?}"

docker rm -f sch-public-repro-pub1 >/dev/null 2>&1 || true
docker pull "$IMG" >/dev/null

# Publish cam1 on the compose network to service mediamtx:8554
docker run -d --rm --name sch-public-repro-pub1 --network "$NET" "$IMG" \
  -hide_banner -loglevel warning -re \
  -f lavfi -i testsrc2=size=480x270:rate=15 \
  -f lavfi -i sine=frequency=440:sample_rate=48000 \
  -vf scale=480:270 \
  -map 0:v:0 -map 1:a:0 \
  -c:v libx264 -preset ultrafast -tune zerolatency -pix_fmt yuv420p -g 30 -b:v 400k \
  -c:a aac -b:a 48k \
  -f rtsp -rtsp_transport tcp \
  "rtsp://${USER}:${PASS}@mediamtx:8554/cam1" >/dev/null

echo "publisher=sch-public-repro-pub1 path=cam1 synthetic=1"
