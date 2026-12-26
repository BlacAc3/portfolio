"""A small hinoki chest: finger-jointed corners, three drawers faced in hand-sewn leather. One unit is about 40 mm."""
from kit import *

W, D, H, T = 1.22, 0.80, 1.86, 0.10  # half width, half depth, height, thickness of the boards
PER, THREAD = 0.0845, 0.0092  # 3.38 mm between holes
FOOT = 0.13
ROWS = [("Top", 1.375, 1.725), ("Middle", 0.875, 1.315), ("Bottom", 0.265, 0.815)]


def fingers(n, first):
    """Which stretches along y belong to this board, from front to back."""
    step = 2 * D / n
    return [(-D + i * step, -D + (i + 1) * step) for i in range(n) if i % 2 == first]


def leather(m, name, z0, z1, y):
    """The front: soft leather drawn over a board, sewn round and pulled down where the needle went."""
    hw, hh, cz = W - T - 0.052, (z1 - z0) / 2 - 0.020, (z0 + z1) / 2
    inset, rad = 0.068, 0.075
    w, h = hw - inset, hh - inset
    # The seam: a rounded rectangle, sampled finely enough to turn its corners.
    ring = [(x, cz + v) for x, v in list(rrect(w, h, rad, n=6).exterior.coords)]
    path = [(x, y, z) for x, z in ring]
    threads, holes = seam(path, PER, THREAD, (0, -1, 0), slant=0.055, fill=0.84)
    flat = [(q.x, q.z) for q in holes]

    def dist(x, z):
        qx, qz = abs(x) - w + rad, abs(z - cz) - h + rad
        return math.hypot(max(qx, 0), max(qz, 0)) + min(max(qx, qz), 0) - rad

    def at(u, v):
        x, z = (u * 2 - 1) * hw, cz + (v * 2 - 1) * hh
        edge = min(hw - abs(x), hh - abs(z - cz))
        # Turned over at the edge, then a cushion inside the seam.
        lift = 0.040 * (1 - max(0, 1 - edge / 0.040) ** 2.4)
        d = dist(x, z)
        lift += 0.030 * (1 - math.exp(-max(-d, 0) / 0.10))
        lift -= 0.013 * math.exp(-((d / 0.020) ** 2))
        if abs(d) < 0.05:
            near = min((x - a) ** 2 + (z - b) ** 2 for a, b in flat)
            lift -= 0.014 * math.exp(-near / 0.00016)
        return (x, y - lift, z)

    m.add(surface(168, round(168 * hh / hw), at, back=(0, 0.03, 0)), "LeatherGreen", name, seed=0.31 + cz * 0.2)
    for t in threads:
        me = t
        me.transform(Matrix.Translation((0, -0.031, 0)))
        m.add(me, "Thread", name, "own")
    # A tongue of the tan hide to pull by: folded, sewn through, pinned with brass.
    s = 0.105
    prof = [(-0.035, 0.150), (-0.075, 0.148), (-0.082, 0.05), (-0.125, -0.03), (-0.215, -0.085), (-0.262, -0.105), (-0.285, -0.128), (-0.262, -0.150), (-0.215, -0.138), (-0.120, -0.085), (-0.066, -0.015), (-0.052, 0.05)]
    strap = Polygon([(a, b) for a, b in prof]).buffer(0.012, quad_segs=4)
    m.add(moved(slab(rounded(strap, 0.008), -s, s, 0.010, 3), 0, y, cz, rx=math.pi / 2, rz=math.pi / 2), "LeatherTan", name, seed=0.62)
    m.add(moved(lathe([(0, 0), (0.040, 0, 0.006), (0.040, 0.012, 0.010), (0.020, 0.024, 0.010), (0, 0.025)], 32), 0, y - 0.085, cz + 0.095, rx=math.pi / 2), "Brass", name, uv="round", axis="y", centre=(0, 0, cz + 0.095))
    for x in (-s + 0.026, s - 0.026):
        for me in seam([(x, y - 0.087, cz + 0.128), (x, y - 0.090, cz + 0.045)], 0.05, 0.0070, (0, -1, 0), 0.05, 0.8)[0]:
            m.add(me, "Thread", name, "own")


