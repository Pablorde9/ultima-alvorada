#!/bin/sh
# Builds the game and serves it on this computer only.
set -eu
cd "$(dirname "$0")"
./build.sh
echo "Abra http://localhost:${PORT:-8080}"
exec python3 -m http.server "${PORT:-8080}" --bind 127.0.0.1 --directory web
