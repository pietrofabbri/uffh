#!/bin/sh
# Scarica MediaPipe Pose (Apache 2.0) da npm e lo mette in modello/. I file .tflite/.data/.binarypb diventano .bin per la pubblicazione.
set -e; cd "$(dirname "$0")/.."; t=$(mktemp -d); (cd "$t" && npm pack @mediapipe/pose@0.5.1675469404 >/dev/null 2>&1 && tar xzf *.tgz); p="$t/package"; mkdir -p modello
cp "$p"/pose.js "$p"/pose_solution_simd_wasm_bin.js "$p"/pose_solution_simd_wasm_bin.wasm "$p"/pose_solution_packed_assets_loader.js modello/
for x in pose_landmark_heavy.tflite pose_landmark_full.tflite pose_landmark_lite.tflite pose_solution_packed_assets.data pose_web.binarypb; do cp "$p/$x" "modello/${x%.*}.bin"; done; chmod 644 modello/*; rm -rf "$t"; ls modello
