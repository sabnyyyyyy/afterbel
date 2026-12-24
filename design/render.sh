#!/usr/bin/env bash
# Renders every layer of the hero. Needs Blender 5; set BLENDER if it is not on the PATH.
# One at a time on purpose: without a supported graphics card each render uses every CPU core.
# Blender 5.3 needs NVIDIA driver 580 or newer to use the card; otherwise it quietly uses the CPU.
# About 15 minutes on a 12-thread laptop CPU.
set -e
cd "$(dirname "$0")/.."
B="${BLENDER:-blender}"
layer() { "$B" --background --factory-startup --python design/hero.py -- "$@"; }
for mood in closed open; do
  for shape in "" tall; do
    if [ -z "$shape" ]; then big=2240 small=1120; else big=900 small=450; fi
    name="design/renders/$mood${shape:+-tall}"
    layer $mood "$name.png" $big 24 $shape
    layer $mood-data "$name-data.png" $big 1 $shape
    layer $mood-sky "$name-sky.png" $small 8 $shape
    if [ $mood = closed ]; then layer closed-off "$name-off.png" $big 24 $shape; fi
  done
done
node design/export.mjs
