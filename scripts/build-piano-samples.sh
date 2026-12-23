#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
src="${OPENPIANO_DIR:-$here/.cache/openpiano}"
commit=e868211014a4e4963b6491fc2f164488f46d2d39
if [ ! -d "$src/public/music/grand" ]; then
  git clone --filter=blob:none --no-checkout https://github.com/qiao/openpiano.git "$src"
  git -C "$src" sparse-checkout set public/music/grand public/licenses
  git -C "$src" checkout "$commit"
fi
out="$here/public/piano"
mkdir -p "$out"
for layer in 7 10 13; do
  for root in $(seq 21 3 108); do
    f="$src/public/music/grand/$root-$layer.flac"
    # Low strings ring longer. Keep 10 s at the bottom and 3.5 s at the top.
    len=$(awk -v r="$root" 'BEGIN{l=10-(r-21)*0.075; if(l<3.5)l=3.5; printf "%.2f", l}')
    fade=$(awk -v l="$len" 'BEGIN{printf "%.2f", l-1.4}')
    ffmpeg -loglevel error -y -i "$f" -t "$len" -af "afade=t=out:st=$fade:d=1.4" \
      -ar 44100 -c:a libmp3lame -q:a 4 "$out/$root-$layer.mp3"
  done
done
du -sh "$out"
