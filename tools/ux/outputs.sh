#!/bin/bash
# Every browser suite again, four at a time, with tools/ux/capture.cjs keeping each file its page downloads in
# $UX_DIR/outputs/<suite>/ (UX_DIR: ux-baseline by default; made-up data only; the app and the suites are not changed).
# Usage: [UX_DIR=ux-after] bash tools/ux/outputs.sh [page.html]
cd "$(dirname "$0")/../.." || exit 2
PAGE="$(pwd)/${1:-out/mc.html}"; B="$(pwd)/${UX_DIR:-ux-baseline}"; T="$(pwd)/tools/ux"; EX="$B/exports"; O="$B/outputs"; mkdir -p "$EX" "$O"
node test/exports.cjs "$EX" > "$O/_exports.txt" 2>&1 || { echo "exports failed"; exit 2; }
DEMO="final/Meeting kit/05 Cadence - Demo.html"; DROP="final/Meeting kit/06 Live drop pack (made-up, Sep 2026)"; SHOW="final/Cadence - Showcase.html"
sed -n '/^cat > "\$WORK\/suites.txt" <<EOF$/,/^EOF$/p' tools/runall.sh | sed '1d;$d' > "$O/_suites.raw"
: > "$O/_suites.txt"
while IFS= read -r l; do
  n="${l%%|*}"; mkdir -p "$O/$n/files" "$O/$n/out"
  l="${l//\$PAGE/$PAGE}"; l="${l//\$EX/$EX}"; l="${l//\$OUT/$O/$n/out}"; l="${l//\$SHOW/$SHOW}"; l="${l//\$DEMO/$DEMO}"; l="${l//\$DROP/$DROP}"
  echo "$l" >> "$O/_suites.txt"
done < "$O/_suites.raw"
one() {
  IFS='|' read -r name a b c <<< "$1"; local log="$O/$name/run.log"
  if [ -n "$c" ]; then UX_CAPTURE="$O/$name/files" timeout 900 node -r "$T/capture.cjs" "test/$name.cjs" "$a" "$b" "$c" > "$log" 2>&1
  elif [ -n "$b" ]; then UX_CAPTURE="$O/$name/files" timeout 900 node -r "$T/capture.cjs" "test/$name.cjs" "$a" "$b" > "$log" 2>&1
  else UX_CAPTURE="$O/$name/files" timeout 900 node -r "$T/capture.cjs" "test/$name.cjs" "$a" > "$log" 2>&1; fi
  printf '%-11s exit %-3s pass %-4s fail %-3s files %s\n' "$name" "$?" "$(grep -c '^ *✓' "$log")" "$(grep -c '^ *✗' "$log")" "$(ls "$O/$name/files" | wc -l)"
}
export -f one; export O B T
xargs -a "$O/_suites.txt" -d '\n' -P 4 -I{} bash -c 'one "$1"' _ {} | tee "$O/_summary.txt"
echo "$(awk '{s+=$NF} END {print s}' "$O/_summary.txt") files kept from $(wc -l < "$O/_summary.txt") suites"
