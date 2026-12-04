#!/usr/bin/env bash
# Tear down ONLY the sch-public-repro isolation resources.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RUNTIME_DIR="${SCH_PUBLIC_RUNTIME_DIR:-$ROOT/.runtime/public-repro}"
COMPOSE_FILE="${SCH_PUBLIC_COMPOSE:-$ROOT/docker-compose.public.yml}"

if [[ -f "$RUNTIME_DIR/env.sh" ]]; then
  # shellcheck disable=SC1090
  source "$RUNTIME_DIR/env.sh"
fi

# Stop any legacy host-JVM API from earlier repro iterations
PIDFILE="${SCH_PUBLIC_API_PIDFILE:-$RUNTIME_DIR/api.pid}"
if [[ -f "$PIDFILE" ]]; then
  old=$(cat "$PIDFILE" || true)
  if [[ -n "${old:-}" ]] && kill -0 "$old" 2>/dev/null; then
    kill "$old" || true
    sleep 1
  fi
  rm -f "$PIDFILE"
fi

# Stop synthetic publishers for this runtime only
docker rm -f sch-public-repro-pub1 >/dev/null 2>&1 || true
if [[ -d "${P005_PUBLISH_PIDDIR:-$RUNTIME_DIR/publish-pids}" ]]; then
  for f in "${P005_PUBLISH_PIDDIR:-$RUNTIME_DIR/publish-pids}"/cam*.pid; do
    [[ -f "$f" ]] || continue
    pid=$(cat "$f" || true)
    if [[ -n "${pid:-}" ]] && kill -0 "$pid" 2>/dev/null; then
      kill "$pid" 2>/dev/null || true
    fi
    rm -f "$f"
  done
fi

# Provide dummy interpolations so `compose down` works even if env.sh was already removed.
export SCH_PUBLIC_PG_PASSWORD="${SCH_PUBLIC_PG_PASSWORD:-cleanup}"
export SCH_PUBLIC_JAR="${SCH_PUBLIC_JAR:-/dev/null}"
export SCH_PUBLIC_SPA_DIR="${SCH_PUBLIC_SPA_DIR:-/tmp}"
export SCH_PUBLIC_RUNTIME_DIR="${SCH_PUBLIC_RUNTIME_DIR:-/tmp}"
docker compose -f "$COMPOSE_FILE" --project-name sch-public-repro down -v --remove-orphans || true
# Belt-and-suspenders if compose interpolation still fails
docker rm -f sch-public-repro-nginx sch-public-repro-api sch-public-repro-pg sch-public-repro-mtx sch-public-repro-pub1 >/dev/null 2>&1 || true
docker network rm sch-public-repro >/dev/null 2>&1 || true
docker volume ls -q | awk '/sch-public-repro/{print}' | xargs -r docker volume rm >/dev/null 2>&1 || true

# Remove runtime secrets directory (never delete arbitrary paths like /tmp)
case "$RUNTIME_DIR" in
  */.runtime/public-repro)
    rm -rf "$RUNTIME_DIR"
    ;;
  *)
    echo "skip runtime delete (unexpected path): $RUNTIME_DIR" >&2
    ;;
esac

echo "public-standalone DOWN (lab/demo/ops untouched)"
