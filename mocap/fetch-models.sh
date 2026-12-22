#!/bin/sh
# Optional: download the tracking models for offline use. Without them the page fetches them from Google on first run.
set -e; cd "$(dirname "$0")"; mkdir -p vendor/models
B=https://storage.googleapis.com/mediapipe-models
for m in pose_landmarker/pose_landmarker_lite pose_landmarker/pose_landmarker_full pose_landmarker/pose_landmarker_heavy hand_landmarker/hand_landmarker; do
  f=vendor/models/$(basename $m).task; [ -s "$f" ] || curl -fL -o "$f" "$B/$m/float16/latest/$(basename $m).task"
done
