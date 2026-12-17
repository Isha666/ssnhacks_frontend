"""Side-by-side before/after crops of each prop. Usage: compare-props.py <before_dir> <after_dir> <out.png>"""
import sys
from PIL import Image
before, after, out = sys.argv[1:4]
rows = []
for i in range(7):
    x, y, w, h = map(int, open(f"{after}/rect-{i}.txt").read().strip().strip('"').split(','))
    box = (max(x, 0), max(y, 0), x + w, y + h)
    a = Image.open(f"{before}/prop-{i}.png").convert('RGB').crop(box)
    b = Image.open(f"{after}/prop-{i}.png").convert('RGB').crop(box)
    s = 300 / h
    a = a.resize((int(w * s), 300)); b = b.resize((int(w * s), 300))
    row = Image.new('RGB', (a.width * 2 + 10, 300), 'white')
    row.paste(a, (0, 0)); row.paste(b, (a.width + 10, 0))
    rows.append(row)
W = max(r.width for r in rows)
sheet = Image.new('RGB', (W, sum(r.height + 8 for r in rows)), 'white')
yy = 0
for r in rows:
    sheet.paste(r, (0, yy)); yy += r.height + 8
sheet.save(out)
