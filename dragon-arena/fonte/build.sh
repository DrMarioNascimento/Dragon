#!/bin/sh
cd "$(dirname "$0")" && npx esbuild src/main.js --bundle --format=esm --minify --target=es2020 --outfile=../game.js --log-level=warning
