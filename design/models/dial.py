"""A rev counter built like a watch: knurled bezel, copper ring, sunken face with applied markers, a window onto two gears. One unit is its radius."""
from kit import *

WIN = (0.0, -0.45)
FROM, SWEEP = 135, 270  # degrees, clockwise from the right, as on the page


def cog(r, teeth, hub, spokes, w):
    pts = []
    for i in range(teeth):
        for f, q in ((0.10, r), (0.32, r + 0.016), (0.62, r + 0.016), (0.84, r)):
            a = (i + f) * TAU / teeth
            pts.append((q * math.cos(a), q * math.sin(a)))
    c = Polygon(pts).difference(disc(r * 0.80, n=48))
    return union(c, disc(hub, n=32), *[line([(0, 0), (r * 0.86 * math.cos(a), r * 0.86 * math.sin(a))], w, 3, "flat") for a in [i * TAU / spokes for i in range(spokes)]])


def make():
    m = Model("dial")
    for n in ("Body", "Needle"):
        m.pivot(n)
    a, b = (WIN[0] - 0.065, WIN[1] - 0.02), (WIN[0] + 0.0915, WIN[1] + 0.045)
    m.pivot("GearA", (*a, 0))
    m.pivot("GearB", (*b, 0))

    def coin(t, r, z):
        f = min(1, max(0, (r - 0.945) / 0.03)) * min(1, max(0, (0.37 - z) / 0.03))
        return -0.011 * f * (0.5 + 0.5 * math.cos(t * 96))

    m.add(lathe([(0.0, 0.0), (0.985, 0.0), (0.985, 0.35, 0.03), (0.955, 0.385, 0.02), (0.895, 0.385, 0.015), (0.866, 0.335, 0.01), (0.866, 0.15)], 384, 2, coin), "Ti", uv="round")
    m.add(lathe([(0.866, 0.15), (0.866, 0.325), (0.858, 0.332), (0.846, 0.332), (0.838, 0.322), (0.838, 0.15)], 128, 1), "Copper", uv="round")
    m.add(slab(disc(0.862, n=128).difference(disc(0.195, *WIN, 72)), 0.12, 0.20, 0.006, 2), "Face", uv="top")
    m.add(moved(lathe([(0.194, 0.13), (0.194, 0.207), (0.200, 0.214), (0.212, 0.214), (0.217, 0.207), (0.217, 0.19)], 72, 1), *WIN), "Copper", uv="round", centre=(*WIN, 0))
    m.add(slab(disc(0.23, *WIN, 48), 0.03, 0.05, 0), "TiDark")
    m.add(moved(slab(cog(0.112, 20, 0.032, 5, 0.011), 0.075, 0.105, 0.004, 2), *a), "Copper", "GearA", "round", centre=(*a, 0))
    m.add(moved(slab(cog(0.060, 11, 0.024, 4, 0.010), 0.075, 0.110, 0.004, 2), *b), "Ti", "GearB", "round", centre=(*b, 0))
    for c in (a, b):
        m.add(moved(lathe([(0, 0.05), (0.015, 0.05), (0.015, 0.128, 0.004), (0, 0.131)], 24, 2), *c), "Ti", uv="round", centre=(*c, 0))

    for i in range(51):
        t = -math.radians(FROM + i / 50 * SWEEP)
        big = i % 5 == 0
        bar = rrect(0.047, 0.0125, 0.003, 0.742) if big else rrect(0.020, 0.0048, 0.002, 0.768)
        m.add(moved(slab(bar, 0.198, 0.230 if big else 0.219, 0.0035, 2), rz=t), "MarkRed" if i > 42 else "Mark")

    # The needle points along +x: a ridged blade, a counterweight, and a boss.
    blade = [(-0.26, 0.026), (-0.02, 0.022), (0.56, 0.009), (0.735, 0.0030)]
    bm = bmesh.new()
    rings = [[bm.verts.new(v) for v in ((x, -w, 0.268), (x, 0, 0.268 + 0.010 + w * 0.55), (x, w, 0.268), (x, 0, 0.262))] for x, w in blade]
    for p, q in zip(rings, rings[1:]):
        for i in range(4):
            bm.faces.new((p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]))
    bm.faces.new(rings[0])
    bm.faces.new(rings[-1])
    me = bpy.data.meshes.new("blade")
    bm.to_mesh(me)
    bm.free()
    for s in (me,):
        m.add(s, "Needle", "Needle", "flat")
    m.add(moved(slab(disc(0.040, n=36).difference(disc(0.018, n=24)), 0.255, 0.290, 0.006, 2), -0.235, 0), "Copper", "Needle", "round", centre=(-0.235, 0, 0))
    m.add(lathe([(0.0, 0.20), (0.070, 0.20), (0.074, 0.285, 0.012), (0.060, 0.305, 0.01), (0.030, 0.312, 0.006), (0.026, 0.300, 0.004), (0, 0.302)], 64, 3), "Copper", "Needle", "round")
    m.add(lathe([(0.10, 0.195), (0.10, 0.212, 0.006), (0.07, 0.216)], 64, 2), "Ti", uv="round")

    # Domed glass, resting in the bezel.
    dome = [(0.0, 0.470)] + [(0.862 * math.sin(k * math.pi / 2 / 14), 0.345 + 0.125 * math.cos(k * math.pi / 2 / 14)) for k in range(1, 15)]
    m.add(lathe(list(reversed(dome)), 96, 1), "Glass", uv="round")
    return m


SETTINGS = dict(floor=1.35, reach=0.25)
