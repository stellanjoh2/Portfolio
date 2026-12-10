#!/usr/bin/env bash
# Compress a master from originals/ into the matching public/ path.
# The source file is never overwritten.
#
#   scripts/compress-video.sh originals/media/playground-tanks.mp4
#   scripts/compress-video.sh originals/projects/orby-promo.mp4
#
# Needs ffmpeg on PATH (or /tmp/ffmpeg from a prior session).

set -euo pipefail

SRC="${1:-}"
if [[ -z "$SRC" || ! -f "$SRC" ]]; then
  echo "Usage: $0 originals/{media|projects}/<file>.mp4" >&2
  exit 1
fi

# Resolve to repo-relative path.
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ABS="$(cd "$(dirname "$SRC")" && pwd)/$(basename "$SRC")"
REL="${ABS#"$ROOT"/}"

case "$REL" in
  originals/media/*)  OUT="$ROOT/public/media/$(basename "$REL")" ;;
  originals/projects/*) OUT="$ROOT/public/projects/$(basename "$REL")" ;;
  *)
    echo "Source must live under originals/media/ or originals/projects/" >&2
    exit 1
    ;;
esac

FFMPEG="$(command -v ffmpeg || true)"
[[ -x "$FFMPEG" ]] || FFMPEG="/tmp/ffmpeg"
if [[ ! -x "$FFMPEG" ]]; then
  echo "ffmpeg not found on PATH or at /tmp/ffmpeg" >&2
  exit 1
fi

mkdir -p "$(dirname "$OUT")" /tmp/tmp-encodes
TMP="/tmp/tmp-encodes/$(basename "$OUT").$$.mp4"

echo "Source: $REL"
echo "Output: ${OUT#"$ROOT"/}"

"$FFMPEG" -y -i "$ABS" -an -c:v libx264 -pix_fmt yuv420p -profile:v high \
  -vf "scale=1280:-2" -r 30 -b:v 2000k -maxrate 2500k -bufsize 4000k \
  -preset medium -movflags +faststart \
  "$TMP"

cp "$TMP" "$OUT"
rm -f "$TMP"
ls -lh "$OUT"
echo "Master left untouched: $REL"
