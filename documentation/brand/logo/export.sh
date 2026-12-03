#!/usr/bin/env bash
# Regenerate all brand PNGs, platform icons, site copies and the contact sheet.
set -euo pipefail
brand_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
repo_dir="$(cd -- "$brand_dir/../../.." && pwd)"
for tool in rsvg-convert magick python3; do
  command -v "$tool" >/dev/null || { echo "Missing tool: $tool" >&2; exit 1; }
done
mkdir -p "$brand_dir/png" "$repo_dir/website/src/assets" "$repo_dir/portal/src/assets"
render() { rsvg-convert --width "$2" --height "$2" "$brand_dir/$1.svg" --output "$3"; }
for source in "$brand_dir"/*.svg; do
  rsvg-convert --width 1024 "$source" --output "$brand_dir/png/$(basename "${source%.svg}").png"
done
for site in website portal; do
  cp "$brand_dir/aldia-favicon.svg" "$repo_dir/$site/public/favicon.svg"
  cp "$brand_dir/aldia-wordmark-on-dark.svg" "$repo_dir/$site/src/assets/aldia-wordmark-on-dark.svg"
done
cp "$brand_dir/aldia-wordmark-on-light.svg" "$repo_dir/website/src/assets/aldia-wordmark-on-light.svg"
android_res="$repo_dir/app/android/app/src/main/res"
for entry in mdpi:48:108 hdpi:72:162 xhdpi:96:216 xxhdpi:144:324 xxxhdpi:192:432; do
  IFS=: read -r density launcher_size foreground_size <<< "$entry"
  target="$android_res/mipmap-$density"
  render aldia-app-icon "$launcher_size" "$target/ic_launcher.png"
  if [[ -f "$target/ic_launcher_round.png" ]]; then
    cp "$target/ic_launcher.png" "$target/ic_launcher_round.png"
  fi
  render aldia-app-icon-foreground "$foreground_size" "$target/ic_launcher_foreground.png"
done
ios_icons="$repo_dir/app/ios/Runner/Assets.xcassets/AppIcon.appiconset"
# Contents.json is the authoritative list; preserve every existing filename and size.
while IFS=: read -r filename size; do
  render aldia-app-icon "$size" "$ios_icons/$filename"
  # Full bleed navy under the rounded tile; iOS applies its own outer mask.
  magick "$ios_icons/$filename" -background '#0B2A40' -alpha remove -alpha off -depth 8 -strip "$ios_icons/$filename"
done < <(python3 - "$ios_icons/Contents.json" <<'PY'
import json, sys
from decimal import Decimal
from pathlib import Path
icons = json.loads(Path(sys.argv[1]).read_text())['images']
for filename, size in sorted({(i['filename'], int(Decimal(i['size'].split('x')[0]) * Decimal(i['scale'][:-1]))) for i in icons}):
    print(f'{filename}:{size}')
PY
)
# Temporary renders stay inside this export directory and are removed after assembly.
work="$(mktemp -d "$brand_dir/.export-XXXXXX")"
trap 'rm -rf -- "$work"' EXIT
for variant in on-dark on-light; do
  rsvg-convert --width 520 "$brand_dir/aldia-wordmark-$variant.svg" --output "$work/wordmark-$variant.png"
  for size in 128 32 16; do
    render "aldia-mark-$variant" "$size" "$work/mark-$variant-$size.png"
  done
done
for size in 192 48; do render aldia-app-icon "$size" "$work/icon-$size.png"; done
# Labels are raster annotations only; the SVG artwork never uses text or fonts.
magick -size 1200x840 canvas:'#FFFFFF' \
  -fill '#0B2A40' -draw 'rectangle 0,0 599,249 rectangle 600,250 1199,569' \
  "$work/wordmark-on-dark.png" -geometry +40+60 -composite \
  "$work/wordmark-on-light.png" -geometry +640+60 -composite \
  "$work/mark-on-light-128.png" -geometry +40+330 -composite \
  "$work/mark-on-light-32.png" -geometry +235+426 -composite \
  "$work/mark-on-light-16.png" -geometry +320+442 -composite \
  "$work/mark-on-dark-128.png" -geometry +640+330 -composite \
  "$work/mark-on-dark-32.png" -geometry +835+426 -composite \
  "$work/mark-on-dark-16.png" -geometry +920+442 -composite \
  "$work/icon-192.png" -geometry +40+600 -composite \
  "$work/icon-48.png" -geometry +300+744 -composite \
  -font "${BRAND_PREVIEW_FONT:-Adwaita-Sans}" -pointsize 18 \
  -fill '#FFFFFF' -annotate +40+32 'AlDía · wordmark on navy' \
  -annotate +640+290 'Mark on navy · actual pixel sizes' \
  -annotate +640+490 '128 px' -annotate +835+490 '32 px' -annotate +920+490 '16 px' \
  -fill '#0B2A40' -annotate +640+32 'AlDía · wordmark on white' \
  -annotate +40+290 'Mark on white · actual pixel sizes' \
  -annotate +40+490 '128 px' -annotate +235+490 '32 px' -annotate +320+490 '16 px' \
  -annotate +40+826 'App icon · 192 px' -annotate +300+826 '48 px' \
  -annotate +480+650 'Hand-built paths · flat colours' \
  -annotate +480+686 'Navy #0B2A40 · Coral #FF7A59 · White #FFFFFF' \
  -alpha off -depth 8 -strip "$brand_dir/preview.png"
echo 'Brand assets, Android/iOS icons, site copies and preview.png regenerated.'
