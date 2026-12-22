#!/usr/bin/env bash
# Stop LAMSA storefront + backend (watchdog service keeps running and would
# restart them; stop it first: systemctl --user stop lamsa-watchdog).
pkill -f "next dev -p 8000" || true
pkill -f "next-server" || true
pkill -f "medusa develop" || true
pkill -f "@medusajs/cli/cli.js" || true
sleep 2
echo "LAMSA stopped"
