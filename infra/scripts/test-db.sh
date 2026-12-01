#!/usr/bin/env bash
# Local Postgres 16 + Redis for tests when Docker/Supabase CLI isn't available.
# CI uses service containers instead. Data lives in .tmp/ and is disposable.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PGBIN="${PGBIN:-/usr/lib/postgresql/16/bin}"
DATA="${PGDATA_TEST:-/tmp/mtaani-test-pg}"; PORT="${PGPORT_TEST:-54329}"; RPORT="${REDIS_PORT_TEST:-63799}"
# Postgres refuses to run as root; use the postgres system user in that case.
as_pg() { if [ "$(id -u)" = 0 ]; then runuser -u postgres -- "$@"; else "$@"; fi; }
mkdir -p "$ROOT/.tmp"
case "${1:-start}" in
  start)
    if [ ! -d "$DATA" ]; then as_pg "$PGBIN/initdb" -D "$DATA" -U postgres -A trust >/dev/null; fi
    if ! as_pg "$PGBIN/pg_ctl" -D "$DATA" status >/dev/null 2>&1; then
      as_pg "$PGBIN/pg_ctl" -D "$DATA" -o "-p $PORT -k /tmp" -l "$DATA.log" -w start >/dev/null
    fi
    psql -h localhost -p "$PORT" -U postgres -tc "select 1 from pg_database where datname='mtaani_test'" | grep -q 1 \
      || psql -h localhost -p "$PORT" -U postgres -c "create database mtaani_test" >/dev/null
    redis-cli -p "$RPORT" ping >/dev/null 2>&1 || redis-server --port "$RPORT" --daemonize yes --save '' >/dev/null
    echo "TEST_DATABASE_URL=postgres://postgres@localhost:$PORT/mtaani_test"
    echo "TEST_REDIS_URL=redis://localhost:$RPORT"
    ;;
  stop)
    as_pg "$PGBIN/pg_ctl" -D "$DATA" stop >/dev/null 2>&1 || true
    redis-cli -p "$RPORT" shutdown nosave >/dev/null 2>&1 || true
    ;;
esac