def make():
    m = Model("chest")
    m.pivot("Body")
    m.lift = 0.0
    z0, z1 = FOOT, FOOT + H - 0.13
    # Sides and top meet in fingers, so the end grain of one shows on the face of the other.
    n = 9
    for s in (-1, 1):
        side = union(_rect(-D, D, z0 + T, z1 - T), *[_rect(a, b, z1 - T - 0.001, z1) for a, b in fingers(n, 0)], *[_rect(a, b, z0, z0 + T + 0.001) for a, b in fingers(n, 0)])
        m.add(moved(slab(side, -T / 2, T / 2, 0.006, 2), s * (W - T / 2), 0, 0, rx=math.pi / 2, rz=math.pi / 2), "HinokiZ", seed=0.12 + 0.3 * (s + 1))
    for z, k in ((z1 - T, 0.44), (z0, 0.81)):
        top = union(_rect(-W + T, W - T, -D, D), *[_rect(x0, x1, a, b) for a, b in fingers(n, 1) for x0, x1 in ((-W, -W + T + 0.001), (W - T - 0.001, W))])
        m.add(slab(top, z, z + T, 0.006, 2), "HinokiX", seed=k)
    m.add(moved(slab(_rect(-W + T, W - T, z0 + T, z1 - T), 0, 0.05, 0), 0, D - 0.01, 0, rx=math.pi / 2), "HinokiX", seed=0.27)
    for z in (0.840, 1.340):
        m.add(slab(_rect(-W + T - 0.005, W - T + 0.005, -D + 0.035, D - 0.06), z - 0.022, z + 0.022, 0.005, 2), "HinokiX", seed=0.55 + z * 0.2)
    # A recessed foot in dark elm.
    m.add(slab(_rect(-W + 0.09, W - 0.09, -D + 0.09, D - 0.09).difference(_rect(-W + 0.22, W - 0.22, -D + 0.22, D - 0.22)), 0, FOOT + 0.004, 0.008, 2), "ElmX", seed=0.4)
    for i, (name, a, b) in enumerate(ROWS):
        m.pivot(name)
        a, b = a + 0.010, b - 0.010
        x = W - T - 0.014
        front = -D + 0.052
        m.add(moved(slab(_rect(-x, x, a, b), -0.035, 0.035, 0.007, 2), 0, front, 0, rx=math.pi / 2), "HinokiX", name, seed=0.2 + i * 0.23)
        back = D - 0.16
        for s in (-1, 1):
            m.add(moved(slab(_rect(front, back, a, b - 0.05), -0.025, 0.025, 0.005, 2), s * (x - 0.03), 0, 0, rx=math.pi / 2, rz=math.pi / 2), "HinokiY", name, seed=0.35 + s * 0.1 + i * 0.1)
        m.add(moved(slab(_rect(-x + 0.05, x - 0.05, a, b - 0.05), -0.025, 0.025, 0.005, 2), 0, back - 0.03, 0, rx=math.pi / 2), "HinokiX", name, seed=0.66)
        m.add(slab(_rect(-x + 0.04, x - 0.04, front, back - 0.03), a + 0.02, a + 0.045, 0), "HinokiX", name, seed=0.9)
        # Sheets of paper lying in it, not quite square.
        for k in range(5):
            m.add(moved(slab(_rect(-0.62, 0.62, -0.42, 0.42), 0, 0.012, 0.003, 1), 0.10 + 0.03 * math.sin(k * 2.1 + i), 0.02 + 0.02 * math.cos(k * 1.7), a + 0.047 + k * 0.0135, rz=0.05 * math.sin(k * 3.3 + i * 2)), "Paper", name, seed=0.1 * k)
        leather(m, name, a, b, front - 0.036)
    return m


def _rect(x0, x1, y0, y1):
    return Polygon([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])


SETTINGS = dict(size=2048, floor=2.2, samples=64)
