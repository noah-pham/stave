#!/usr/bin/env bash
set -euo pipefail
out="$(cd "$(dirname "$0")/.." && pwd)/.cache/voices"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$out"

convert() {
  local url="$1" name="$2"
  shift 2
  [ -s "$out/$name.f32" ] && return
  curl -sfL "$url" -o "$tmp/$name"
  ffmpeg -loglevel error -y "$@" -i "$tmp/$name" -t 40 -ac 1 -ar 48000 -f f32le "$out/$name.f32"
}

librosa=https://raw.githubusercontent.com/librosa/data/main/audio
convert "$librosa/198-209-0000.hq.ogg" talk-a
convert "$librosa/3436-172162-0000.hq.ogg" talk-b
convert "$librosa/5703-47212-0000.hq.ogg" talk-c
convert "$librosa/Karissa_Hobbs_-_Lets_Go_Fishin.hq.ogg" song-a -ss 30
convert "https://raw.githubusercontent.com/mir-dataset-loaders/mirdata/master/tests/resources/mir_datasets/vocadito/Audio/vocadito_1.wav" sing-a
convert "https://raw.githubusercontent.com/spotify/basic-pitch/main/tests/resources/vocadito_10.wav" sing-b
convert "https://pytorch-tutorial-assets.s3.amazonaws.com/VOiCES_devkit/distant-16k/distractors/rm1/babb/Lab41-SRI-VOiCES-rm1-babb-mc01-stu-clo.wav" crowd-a

if [ ! -s "$out/ir-4-2.f32" ] || [ ! -s "$out/tv-a.f32" ]; then
  curl -s https://lab41openaudiocorpus.s3.amazonaws.com/VOiCES_devkit.tar.gz |
    head -c 1300000000 |
    tar xz -C "$tmp" --wildcards '*/rm4/tele/*mc05*' '*/impulse/*mc01*' '*/impulse/*mc05*' 2>/dev/null || true
  rooms="$tmp/VOiCES_devkit/distant-16k"
  ffmpeg -loglevel error -y -ss 30 -i "$rooms"/distractors/rm4/tele/*mc05*.wav -t 40 -ac 1 -ar 48000 -f f32le "$out/tv-a.f32"
  for room in 1 2 3 4; do
    ffmpeg -loglevel error -y -i "$rooms"/room-response/rm$room/impulse/*mc01*.wav -ac 1 -ar 48000 -f f32le "$out/ir-$room-1.f32"
    ffmpeg -loglevel error -y -i "$rooms"/room-response/rm$room/impulse/*mc05*.wav -ac 1 -ar 48000 -f f32le "$out/ir-$room-2.f32"
  done
fi
echo "Voice and room samples in $out"
