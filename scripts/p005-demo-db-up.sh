#!/usr/bin/env bash
# Start isolated demo API on :8084 against sch_p005_demo (sch_poc02 untouched).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
JAR="${P005_JAR:-$ROOT/backend/target/poc02-sse-0.0.1-SNAPSHOT.jar}"
PORT="${P005_DEMO_PORT:-8084}"
DB_URL="${P005_DEMO_JDBC:-jdbc:postgresql://127.0.0.1:5433/sch_p005_demo}"

if [[ ! -f "$JAR" ]]; then
  echo "missing jar: $JAR — run: (cd backend && mvn -DskipTests package)" >&2
  exit 1
fi

# Ensure DB exists (same Postgres container; separate database)
docker exec sch-poc02-pg psql -U sch -d postgres -tc \
  "SELECT 1 FROM pg_database WHERE datname='sch_p005_demo'" | grep -q 1 \
  || docker exec sch-poc02-pg psql -U sch -d postgres -c 'CREATE DATABASE sch_p005_demo OWNER sch;'

# Stop prior demo JVM if our pidfile exists
PIDFILE="${P005_DEMO_PIDFILE:-/tmp/sch-p005-demo-api.pid}"
if [[ -f "$PIDFILE" ]]; then
  old=$(cat "$PIDFILE" || true)
  if [[ -n "${old:-}" ]] && kill -0 "$old" 2>/dev/null; then
    kill "$old" || true
    sleep 1
  fi
  rm -f "$PIDFILE"
fi

nohup java -jar "$JAR" \
  --server.port="$PORT" \
  --spring.datasource.url="$DB_URL" \
  --spring.datasource.username=sch \
  --spring.datasource.password=sch \
  > /tmp/sch-p005-demo-api.log 2>&1 &
echo $! > "$PIDFILE"
echo "demo API starting pid=$(cat "$PIDFILE") port=$PORT db=$DB_URL log=/tmp/sch-p005-demo-api.log"
