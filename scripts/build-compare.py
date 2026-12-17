"""Crop each prop from before/after 2x screenshots and build a compare page.
Usage: build-compare.py <before_dir> <after_dir> <out_dir>"""
import sys, html
from PIL import Image
before, after, out = sys.argv[1:4]
NAMES = ["Prizes: reward mechanism", "Tracks: five lab capsules (rebuilt from scratch)",
         "Timeline: time engine and clock (clock rebuilt from scratch)", "Registration: ink printer",
         "Submit: uplink capsule", "FAQ: oracle crystal", "Contact: signal beacon"]
NOTES = [
  "Numerals and coins were cream plastic with a glow; now real gold with reflections. Rounded coin rims.",
  "New thick glass with bright rounded rims (clear face-on, reflective at edges), machined chrome hoods, stepped bases, hex bolts, LED seams.",
  "New clock: chrome case and stepped bezel, domed glass, brushed dial with raised chrome markers, tapered hands, brass gear. Drums shade properly.",
  "Chrome now reflects the studio instead of looking black; rounded feet and tank rings; brushed roller.",
  "Chrome reflections; pedestal discs have rounded machined edges instead of razor-sharp ones.",
  "Chrome reflections; rounded pedestal edges catch thin highlight lines.",
  "Infinity loop reads as polished chrome; rounded pedestal edges.",
]
pad = 40
cards = []
for i in range(7):
    x, y, w, h = map(int, open(f"{after}/rect-{i}.txt").read().strip().strip('"').split(','))
    box = tuple(int(v * 2) for v in (max(x - pad, 0), max(y - pad, 0), min(x + w + pad, 1440), min(y + h + pad, 900)))
    for tag, src in (("before", before), ("after", after)):
        Image.open(f"{src}/full-{i}.png").convert("RGB").crop(box).save(f"{out}/{i}-{tag}.png")
    a = Image.open(f"{out}/{i}-before.png"); b = Image.open(f"{out}/{i}-after.png")
    sbs = Image.new("RGB", (a.width * 2 + 16, a.height), "white")
    sbs.paste(a, (0, 0)); sbs.paste(b, (a.width + 16, 0)); sbs.save(f"{out}/{i}-side-by-side.png")
    cards.append(f"""
<section>
  <h2>{i+1}. {html.escape(NAMES[i])}</h2>
  <p class="note">{html.escape(NOTES[i])}</p>
  <div class="pair">
    <figure><figcaption>BEFORE (main)</figcaption><img src="{i}-before.png"></figure>
    <figure><figcaption>AFTER (feat/3d-realism)</figcaption><img src="{i}-after.png"></figure>
  </div>
  <p class="hint">Drag across the image to wipe between before and after:</p>
  <div class="wipe" style="aspect-ratio:{a.width}/{a.height}">
    <img src="{i}-after.png"><div class="top"><img src="{i}-before.png"></div><div class="bar"></div>
    <span class="tag l">BEFORE</span><span class="tag r">AFTER</span>
  </div>
</section>""")
page = f"""<!doctype html><meta charset="utf-8"><title>3D props: before vs after</title>
<style>
body{{background:#0b0b10;color:#eee;font:16px/1.5 system-ui,sans-serif;margin:0;padding:32px;max-width:1500px;margin:auto}}
h1{{font-size:28px}} h2{{font-size:22px;margin:48px 0 4px}} .note{{color:#bbb;margin:0 0 12px}} .hint{{color:#888;font-size:14px}}
.pair{{display:grid;grid-template-columns:1fr 1fr;gap:12px}} figure{{margin:0}} figure img{{width:100%;display:block;border-radius:8px}}
figcaption{{font-weight:700;letter-spacing:.08em;font-size:13px;margin-bottom:6px;color:#ff9}}
figure:last-child figcaption{{color:#8f8}}
.wipe{{position:relative;width:100%;max-width:1100px;cursor:ew-resize;user-select:none;border-radius:8px;overflow:hidden}}
.wipe>img,.wipe .top img{{position:absolute;inset:0;width:100%;height:100%;display:block}}
.wipe .top{{position:absolute;inset:0;width:50%;overflow:hidden}} .wipe .top img{{width:auto;height:100%;max-width:none}}
.bar{{position:absolute;top:0;bottom:0;left:50%;width:3px;background:#fff;box-shadow:0 0 8px #000}}
.tag{{position:absolute;top:8px;background:#000a;padding:2px 8px;border-radius:4px;font-size:12px;font-weight:700}} .tag.l{{left:8px;color:#ff9}} .tag.r{{right:8px;color:#8f8}}
</style>
<h1>3D props: before vs after</h1>
<p>Same viewport (1440×900 at 2× pixel density), same scroll position, real Chrome. Left/BEFORE is <code>main</code>, right/AFTER is <code>feat/3d-realism</code>. Animated parts (coins, clock hands, particles) are mid-motion, so their exact positions differ.</p>
{''.join(cards)}
<script>
document.querySelectorAll('.wipe').forEach(w=>{{const top=w.querySelector('.top'),bar=w.querySelector('.bar'),img=top.querySelector('img');
const fit=()=>{{img.style.width=w.clientWidth+'px'}};fit();addEventListener('resize',fit);
const set=x=>{{const r=w.getBoundingClientRect();const p=Math.min(Math.max((x-r.left)/r.width,0),1)*100;top.style.width=p+'%';bar.style.left=p+'%'}};
w.addEventListener('pointermove',e=>set(e.clientX));w.addEventListener('pointerdown',e=>set(e.clientX));}});
</script>"""
open(f"{out}/index.html", "w", encoding="utf-8").write(page)
print("ok")
