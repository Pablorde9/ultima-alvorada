#!/bin/sh
# Builds the Blood rules into web/game.wasm.
set -eu
cd "$(dirname "$0")"
PATH="$HOME/.blood/bin:$PATH"
blood build alvorada.wasm.root --target wasm32-unknown-unknown --emit cdylib -o web/game.wasm
