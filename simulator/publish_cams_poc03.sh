#!/usr/bin/env bash
# Publish 9 DISTINCT synthetic streams (not the same stream cloned).
# Daemon-friendly: starts ffmpeg, writes PIDs, exits without killing children.
# Default profile keeps decode cost low enough for 9-way WebRTC on laptop Chrome.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
set -a
# shellcheck disable=SC1091
source .env
set +a
mkdir -p evidence/POC-03/raw

PROFILE="${POC03_PUBLISH_PROFILE:-lite}"

if [[ "${1:-}" == "stop" ]]; then
  if [[ -f evidence/POC-03/raw/publishers.pid ]]; then
    while read -r p; do
      [[ -n "$p" ]] && kill "$p" 2>/dev/null || true
    done < evidence/POC-03/raw/publishers.pid
    rm -f evidence/POC-03/raw/publishers.pid
  fi
  pkill -f 'ffmpeg.*127.0.0.1:8554/cam' 2>/dev/null || true
  echo "stopped"
  exit 0
fi

"$0" stop >/dev/null 2>&1 || true

# Distinct patterns; lite = 480x270 / ≤15fps / 250k for sustained 9-way decode.
if [[ "$PROFILE" == "full" ]]; then
  declare -a SRC=(
    "testsrc2=size=1280x720:rate=30"
    "testsrc=size=1280x720:rate=30"
    "smptehdbars=size=1280x720:rate=30"
    "rgbtestsrc=size=960x540:rate=25"
    "yuvtestsrc=size=960x540:rate=25"
    "testsrc2=size=640x360:rate=20"
    "testsrc=size=640x360:rate=20"
    "smptebars=size=640x360:rate=20"
    "color=c=blue:s=640x360:r=20"
  )
  BITRATE=600k
else
  declare -a SRC=(
    "testsrc2=size=480x270:rate=15"
    "testsrc=size=480x270:rate=15"
    "smptehdbars=size=480x270:rate=15"
    "rgbtestsrc=size=480x270:rate=15"
    "yuvtestsrc=size=480x270:rate=15"
    "testsrc2=size=480x270:rate=15"
    "testsrc=size=480x270:rate=15"
    "smptebars=size=480x270:rate=15"
    "color=c=blue:s=480x270:r=15"
  )
  BITRATE=250k
fi

: > evidence/POC-03/raw/publishers.pid
: > evidence/POC-03/raw/publishers.out
echo "profile=${PROFILE} bitrate=${BITRATE}" | tee -a evidence/POC-03/raw/publishers.out

for i in $(seq 1 9); do
  cam="cam${i}"
  src="${SRC[$((i-1))]}"
  url="rtsp://${MTX_PUBLISHER_USER}:${MTX_PUBLISHER_PASS}@127.0.0.1:8554/${cam}"
  echo "publish ${cam} src=${src}" | tee -a evidence/POC-03/raw/publishers.out
  ffmpeg -hide_banner -loglevel error -re \
    -f lavfi -i "${src}" \
    -f lavfi -i "sine=frequency=$((400+i*50)):sample_rate=48000" \
    -c:v libx264 -preset ultrafast -tune zerolatency -profile:v baseline -pix_fmt yuv420p \
    -g 30 -keyint_min 30 -b:v "${BITRATE}" \
    -c:a aac -b:a 32k -ar 48000 \
    -f rtsp -rtsp_transport tcp \
    "${url}" >"evidence/POC-03/raw/ffmpeg-${cam}.log" 2>&1 &
  echo $! >> evidence/POC-03/raw/publishers.pid
  disown $! 2>/dev/null || true
done

echo "pids=$(tr '\n' ' ' < evidence/POC-03/raw/publishers.pid)" | tee -a evidence/POC-03/raw/publishers.out
exit 0
