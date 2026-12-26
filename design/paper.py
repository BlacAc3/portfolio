"""
Makes the page backgrounds: a sheet of handmade paper for light mode and a black
one for dark mode. Long fibres lie in a soft, cloudy sheet, lit from the upper
left like everything else. Each tile repeats without a seam, and averages
exactly to the page's ground colour.

    python design/paper.py      (needs numpy and Pillow)
"""

import math
import os

import numpy as np
from PIL import Image, ImageDraw

N = 1200  # pixels; shown at half size, so it stays sharp on fine screens
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../public/paper")
rng = np.random.default_rng(12)


def cloud(size, power, low=1.0):
    """Noise that wraps round, as large as `size` pixels at its coarsest."""
    f = np.hypot(*np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N))
    top = N / size
    amp = np.where(f < low, 0, 1 / (1 + (f / top) ** power))
    v = np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * amp).real
    return v / v.std()


def fibres(count, length, width, bend):
    """Hair-fine curved strands, drawn on a sheet that wraps round."""
    k = 2
    img = Image.new("L", (N * k, N * k))
    d = ImageDraw.Draw(img)
    for _ in range(count):
        x, y = rng.random(2) * N
        a, turn = rng.random() * math.tau, 0.0
        n = int(length * rng.lognormal(0, 0.45) / 6)
        pts = []
        for _ in range(n):
            pts.append((x, y))
            turn = turn * 0.9 + rng.normal(0, bend)
            a += turn
            x, y = x + 6 * math.cos(a), y + 6 * math.sin(a)
        shade, w = int(rng.uniform(70, 255)), max(1, round(width * k * rng.uniform(0.6, 1.4)))
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                d.line([((px + ox) * k, (py + oy) * k) for px, py in pts], fill=shade, width=w, joint="curve")
    return np.asarray(img.resize((N, N), Image.LANCZOS), float) / 255


def soft(v, r):
    """A blur that wraps round."""
    f = np.hypot(*np.meshgrid(np.fft.fftfreq(N), np.fft.fftfreq(N)))
    return np.fft.ifft2(np.fft.fft2(v) * np.exp(-2 * (math.pi * f * r) ** 2)).real


def lit(h):
    """Slope towards the light at the upper left."""
    return (h - np.roll(h, (1, 1), (0, 1))) * -1


long_, short = fibres(150, 330, 1.5, 0.018), fibres(1500, 70, 1.0, 0.05)
mist, tooth = cloud(170, 2.6), cloud(5, 3)
relief = lit(soft(long_, 1.1) * 3.4 + soft(short, 0.8) * 1.5 + tooth * 0.42)


def sheet(name, ground, amounts, warm):
    m, r, f, s = amounts
    v = mist * m - relief * r + soft(long_, 0.7) * f + soft(short, 0.6) * s
    v -= v.mean()
    tint = np.stack([v * w for w in warm], -1)
    px = np.array(ground, float) + tint + rng.uniform(-0.5, 0.5, (N, N, 1))
    img = Image.fromarray(np.clip(px.round(), 0, 255).astype(np.uint8))
    path = os.path.join(OUT, name + ".webp")
    img.save(path, quality=86, method=6)
    a = np.asarray(Image.open(path).convert("RGB"), float)
    print(name, os.path.getsize(path) // 1024, "KB  mean", a.mean((0, 1)).round(1), " spread", a.std((0, 1)).round(2), " darkest", a.min((0, 1)), " lightest", a.max((0, 1)))


sheet("light", (0xEE, 0xF0, 0xE6), (1.0, 7.0, 7.5, 3.4), (1.0, 0.98, 1.06))
sheet("dark", (0x0F, 0x0D, 0x0C), (0.65, 4.2, 8.5, 3.2), (1.0, 0.95, 0.9))
