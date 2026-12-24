#!/usr/bin/env bash
# Renders the 3D shots of the demo video into video/public/film. About half an hour on a laptop RTX 3050.
set -e
cd "$(dirname "$0")/.."
B="${BLENDER:-blender}"
shot() { "$B" --background --factory-startup --python design/film.py -- "$1" "video/public/film/$1" "${@:2}"; }
shot bell 1920 32
shot street 1600 16
shot night 1600 16 0 149   # the dissolve to day ends at frame 150
shot day 1600 16 105 269
