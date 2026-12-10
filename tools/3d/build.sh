#!/bin/sh
# Perlu: npm i esbuild three@0.187.0 (dalam folder sementara), kemudian NODE_PATH ke node_modules itu.
esbuild tools/3d/kuman3d.js --bundle --minify --format=esm --target=es2020 --outfile=js/kuman3d.js
