#!/bin/sh
# Hosts mount the lasting disk owned by root. Give the database folder to the app user, then run as that user.
set -eu
dir=$(dirname "${DUEPILOT_DB:-/data/duepilot.sqlite}")
if [ "$(id -u)" = 0 ]; then
  mkdir -p "$dir" && chown node:node "$dir" && chmod 700 "$dir"
  for f in "$dir"/*.sqlite*; do [ -e "$f" ] && chown node:node "$f"; done
  exec setpriv --reuid=node --regid=node --init-groups node scripts/run.mjs demo
fi
exec node scripts/run.mjs demo
