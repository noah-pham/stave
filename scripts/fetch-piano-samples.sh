#!/usr/bin/env bash
set -euo pipefail
out="$(dirname "$0")/../.cache/piano"
mkdir -p "$out"
for n in A1 C2 Ds2 Fs2 A2 C3 Ds3 Fs3 A3 C4 Ds4 Fs4 A4 C5 Ds5 Fs5 A5 C6 Ds6; do
  [ -f "$out/$n.f32" ] && continue
  tmp="$(mktemp --suffix=.mp3)"
  curl -sfL "https://raw.githubusercontent.com/Tonejs/audio/master/salamander/$n.mp3" -o "$tmp"
  ffmpeg -loglevel error -y -i "$tmp" -t 3 -ac 1 -ar 48000 -f f32le "$out/$n.f32"
  rm -f "$tmp"
done
echo "Piano samples in $out"
