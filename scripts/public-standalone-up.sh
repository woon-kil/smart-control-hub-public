#!/usr/bin/env bash
# Bring up an isolated public-reproduction stack (no lab/demo dependency).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# Ignore sticky SCH_PUBLIC_* from a previous shell session unless SCH_PUBLIC_KEEP_ENV=1.
if [[ "${SCH_PUBLIC_KEEP_ENV:-0}" != "1" ]]; then
  unset SCH_PUBLIC_RUNTIME_DIR SCH_PUBLIC_SPA_DIR SCH_PUBLIC_JAR SCH_PUBLIC_PG_PASSWORD \
    SCH_PUBLIC_OPERATOR_USER SCH_PUBLIC_OPERATOR_PASS SCH_PUBLIC_VIEWER_USER SCH_PUBLIC_VIEWER_PASS \
    SCH_PUBLIC_MTX_PUB_USER SCH_PUBLIC_MTX_PUB_PASS SCH_PUBLIC_MTX_READ_USER SCH_PUBLIC_MTX_READ_PASS \
    P001_API_USER P001_API_PASS P005_DEMO_API MTX_PUBLISHER_USER MTX_PUBLISHER_PASS \
    P005_PUBLISH_PIDDIR P005_PUBLISH_LOGDIR || true
fi

RUNTIME_DIR="${SCH_PUBLIC_RUNTIME_DIR:-$ROOT/.runtime/public-repro}"
SPA_DIR="${SCH_PUBLIC_SPA_DIR:-$ROOT/frontend/p001/dist}"
HTTP_PORT="${SCH_PUBLIC_HTTP_PORT:-28080}"
API_PORT="${SCH_PUBLIC_API_PORT:-18086}"
PG_PORT="${SCH_PUBLIC_PG_PORT:-15433}"
RTSP_PORT="${SCH_PUBLIC_RTSP_PORT:-18554}"
COMPOSE_FILE="${SCH_PUBLIC_COMPOSE:-$ROOT/docker-compose.public.yml}"
PIDFILE="${SCH_PUBLIC_API_PIDFILE:-$RUNTIME_DIR/api.pid}"
LOGFILE="${SCH_PUBLIC_API_LOG:-$RUNTIME_DIR/api.log}"

# Preflight: refuse colliding host ports
for p in "$HTTP_PORT" "$API_PORT" "$PG_PORT" "$RTSP_PORT" "${SCH_PUBLIC_WHEP_PORT:-18889}"; do
  if lsof -nP -iTCP:"$p" -sTCP:LISTEN >/dev/null 2>&1; then
    echo "BLOCKED: port $p already listening — choose free SCH_PUBLIC_* ports" >&2
    exit 3
  fi
done
if docker network inspect sch-public-repro >/dev/null 2>&1; then
  echo "note: docker network sch-public-repro already exists (will reuse via compose)"
fi

mkdir -p "$RUNTIME_DIR"
chmod 700 "$RUNTIME_DIR"

rand() { openssl rand -hex 12; }

# Ephemeral trial credentials (not product defaults; not committed)
export SCH_PUBLIC_PG_PASSWORD="${SCH_PUBLIC_PG_PASSWORD:-$(rand)}"
OPERATOR_USER="${SCH_PUBLIC_OPERATOR_USER:-repro_operator}"
OPERATOR_PASS="${SCH_PUBLIC_OPERATOR_PASS:-$(rand)}"
VIEWER_USER="${SCH_PUBLIC_VIEWER_USER:-repro_viewer}"
VIEWER_PASS="${SCH_PUBLIC_VIEWER_PASS:-$(rand)}"
MTX_PUB_USER="${SCH_PUBLIC_MTX_PUB_USER:-repro_pub}"
MTX_PUB_PASS="${SCH_PUBLIC_MTX_PUB_PASS:-$(rand)}"
MTX_READ_USER="${SCH_PUBLIC_MTX_READ_USER:-repro_reader}"
MTX_READ_PASS="${SCH_PUBLIC_MTX_READ_PASS:-$(rand)}"

