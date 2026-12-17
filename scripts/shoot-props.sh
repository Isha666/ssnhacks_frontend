#!/usr/bin/env bash
# Screenshot each 3D prop in real Chrome (agent-browser). Usage: scripts/shoot-props.sh <outdir> [url]
set -e
out=${1:?outdir}; url=${2:-http://127.0.0.1:5199/}
mkdir -p "$out"
agent-browser set viewport 1440 900 >/dev/null 2>&1 || true
agent-browser open "$url" >/dev/null
sleep 2
for i in 0 1 2 3 4 5 6; do
  agent-browser eval "(()=>{const e=document.querySelectorAll('.prop-viewport')[$i];e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round).join(',')})()" > "$out/rect-$i.txt"
  sleep 4
  agent-browser screenshot "$out/prop-$i.png" >/dev/null
done
agent-browser console 2>/dev/null | grep -iE "error|warn" | head -20 || true
