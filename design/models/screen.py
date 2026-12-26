"""A hinoki lattice screen, half as wide again as its opening, before a small moss garden. One unit is about 150 mm."""
from kit import *

W, H, Y = 1.62, 2.36, 0.0


def box(x0, x1, y0, y1, z0, z1, bevel=0.010):
    return slab(rrect((x1 - x0) / 2, (y1 - y0) / 2, 0.002, (x0 + x1) / 2, (y0 + y1) / 2, n=1), z0, z1, bevel, 2)


def panel(m, x0, x1, y, name, seed):
    """Stiles and rails, a board below, paper above, and a fine lattice halved together in front of it."""
    z0, z1, s = 0.165, H - 0.115, 0.075
    for i, x in enumerate((x0, x1 - s)):
        m.add(box(x, x + s, y - 0.034, y + 0.034, z0, z1), "HinokiZ", name, seed=seed + i * 0.13)
    for i, (a, b) in enumerate(((z0, z0 + 0.10), (0.62, 0.685), (z1 - 0.085, z1))):
        m.add(box(x0 + s - 0.002, x1 - s + 0.002, y - 0.030, y + 0.030, a, b), "HinokiX", name, seed=seed + 0.3 + i * 0.11)
    m.add(box(x0 + s, x1 - s, y - 0.008, y + 0.008, z0 + 0.09, 0.63, 0.002), "HinokiX", name, seed=seed + 0.71)
    a, b, lo, hi = x0 + s, x1 - s, 0.685, z1 - 0.085
    for i in range(1, 5):
        x = a + (b - a) * i / 5
        m.add(box(x - 0.0105, x + 0.0105, y - 0.027, y - 0.002, lo - 0.004, hi + 0.004, 0.003), "HinokiZ", name, seed=(seed + i * 0.17) % 1)
    for i in range(1, 7):
        z = lo + (hi - lo) * i / 7
        m.add(box(a - 0.004, b + 0.004, y - 0.025, y - 0.002, z - 0.0105, z + 0.0105, 0.003), "HinokiX", name, seed=(seed + i * 0.19) % 1)
    m.add(box(a - 0.01, b + 0.01, y - 0.0015, y + 0.0015, lo - 0.01, hi + 0.01, 0), "Pane", name, seed=seed)


def make():
    m = Model("screen")
    m.pivot("Body")
    m.pivot("Panel")
    # Sill, head and posts, with two grooved tracks.
    sill = box(-W - 0.10, W + 0.10, -0.20, 0.24, 0, 0.150, 0.016)
    m.add(sill, "HinokiX", seed=0.21)
    for y in (-0.135, -0.022, 0.094):
        m.add(box(-W, W, y - 0.018, y + 0.018, 0.146, 0.178, 0.005), "HinokiX", seed=0.4 + y)
    m.add(box(-W - 0.16, W + 0.16, -0.175, 0.175, H - 0.13, H + 0.03, 0.016), "HinokiX", seed=0.63)
    for s in (-1, 1):
        m.add(box(s * W - 0.075, s * W + 0.075, -0.145, 0.145, 0.146, H - 0.126, 0.014), "HinokiZ", seed=0.5 + 0.2 * s)
    panel(m, -0.02, W - 0.075, 0.038, "Body", 0.17)
    panel(m, -W + 0.075, 0.075, -0.080, "Panel", 0.52)
    # A tan leather pull, sewn round and set into the stile.
    px, pz, y = 0.036, 1.10, -0.118
    m.add(moved(slab(rrect(0.027, 0.135, 0.022), 0, 0.012, 0.005, 3), px, y + 0.006, pz, rx=math.pi / 2), "LeatherTan", "Panel", seed=0.4)
    path = [(px + a, y - 0.006, pz + b) for a, b in rrect(0.019, 0.127, 0.016, n=4).exterior.coords]
    for t in seam(path, 0.0300, 0.0033, (0, -1, 0), 0.05, 0.8)[0]:
        m.add(t, "Thread", "Panel", "own")

    # The garden behind it: a shallow elm tray of moss, two stones and young bamboo.
    m.add(box(-W + 0.02, W - 0.02, 0.27, 1.22, 0, 0.135, 0.014), "ElmX", seed=0.3)

    def moss(u, v):
        x, y_ = (u * 2 - 1) * (W - 0.08), 0.32 + v * 0.85
        edge = min(1, min(u, 1 - u, v, 1 - v) * 9)
        h = 0.10 + 0.17 * math.exp(-((x + 0.95) / 0.55) ** 2 - ((y_ - 0.85) / 0.34) ** 2) + 0.10 * math.exp(-((x - 0.75) / 0.6) ** 2 - ((y_ - 0.8) / 0.3) ** 2)
        return (x, y_, 0.125 + (h + 0.010 * math.sin(x * 9 + y_ * 7) + 0.008 * math.sin(x * 23 - y_ * 17)) * edge ** 0.5)

    m.add(surface(90, 30, moss), "Moss", seed=0.2)
    for x, y_, size, sd in ((-0.42, 0.55, (0.25, 0.18, 0.17), 3.1), (-1.18, 0.50, (0.15, 0.12, 0.10), 8.4)):
        m.add(moved(rock(size, sd), x, y_, 0.19), "Stone", seed=sd / 10)
    import random

    rnd = random.Random(5)
    for k, (x, y_, top, lean) in enumerate(((-1.12, 0.88, 2.22, 0.10), (-0.86, 0.98, 2.02, -0.05), (-0.60, 0.92, 1.66, 0.12), (0.62, 0.98, 1.9, 0.08), (0.98, 0.90, 1.5, -0.08))):
        r = 0.027 - k * 0.0015
        joints = [0.22 + (top - 0.22) * (i / 6) ** 0.92 for i in range(7)]
        at = lambda z: (x + lean * ((z - 0.2) / 2) ** 1.6, y_, z)
        for i, (a, b) in enumerate(zip(joints, joints[1:])):
            q = r * (1 - i * 0.09)
            m.add(rod(at(a), at(b), q, q * 0.95, 14, 0.003), "BambooZ", seed=0.08 * k + 0.05 * i)
            m.add(moved(lathe([(0, 0), (q * 1.22, 0, 0.004), (q * 1.22, 0.012, 0.004), (0, 0.013)], 14), *at(b - 0.006)), "BambooZ", seed=0.4)
            if i < 1:
                continue
            for n in range(5):
                size = 0.20 + rnd.random() * 0.17
                leaf = blade(size, size * 0.105, 0.35 + rnd.random() * 0.5)
                turn = rnd.random() * TAU
                c = at(b)
                m.add(moved(moved(leaf, 0.05, 0, 0, ry=0.25 + rnd.random() * 0.5), c[0], c[1], c[2], rz=turn), "Leaf", seed=rnd.random())
    return m


SETTINGS = dict(size=2048, floor=2.2, samples=48, hide_floor=("Panel",))