# Persist runtime env for down/smoke (gitignored via .runtime/)
cat >"$RUNTIME_DIR/env.sh" <<EOF
export SCH_PUBLIC_RUNTIME_DIR='$RUNTIME_DIR'
export SCH_PUBLIC_SPA_DIR='$SPA_DIR'
export SCH_PUBLIC_PG_PASSWORD='$SCH_PUBLIC_PG_PASSWORD'
export SCH_PUBLIC_PG_PORT='$PG_PORT'
export SCH_PUBLIC_HTTP_PORT='$HTTP_PORT'
export SCH_PUBLIC_API_PORT='$API_PORT'
export SCH_PUBLIC_RTSP_PORT='$RTSP_PORT'
export SCH_PUBLIC_WHEP_PORT='${SCH_PUBLIC_WHEP_PORT:-18889}'
export SCH_PUBLIC_ICE_UDP_PORT='${SCH_PUBLIC_ICE_UDP_PORT:-18189}'
export SCH_PUBLIC_ICE_TCP_PORT='${SCH_PUBLIC_ICE_TCP_PORT:-18188}'
export SCH_PUBLIC_MTX_API_PORT='${SCH_PUBLIC_MTX_API_PORT:-19997}'
export SCH_PUBLIC_OPERATOR_USER='$OPERATOR_USER'
export SCH_PUBLIC_OPERATOR_PASS='$OPERATOR_PASS'
export SCH_PUBLIC_VIEWER_USER='$VIEWER_USER'
export SCH_PUBLIC_VIEWER_PASS='$VIEWER_PASS'
export SCH_PUBLIC_MTX_PUB_USER='$MTX_PUB_USER'
export SCH_PUBLIC_MTX_PUB_PASS='$MTX_PUB_PASS'
export SCH_PUBLIC_MTX_READ_USER='$MTX_READ_USER'
export SCH_PUBLIC_MTX_READ_PASS='$MTX_READ_PASS'
export SCH_PUBLIC_API_PIDFILE='$PIDFILE'
export P005_DEMO_API="http://127.0.0.1:${API_PORT}"
export P001_API_USER='$OPERATOR_USER'
export P001_API_PASS='$OPERATOR_PASS'
export MTX_PUBLISHER_USER='$MTX_PUB_USER'
export MTX_PUBLISHER_PASS='$MTX_PUB_PASS'
export MTX_RTSP_HOST=127.0.0.1
export MTX_RTSP_PORT='$RTSP_PORT'
export P005_PUBLISH_PIDDIR='$RUNTIME_DIR/publish-pids'
export P005_PUBLISH_LOGDIR='$RUNTIME_DIR/publish-logs'
EOF
chmod 600 "$RUNTIME_DIR/env.sh"
# shellcheck disable=SC1090
source "$RUNTIME_DIR/env.sh"

ICE_UDP_PORT="${SCH_PUBLIC_ICE_UDP_PORT:-18189}"
ICE_TCP_PORT="${SCH_PUBLIC_ICE_TCP_PORT:-18188}"
export SCH_PUBLIC_ICE_UDP_PORT="$ICE_UDP_PORT"
export SCH_PUBLIC_ICE_TCP_PORT="$ICE_TCP_PORT"

# Render MediaMTX
sed \
  -e "s/__MTX_PUBLISHER_USER__/${MTX_PUB_USER}/g" \
  -e "s/__MTX_PUBLISHER_PASS__/${MTX_PUB_PASS}/g" \
  -e "s/__MTX_READER_USER__/${MTX_READ_USER}/g" \
  -e "s/__MTX_READER_PASS__/${MTX_READ_PASS}/g" \
  -e "s/__ICE_UDP_PORT__/${ICE_UDP_PORT}/g" \
  -e "s/__ICE_TCP_PORT__/${ICE_TCP_PORT}/g" \
  "$ROOT/infra/public/mediamtx.yml.template" >"$RUNTIME_DIR/mediamtx.yml"

# htpasswd (apr1) via httpd image — do not echo passwords
docker run --rm httpd:2.4-alpine htpasswd -nbB "$OPERATOR_USER" "$OPERATOR_PASS" >"$RUNTIME_DIR/htpasswd"
docker run --rm httpd:2.4-alpine htpasswd -nbB "$VIEWER_USER" "$VIEWER_PASS" >>"$RUNTIME_DIR/htpasswd"
chmod 600 "$RUNTIME_DIR/htpasswd"

# Runtime login.html (prefill) — never commit; matches portfolio door UX
P005_NGINX_RUNTIME_DIR="$RUNTIME_DIR" \
  P005_OPERATOR_USER="$OPERATOR_USER" P005_OPERATOR_PASS="$OPERATOR_PASS" \
  P005_VIEWER_USER="$VIEWER_USER" P005_VIEWER_PASS="$VIEWER_PASS" \
  P005_MTX_USER="$MTX_READ_USER" P005_MTX_PASS="$MTX_READ_PASS" \
  bash "$ROOT/scripts/p005-nginx-runtime-auth.sh" >/dev/null

