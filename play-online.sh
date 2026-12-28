#!/bin/sh
# Serves the game with the online service on this computer only, to try it in two browsers.
set -eu
cd "$(dirname "$0")"
./build.sh
cd online
[ -d node_modules ] || npm install
echo "Abra http://localhost:${PORT:-8787}"
exec npx wrangler dev --ip 127.0.0.1 --port "${PORT:-8787}"
