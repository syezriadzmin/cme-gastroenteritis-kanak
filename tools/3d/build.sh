#!/bin/sh
# Perlu esbuild + three@0.187.0 dalam NODE_PATH
esbuild tools/3d/kuman3d.js --bundle --minify --format=esm --target=es2020 --outfile=js/kuman3d.js
esbuild tools/3d/video3d.js --bundle --minify --format=iife --target=es2020 --outfile=tools/3d/dist/video3d.js