MTX_B64=$(printf '%s:%s' "$MTX_READ_USER" "$MTX_READ_PASS" | base64 | tr -d '\n')
MTX_AUTH="Basic ${MTX_B64}"
# API is on the compose network as service "api:8080" (host-port mapped for tools).
sed \
  -e "s/__API_UPSTREAM__/api:8080/g" \
  -e "s|__MTX_AUTHORIZATION__|${MTX_AUTH}|g" \
  "$ROOT/infra/public/nginx.conf.template" >"$RUNTIME_DIR/nginx.conf"

# Build backend + frontend
( cd "$ROOT/backend" && mvn -q -DskipTests package )
( cd "$ROOT/frontend/p001" && npm ci && npm run build )

JAR="$ROOT/backend/target/poc02-sse-0.0.1-SNAPSHOT.jar"
[[ -f "$RUNTIME_DIR/login.html" ]] || { echo "missing runtime login.html" >&2; exit 4; }
cp "$RUNTIME_DIR/login.html" "$SPA_DIR/login.html"
export SCH_PUBLIC_RUNTIME_DIR
export SCH_PUBLIC_SPA_DIR="$SPA_DIR"
export SCH_PUBLIC_JAR="$JAR"
docker compose -f "$COMPOSE_FILE" --project-name sch-public-repro up -d

# Wait for postgres + API TCP/HTTP (actuator may 401 if not on permitAll path)
api_up=0
for i in $(seq 1 90); do
  code=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:${API_PORT}/actuator/health" || true)
  if [[ "$code" != "000" && -n "$code" ]]; then
    api_up=1
    break
  fi
  sleep 1
done
if [[ "$api_up" != "1" ]]; then
  echo "API health failed" >&2
  docker logs sch-public-repro-api 2>&1 | tail -40 >&2
  exit 4
fi
echo "api_in_docker=1 http_code=${code:-}" >"$RUNTIME_DIR/api.mode"
rm -f "$PIDFILE"

# Override Flyway-seeded demo users with ephemeral bcrypt hashes for this run
python3 - <<'PY'
import os, subprocess, bcrypt
op_u=os.environ["SCH_PUBLIC_OPERATOR_USER"]
op_p=os.environ["SCH_PUBLIC_OPERATOR_PASS"]
vw_u=os.environ["SCH_PUBLIC_VIEWER_USER"]
vw_p=os.environ["SCH_PUBLIC_VIEWER_PASS"]
pg=os.environ["SCH_PUBLIC_PG_PORT"]
pw=os.environ["SCH_PUBLIC_PG_PASSWORD"]
oh=bcrypt.hashpw(op_p.encode(), bcrypt.gensalt(rounds=10)).decode()
vh=bcrypt.hashpw(vw_p.encode(), bcrypt.gensalt(rounds=10)).decode()
# Escape single quotes for SQL literals
def q(s: str) -> str:
    return s.replace("'", "''")
sql=f"""
DELETE FROM users WHERE username IN ('operator','viewer','{q(op_u)}','{q(vw_u)}');
INSERT INTO users (username, password_hash, role) VALUES
  ('{q(op_u)}', '{q(oh)}', 'OPERATOR'),
  ('{q(vw_u)}', '{q(vh)}', 'VIEWER');
"""
env=os.environ.copy(); env["PGPASSWORD"]=pw
subprocess.check_call([
  "psql","-h","127.0.0.1","-p",pg,"-U","sch","-d","sch_public_repro","-v","ON_ERROR_STOP=1","-c",sql
], env=env)
print("users_rotated_ephemeral=1")
PY

# Seed devices/events via REAL API (reuses seed script with env overrides)
python3 "$ROOT/scripts/seed-p005-demo.py"

# Synthetic publisher in Docker (host ffmpeg nohup is reaped by agent shells)
bash "$ROOT/scripts/public-standalone-publish.sh"

# Reload nginx after SPA already mounted
docker exec sch-public-repro-nginx nginx -s reload || docker compose -f "$COMPOSE_FILE" --project-name sch-public-repro restart nginx

cat >"$RUNTIME_DIR/endpoints.json" <<EOF
{
  "http": "http://127.0.0.1:${HTTP_PORT}/",
  "api": "http://127.0.0.1:${API_PORT}/",
  "postgresPort": ${PG_PORT},
  "rtspPort": ${RTSP_PORT},
  "composeProject": "sch-public-repro",
  "operatorUser": "${OPERATOR_USER}",
  "viewerUser": "${VIEWER_USER}"
}
EOF

echo "public-standalone UP http=127.0.0.1:${HTTP_PORT} api=127.0.0.1:${API_PORT}"
echo "credentials written to $RUNTIME_DIR/env.sh (gitignored; do not commit)"
