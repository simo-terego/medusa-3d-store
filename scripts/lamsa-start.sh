#!/usr/bin/env bash
# LAMSA resilient start: backend first, wait until healthy, then storefront.
# Safe to run repeatedly: already-running services are left alone.
set -u
ROOT="${LAMSA_ROOT:-$HOME/medusa-3d-store}"
STATE="$HOME/.local/state/lamsa"
mkdir -p "$STATE"
export NODE_PATH="$ROOT/apps/backend/node_modules:$ROOT/node_modules"

healthy() { curl -sf -o /dev/null --max-time 3 "$1"; }

wait_healthy() { # url timeout_seconds label
  local i=0
  while [ "$i" -lt "$2" ]; do
    healthy "$1" && return 0
    sleep 2; i=$((i + 2))
  done
  echo "$3 did not become healthy within $2s" >&2
  return 1
}

start_backend() {
  if healthy http://localhost:9000/health; then
    echo "backend already running"
    return 0
  fi
  # A previous attempt may still be booting; give it a chance before spawning another.
  if pgrep -f "medusa develop" >/dev/null; then
    echo "backend is starting, waiting..."
    wait_healthy http://localhost:9000/health 120 backend
    return $?
  fi
  cd "$ROOT/apps/backend" || return 1
  setsid nohup npm run dev > /tmp/medusa-backend.log 2>&1 < /dev/null &
  echo $! > "$STATE/backend.pid"
  echo "backend started, waiting for health..."
  wait_healthy http://localhost:9000/health 180 backend
}

start_storefront() {
  if curl -s -o /dev/null --max-time 3 http://localhost:8000/ma; then
    echo "storefront already running"
    return 0
  fi
  if pgrep -f "next dev -p 8000" >/dev/null; then
    echo "storefront is starting, waiting..."
    wait_healthy http://localhost:8000/ma 120 storefront
    return $?
  fi
  cd "$ROOT/apps/storefront" || return 1
  setsid nohup npm run dev > /tmp/medusa-storefront.log 2>&1 < /dev/null &
  echo $! > "$STATE/storefront.pid"
  echo "storefront started, waiting..."
  wait_healthy http://localhost:8000/ma 180 storefront
}

start_backend || exit 1
start_storefront || exit 1
echo "Store: http://localhost:8000/ma"
echo "Admin: http://localhost:9000/app"
