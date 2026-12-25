"""Bakes the small material tiles used by src/components/materials.css.

    python scripts/textures/bake.py <folder with the Poly Haven 1k sets> src/assets/materials

Every tile is grey around 50 %, so CSS can lay it over any colour with
background-blend-mode without shifting that colour. Sources: SOURCES.md there.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
rng = np.random.default_rng(24)


def load(name, box, size, file="color.jpg"):
    im = Image.open(SRC / f"{name}-1k" / file).convert("L").crop(box)
    return np.asarray(im.resize((size, size), Image.LANCZOS), float)


def wrap_blur(a, r):
    """Blur that treats the picture as already tiled."""
    n = len(a)
    im = Image.fromarray(np.tile(a, (3, 3)).astype("float32"), "F")
    k = np.fft.fftfreq(n)
    kernel = np.exp(-2 * (np.pi * r) ** 2 * (k[:, None] ** 2 + k[None] ** 2))
    return np.real(np.fft.ifft2(np.fft.fft2(a) * kernel)) if im else a


def tileable(a, edge):
    """Cross-fades opposite edges, so the tile repeats without a seam."""
    a = a - a.mean()
    n = len(a) - edge
    w = np.linspace(0, 1, edge)
    w = w * w * (3 - 2 * w)
    for _ in range(2):
        a = a.T.copy()
        a[:, :edge] = a[:, :edge] * np.sqrt(w) + a[:, n:] * np.sqrt(1 - w)
    return a[:n, :n]


def save(name, a, contrast, quality, keep=12, limit=3.2):
    a = a - wrap_blur(a, keep)  # no large blotches: they show the repeat
    a = a / (a.std() + 1e-6) * contrast
    a = np.clip(128 + np.clip(a, -limit * contrast, limit * contrast), 0, 255)
    path = OUT / f"{name}.webp"
    Image.fromarray(a.astype("uint8")).save(path, quality=quality, method=6)
    print(path.name, path.stat().st_size, a.shape)


def paper(n=256):
    """Cotton rag: real tooth from a fine-grained surface, plus drawn fibres."""
    s = 4
    big = Image.new("L", (n * s, n * s), 128)
    for _ in range(120):
        x, y, t = rng.uniform(0, n * s, 2).tolist() + [rng.uniform(0, np.pi)]
        bend, shade = rng.normal(0, 0.35), int(rng.choice([96, 108, 150, 164]))
        pts = []
        for _ in range(int(rng.integers(5, 16))):
            pts.append((x, y))
            x, y, t = x + np.cos(t) * 5, y + np.sin(t) * 5, t + bend * 0.3
        for ox in (-n * s, 0, n * s):
            for oy in (-n * s, 0, n * s):
                ImageDraw.Draw(big).line([(px + ox, py + oy) for px, py in pts], fill=shade, width=3)
    fibres = np.asarray(big.resize((n, n), Image.LANCZOS), float) - 128
    tooth = tileable(load("leather_white", (100, 100, 740, 740), n + 32, "displacement.jpg"), 32)
    tooth = (tooth - tooth.mean()) / tooth.std()
    cloud = wrap_blur(rng.normal(0, 1, (n, n)), 5)
    return tooth * 9 + fibres * 0.8 + cloud / cloud.std() * 2


def brushed(n=256):
    """Brushed along x: long scratches, each with its own depth."""
    a = rng.normal(0, 1, (n, n))
    k = np.fft.fftfreq(n)
    f = np.fft.fft(a, axis=1)
    fine = np.real(np.fft.ifft(f * np.exp(-2 * (np.pi * 26 * k) ** 2), axis=1))
    long = np.real(np.fft.ifft(f * np.exp(-2 * (np.pi * 90 * k) ** 2), axis=1))
    return fine / fine.std() + 0.8 * np.roll(long, 7, 0) / long.std()


OUT.mkdir(parents=True, exist_ok=True)
save("paper", paper(), 13, 50, 3)
save("brushed", brushed(), 17, 40)
save("hide", tileable(load("fabric_leather_02", (430, 40, 1010, 620), 352), 48), 20, 48, 10)
# Turned, so the cleft lines run along the tablets.
save("slate", tileable(load("slate_floor", (605, 447, 755, 597), 296), 40).T, 11, 50, 9, 2.2)
save("enamel", tileable(load("blue_metal_plate", (318, 60, 770, 512), 336), 48), 8, 50, 6, 1.5)
