#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p vendor/ffmpeg
N=https://cdn.jsdelivr.net/npm/@ffmpeg
for u in ffmpeg@0.12.10/dist/umd/ffmpeg.js ffmpeg@0.12.10/dist/umd/814.ffmpeg.js core@0.12.6/dist/umd/ffmpeg-core.js core@0.12.6/dist/umd/ffmpeg-core.wasm; do
  curl -fL "$N/$u" -o "vendor/ffmpeg/${u##*/}"
done

mkdir -p vendor/tf models/span4x_128
curl -fL https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js -o vendor/tf/tf.min.js
M=https://raw.githubusercontent.com/openfishtools/web-tools/main/ai/models/span4x_128
curl -fL "$M/model.json" -o models/span4x_128/model.json
for f in $(node -p 'require("./models/span4x_128/model.json").weightsManifest.flatMap(g => g.paths).join(" ")'); do
  curl -fL "$M/$f" -o "models/span4x_128/$f"
done
