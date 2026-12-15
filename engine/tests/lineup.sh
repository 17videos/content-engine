#!/bin/bash
# usage: tests/lineup.sh OUT.jpg   (run from the engine folder) -> 4-panel contact sheet of tests/lineup.json
set -e
OUT=${1:-tests/lineup_sheet.jpg}; D=$(mktemp -d)
node render.mjs tests/lineup.json $D --stills 1.5,4.5,7.5,10.5 >/dev/null
ffmpeg -loglevel error -y -i $D/still_1.50.jpg -i $D/still_4.50.jpg -i $D/still_7.50.jpg -i $D/still_10.50.jpg -filter_complex "hstack=4,scale=1800:-1" $OUT
echo "wrote $OUT"
