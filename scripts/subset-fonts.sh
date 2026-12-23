#!/usr/bin/env bash
# Regenerate the subset MesloLGS NF fonts used by the terminal.
#
# Requirements:
#   python3 -m pip install fonttools brotli
#
# Usage:
#   ./scripts/subset-fonts.sh
#
# If you start using new Nerd Font icons in the prompt/banner, add their
# codepoints to UNICODES below and re-run this script.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_DIR="$ROOT/app/fonts"
PYFTSUBSET="${PYFTSUBSET:-pyftsubset}"

# Basic Latin, Latin-1, punctuation, arrows, box drawing, block elements,
# geometric shapes, dingbats (❯ ✔), braille spinner, ㉿, powerline separators,
# and the Nerd Font private-use icon range used by the prompt/banner.
UNICODES="U+0020-007E,U+00A0-00FF,U+2010-2027,U+2030-205E,U+2190-21FF,U+2500-257F,U+2580-259F,U+25A0-25FF,U+2700-27BF,U+2800-28FF,U+327F,U+E0A0-E0D7,U+F000-F2FF"

BASE_URL="https://github.com/romkatv/powerlevel10k-media/raw/master"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

mkdir -p "$OUT_DIR"

styles=("Regular" "Bold" "Italic" "Bold Italic")
for style in "${styles[@]}"; do
  slug="$(echo "$style" | tr '[:upper:]' '[:lower:]' | tr ' ' '-')"
  encoded="${style// /%20}"
  src="$TMP_DIR/MesloLGS NF $style.ttf"
  out="$OUT_DIR/meslo-lgs-nf-$slug.woff2"

  echo "Downloading MesloLGS NF $style..."
  curl -sSL -o "$src" "$BASE_URL/MesloLGS%20NF%20$encoded.ttf"

  echo "Subsetting -> $(basename "$out")"
  "$PYFTSUBSET" "$src" \
    --unicodes="$UNICODES" \
    --flavor=woff2 \
    --output-file="$out"
done

echo "Done. Fonts written to $OUT_DIR"
