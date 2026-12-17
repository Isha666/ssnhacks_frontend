#!/usr/bin/env bash
# Capture all 7 props at 2x from a URL. Usage: shoot-compare.sh <outdir> <url>
set -e
out=${1:?outdir}; url=${2:?url}
mkdir -p "$out"
agent-browser close >/dev/null 2>&1 || true
agent-browser set viewport 1440 900 2 >/dev/null
agent-browser open "$url" >/dev/null
sleep 3
for i in 0 1 2 3 4 5 6; do
  agent-browser eval "(()=>{const e=document.querySelectorAll('.prop-viewport')[$i];e.scrollIntoView({block:'center'});return 1})()" >/dev/null
  sleep 5
  agent-browser eval "(()=>{const r=document.querySelectorAll('.prop-viewport')[$i].getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round).join(',')})()" > "$out/rect-$i.txt"
  agent-browser screenshot "$out/full-$i.png" >/dev/null
done
