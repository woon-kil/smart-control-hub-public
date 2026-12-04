#!/usr/bin/env bash
# Publish 9 scenario lavfi streams to MediaMTX cam1..cam9.
# Synthetic only — not real CCTV, not AI. Resolution locked to POC-03 480x270@15fps
# so browser can sustain 9 concurrent WebRTC decodes (640x360 caused bottom-3 black).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if [[ -f "$ROOT/.env" ]]; then
  # shellcheck disable=SC1091
  set -a; source "$ROOT/.env"; set +a
fi
USER="${MTX_PUBLISHER_USER:?set MTX_PUBLISHER_USER}"
PASS="${MTX_PUBLISHER_PASS:?set MTX_PUBLISHER_PASS}"
HOST="${MTX_RTSP_HOST:-127.0.0.1}"
PORT="${MTX_RTSP_PORT:-8554}"
PIDDIR="${P005_PUBLISH_PIDDIR:-/tmp/p005-demo-publish}"
LOGDIR="${P005_PUBLISH_LOGDIR:-/tmp/p005-demo-publish-logs}"
W="${P005_PUBLISH_W:-480}"
H="${P005_PUBLISH_H:-270}"
FPS="${P005_PUBLISH_FPS:-15}"
mkdir -p "$PIDDIR" "$LOGDIR"

if ls "$PIDDIR"/cam*.pid >/dev/null 2>&1; then
  for f in "$PIDDIR"/cam*.pid; do
    pid=$(cat "$f" || true)
    if [[ -n "${pid:-}" ]] && kill -0 "$pid" 2>/dev/null; then
      kill "$pid" 2>/dev/null || true
    fi
    rm -f "$f"
  done
  sleep 1
fi

start_cam() {
  local i="$1" src="$2" band="$3" extra_vf="${4:-}"
  local url="rtsp://${USER}:${PASS}@${HOST}:${PORT}/cam${i}"
  local vf="scale=${W}:${H}"
  if [[ -n "$extra_vf" ]]; then
    vf="${vf},${extra_vf}"
  fi
  vf="${vf},drawbox=x=0:y=0:w=160:h=36:color=${band}@0.95:t=fill,drawbox=x=0:y=$((H - 36)):w=${W}:h=36:color=${band}@0.75:t=fill"
  # No -shortest: lavfi is infinite; -shortest can exit on brief A/V skew.
  nohup ffmpeg -hide_banner -loglevel warning -re \
    -f lavfi -i "$src" \
    -f lavfi -i "sine=frequency=$((220 + i * 37)):sample_rate=48000" \
    -vf "$vf" \
    -map 0:v:0 -map 1:a:0 \
    -c:v libx264 -preset ultrafast -tune zerolatency -pix_fmt yuv420p -g $((FPS * 2)) -b:v 400k \
    -c:a aac -b:a 48k \
    -f rtsp -rtsp_transport tcp "$url" \
    >>"$LOGDIR/cam${i}.log" 2>&1 &
  echo $! >"$PIDDIR/cam${i}.pid"
  disown $! 2>/dev/null || true
  echo "started cam${i} pid=$(cat "$PIDDIR/cam${i}.pid") band=$band ${W}x${H}@${FPS}"
}

# Scenario bands: 1 NORMAL lime | 2 INTRUSION red | 3 SMOKE gray | 4 DOOR yellow
start_cam 1 "testsrc2=size=${W}x${H}:rate=${FPS}" "lime"
start_cam 2 "smptebars=size=${W}x${H}:rate=${FPS}" "red" "hue=h=330:s=2"
start_cam 3 "rgbtestsrc=size=${W}x${H}:rate=${FPS}" "gray" "noise=alls=25:allf=t,eq=saturation=0.2:contrast=0.9:brightness=0.08"
start_cam 4 "testsrc=size=${W}x${H}:rate=${FPS}" "yellow" "eq=brightness=0.08:saturation=1.2"
start_cam 5 "testsrc2=size=${W}x${H}:rate=${FPS}" "cyan" "hue=h=45"
start_cam 6 "testsrc2=size=${W}x${H}:rate=${FPS}" "magenta" "hue=h=90"
start_cam 7 "testsrc2=size=${W}x${H}:rate=${FPS}" "orange" "hue=h=135"
start_cam 8 "testsrc2=size=${W}x${H}:rate=${FPS}" "pink" "hue=h=200"
start_cam 9 "testsrc2=size=${W}x${H}:rate=${FPS}" "white" "hue=h=270"

echo "publish=9 note=scenario-lavfi-480x270-not-real-cctv-not-ai"
