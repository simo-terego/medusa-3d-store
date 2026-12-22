#!/usr/bin/env bash
# LAMSA watchdog: keep backend + storefront alive.
# Checks every 20s; if a service is down and not already booting, restarts it
# via lamsa-start.sh (backend first). A cooldown prevents restart storms on
# a low-memory machine: at most one restart attempt every 3 minutes.
set -u
ROOT="${LAMSA_ROOT:-$HOME/medusa-3d-store}"
STATE="$HOME/.local/state/lamsa"
mkdir -p "$STATE"
LOG=/tmp/lamsa-watchdog.log
last_attempt=0

log() { echo "$(date '+%F %T') $*" >> "$LOG"; }

while true; do
  backend_ok=0; store_ok=0
  curl -sf -o /dev/null --max-time 3 http://localhost:9000/health && backend_ok=1
  curl -s -o /dev/null --max-time 3 http://localhost:8000/ma && store_ok=1

  if [ "$backend_ok" = 0 ] || [ "$store_ok" = 0 ]; then
    booting=0
    [ "$backend_ok" = 0 ] && pgrep -f "medusa develop" >/dev/null && booting=1
    [ "$store_ok" = 0 ] && pgrep -f "next dev -p 8000" >/dev/null && booting=1
    now=$(date +%s)
    if [ "$booting" = 1 ]; then
      log "service booting (backend_ok=$backend_ok store_ok=$store_ok), waiting"
    elif [ $((now - last_attempt)) -ge 180 ]; then
      last_attempt=$now
      log "service down (backend_ok=$backend_ok store_ok=$store_ok), restarting"
      "$ROOT/scripts/lamsa-start.sh" >> "$LOG" 2>&1 \
        && log "restart ok" || log "restart failed, will retry after cooldown"
    else
      log "service down, in cooldown"
    fi
  fi
  sleep 20
done
