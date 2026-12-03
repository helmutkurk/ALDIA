#!/usr/bin/env bash
# Downloads the face and licence-plate detection models for model mode into
# <dir> and checks their pinned SHA-256 sums. Mount <dir> into the container
# and point REDACTION_MODEL_DIR at it. The weights are never committed.
#
#   bash training/download_redaction_models.sh /srv/aldia/redaction
#
# - Faces: YuNet 2023mar from opencv_zoo (MIT), pinned to a commit.
# - Plates: YOLOv9-t 640 end2end licence-plate detector from open-image-models
#   (MIT), release "assets".
set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "usage: $0 <dir>" >&2
  exit 2
fi
DIR="$1"
mkdir -p "$DIR"

# name|url|sha256 (keep in sync with MODEL_FILES in app/redaction.py)
MODELS=(
  "face_detection_yunet_2023mar.onnx|https://github.com/opencv/opencv_zoo/raw/f12e12798e8314f7c074a6656816c048dcc95b7a/models/face_detection_yunet/face_detection_yunet_2023mar.onnx|8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4"
  "yolo-v9-t-640-license-plates-end2end.onnx|https://github.com/ankandrew/open-image-models/releases/download/assets/yolo-v9-t-640-license-plates-end2end.onnx|c3c1026ca7d0585dd88084d68182dd897113712fa734ae1557ca70174440c076"
)

for entry in "${MODELS[@]}"; do
  IFS='|' read -r name url sum <<<"$entry"
  target="$DIR/$name"
  if [ -f "$target" ] && echo "$sum  $target" | sha256sum --check --status; then
    echo "ok        $name"
    continue
  fi
  partial="$target.part"
  curl --fail --silent --show-error --location --proto '=https' --tlsv1.2 \
    --retry 3 --output "$partial" "$url"
  if ! echo "$sum  $partial" | sha256sum --check --status; then
    rm -f "$partial"
    echo "checksum mismatch for $name; nothing installed" >&2
    exit 1
  fi
  chmod 0644 "$partial"
  mv "$partial" "$target"
  echo "installed $name"
done
