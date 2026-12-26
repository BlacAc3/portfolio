"""
Marks for changing between dark and light: a dry brush, and the air behind a
racing car. The marks are only shapes; the pages show through them.

A brush leaves white streaks because each bristle runs out of ink on its own
and the paper's grain catches what is left. So: bristles, each with its own
load, running down along the stroke; then paper height decides where the
last of it lands.

  python design/wipe.py outdir car.png brush.png
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageFilter

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(41)


def soft(shape, sx, sy):
    """Noise blurred by sx, sy pixels, evenly spread from 0 to 1."""
    f = np.fft.rfft2(rng.standard_normal(shape))
    fx, fy = np.fft.rfftfreq(shape[1]), np.fft.fftfreq(shape[0])[:, None]
    n = np.fft.irfft2(f * np.exp(-2 * np.pi**2 * ((fx * sx) ** 2 + (fy * sy) ** 2)), shape)
    r = np.empty(n.size)
    r[np.argsort(n, axis=None)] = np.linspace(0, 1, n.size)
    return r.reshape(shape)


def ramp(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def save(name, a, q):
    a = np.clip(a * 255, 0, 255).astype(np.uint8)
    im = Image.fromarray(np.dstack([np.zeros_like(a)] * 3 + [a]), "RGBA")
    im.save(out / name, "WEBP", quality=1, alpha_quality=q, method=6)
    print(name, im.size, round((out / name).stat().st_size / 1024, 1), "KB", "covers", round(a.mean() / 255, 2))


# --------------------------------------------------------------- dry brush
W, H = 1360, 850
y, x = np.mgrid[0:H, 0:W].astype(float)
# One wide brush; its tufts carry the paint in uneven bands, and all follow the same slight wander of the hand.
bands = [(0.115, 0.36), (0.375, 0.34), (0.635, 0.37), (0.895, 0.33)]
paper = 0.55 * soft((H, W), 1.0, 0.8) + 0.45 * soft((H, W), 3.2, 2.2)
ink = np.zeros((H, W))
for mid, tall in bands:
    arc = (mid + 0.012 * np.sin(x / W * 5.2 + 0.6)) * H
    v = (y - arc) / (tall * H) + 0.5
    row = np.clip((v * tall * H).astype(int), 0, H - 1)
    # Bristles gather in tufts, so hairlines sit inside wider bands.
    hair = 0.36 * soft((H, W), 420, 0.9) + 0.34 * soft((H, W), 520, 3.0) + 0.30 * soft((H, W), 700, 11)
    hair = np.take_along_axis(hair, row, axis=0)
    load = hair * 1.25 - 0.10 - 0.20 * (x / W) + 0.10 * np.sin(x / W * 5 + mid * 9)
    # The heel and toe of the brush press hardest; past them there is nothing.
    edge = ramp(v, -0.02, 0.05) * ramp(-v, -1.02, -0.95)
    load = (load + 0.10 * np.exp(-((v - 0.07) / 0.05) ** 2) + 0.07 * np.exp(-((v - 0.93) / 0.05) ** 2)) * edge
    ink = np.maximum(ink, load)
dry = ink - 0.46 * (paper - 0.5)
save("dry.webp", ramp(dry, 0.50 - 0.035, 0.50 + 0.035), 45)

# White paint keeps the furrows of the bristles, lit from above.
ridge = ink - np.roll(ink, 1, axis=0)
ridge = np.clip(ridge / (ridge.std() * 2.5), -1, 1)
tone = 251 + 4 * np.minimum(ridge, 0.6) - 7 * np.clip(0.45 - ink, 0, 0.45)
Image.fromarray(np.clip(np.dstack([tone, tone, tone - 2.5]), 0, 255).astype(np.uint8)).save(out / "paint.webp", "WEBP", quality=60, method=6)
print("paint.webp", round((out / "paint.webp").stat().st_size / 1024, 1), "KB")

# Where the hair touches: solid behind, a slightly ragged line in front, at two thirds of the picture.
W2, H2 = 1500, 1000
x2 = np.arange(W2) / W2 * 1.5
tip = 0.45 * soft((H2, 1), 1, 1.0) + 0.55 * soft((H2, 1), 1, 7)
save("touch.webp", 1 - ramp(x2[None, :], 1.004 + 0.016 * tip, 1.012 + 0.016 * tip), 70)

# ------------------------------------------------------------- slipstream
# Behind the car the air opens out: a wedge from its width to the whole screen, torn into streaks by speed.
W3, H3 = 1400, 800
yy, xx = np.mgrid[0:H3, 0:W3].astype(float)
u = xx / W3            # 0 at the car's tail, 1 where the screen is all new
v = np.abs(yy / H3 - 0.5) * 2
rag = 0.30 * soft((H3, W3), 260, 1.3) + 0.36 * soft((H3, W3), 330, 5) + 0.34 * soft((H3, W3), 420, 26) - 0.5
half = 0.13 + 1.05 * np.clip(u / 0.86, 0, 1) ** 1.35
k = (half - v) + rag * (0.10 + 0.55 * np.sin(np.pi * np.clip(u, 0, 1)) ** 0.8)
wake = ramp(k, -0.05, 0.07)
wake *= ramp(u + 0.10 * rag, 0.0, 0.05)
wake = np.maximum(wake, ramp(u, 0.90, 0.985))
save("wake.webp", wake, 70)

# ------------------------------------------------------------- the car
car = Image.open(sys.argv[2]).convert("RGBA")
car.save(out / "car.webp", "WEBP", quality=86, alpha_quality=90, method=6)
print("car", car.size, round((out / "car.webp").stat().st_size / 1024, 1), "KB")

# ----------------------------------------------------------- the brush
# With its own soft shadow, down and to the right of it, as the light on the site falls.
im = Image.open(sys.argv[3]).convert("RGBA")
sheet = Image.new("RGBA", (im.width + 80, im.height + 60))
dark = Image.new("RGBA", sheet.size, (18, 14, 10, 0))
a = Image.new("L", sheet.size)
a.paste(im.getchannel("A"), (26, 30))
near = a.filter(ImageFilter.GaussianBlur(10)).point(lambda v: int(v * 0.34))
b = Image.new("L", sheet.size)
b.paste(im.getchannel("A"), (44, 46))
far = b.filter(ImageFilter.GaussianBlur(24)).point(lambda v: int(v * 0.30))
dark.putalpha(ImageChops.add(near, far))
sheet.alpha_composite(dark)
sheet.alpha_composite(im, (0, 0))
sheet = sheet.resize((sheet.width * 3 // 4, sheet.height * 3 // 4), Image.LANCZOS)
sheet.save(out / "brush.webp", "WEBP", quality=84, alpha_quality=88, method=6)
print("brush", sheet.size, round((out / "brush.webp").stat().st_size / 1024, 1), "KB")
