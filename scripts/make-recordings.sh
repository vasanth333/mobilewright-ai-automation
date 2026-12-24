#!/bin/sh
# Replaces recordings/ with the videos of the latest run (SPEC §12): for each test recorded on both
# platforms, the Android and iOS videos plus a labeled side-by-side video and a preview frame.
# Reads test-results/android and test-results/ios; needs ffmpeg and swift (Xcode).
set -eu

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

summary() {
  node --experimental-strip-types --no-warnings -e \
    "import('./config/devices/$1.ts').then((m) => console.log(m.$2))"
}
duration() { ffprobe -v error -show_entries format=duration -of csv=p=0 "$1"; }
# Width after scaling to 1280 high, rounded to the nearest even number, as ffmpeg's scale=-2:1280 does.
scaled_width() {
  ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 "$1" |
    awk -F, '{ print int($1 * 1280 / $2 / 2 + 0.5) * 2 }'
}

# "Pixel 9 Pro emulator, Android 16" -> "ANDROID · Pixel 9 Pro · Android 16"
label() { echo "$1  ·  $(summary "$2" "$3" | sed -E 's/ (emulator|simulator), /  ·  /')"; }
android_label=$(label ANDROID android androidDeviceSummary)
ios_label=$(label iOS ios iosDeviceSummary)

rm -rf recordings
mkdir -p recordings
found=0

for android_dir in test-results/android/*-android; do
  [ -d "$android_dir" ] || continue
  name=$(basename "$android_dir" -android)
  android_video=$(find "$android_dir" -name '*.mp4' | head -1)
  ios_video=$(find "test-results/ios/$name-ios" -name '*.mp4' 2>/dev/null | head -1)
  if [ -z "$android_video" ] || [ -z "$ios_video" ]; then
    echo "skip $name: no video on both platforms"
    continue
  fi

  # Playwright's folder name starts with the spec file name (e.g. "checkout-checkout-Checkout-5d900-...").
  short=${name%%-*}
  out="recordings/$short"
  n=2
  while [ -e "$out" ]; do
    out="recordings/$short-$n"
    n=$((n + 1))
  done
  mkdir -p "$out"
  cp "$android_video" "$out/android.mp4"
  cp "$ios_video" "$out/ios.mp4"

  swift scripts/make-label.swift "$android_label" 3DDC84 "$(scaled_width "$android_video")" 90 "$work/android.png"
  swift scripts/make-label.swift "$ios_label" 007AFF "$(scaled_width "$ios_video")" 90 "$work/ios.png"

  # Hold each video's last frame until the longer one ends, plus 2 s, so both finish on screen.
  da=$(duration "$android_video")
  di=$(duration "$ios_video")
  hold_a=$(awk -v a="$da" -v i="$di" 'BEGIN { print (i > a ? i - a : 0) + 2 }')
  hold_i=$(awk -v a="$da" -v i="$di" 'BEGIN { print (a > i ? a - i : 0) + 2 }')

  ffmpeg -y -v error -i "$android_video" -i "$ios_video" -loop 1 -i "$work/android.png" -loop 1 -i "$work/ios.png" \
    -filter_complex "\
[0:v]fps=30,scale=-2:1280,tpad=stop_mode=clone:stop_duration=${hold_a}[a];\
[1:v]fps=30,scale=-2:1280,tpad=stop_mode=clone:stop_duration=${hold_i}[i];\
[2:v]format=rgba[la];[3:v]format=rgba[li];\
[la][a]vstack=inputs=2:shortest=1[ca];[li][i]vstack=inputs=2:shortest=1[ci];\
[ca][ci]hstack=inputs=2:shortest=1,pad=iw+60:ih+40:20:20:color=white,format=yuv420p[v]" \
    -map "[v]" -c:v libx264 -preset medium -crf 23 -movflags +faststart "$out/side-by-side.mp4"
  ffmpeg -y -v error -sseof -0.5 -i "$out/side-by-side.mp4" -frames:v 1 -vf scale=900:-2 "$out/preview.png"

  echo "saved $out/side-by-side.mp4"
  found=$((found + 1))
done

if [ "$found" -eq 0 ]; then
  echo "No test was recorded on both platforms. Run: npm run record -- <tests>" >&2
  exit 1
fi
