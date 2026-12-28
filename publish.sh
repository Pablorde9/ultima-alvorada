#!/bin/sh
# Puts the game on the internet, in your Cloudflare account. Run it again after each change.
set -eu
cd "$(dirname "$0")"
./build.sh
cd online
[ -d node_modules ] || npm install
npx wrangler whoami 2>/dev/null | grep -q "logged in" || npx wrangler login
exec npx wrangler deploy
