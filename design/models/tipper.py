"""A bamboo tube on an axle that fills, tips and knocks on its stone. One unit is about 70 mm."""
from kit import *

AXLE = (0.10, 0.0, 1.15)
SPOUT = (-0.98, 0.0, 2.02)


def culm(m, a, b, r, name="Body", nodes=(), mouth=0.0, axis="X", seed=0.1, open_=True):
    """Bamboo from a to b: swollen at the nodes, hollow at the end b, which may be cut on a slant."""
    a, b = Vector(a), Vector(b)
    L = (b - a).length
    along = (b - a).normalized()
    up = Vector((0, 1, 0)) if abs(along.z) > 0.9 else Vector((0, 0, 1))
    side = along.cross(up).normalized()
    up = side.cross(along)
    prof = [(0, 0.0), (0, r * 0.93), (0.012, r)]
    stops = sorted(set([i * L / 14 for i in range(1, 14)] + [n + d for n in nodes for d in (-0.045, -0.022, -0.012, 0.0, 0.012, 0.024, 0.05)]))
    for s in stops:
        k = 1.0
        for n in nodes:
            d = s - n
            k += 0.075 * math.exp(-((d - 0.004) / 0.016) ** 2) - 0.045 * math.exp(-((d + 0.024) / 0.012) ** 2) + 0.03 * math.exp(-(d / 0.09) ** 2)
        if 0.015 < s < L - 0.03:
            prof.append((s, r * k))
    prof.append((L - 0.008, r))
    if open_:
        prof += [(L, r * 0.975), (L, r * 0.80), (L - 0.012, r * 0.775), (L - 0.40, r * 0.76), (L - 0.41, 0.0)]
    else:
        prof += [(L, r * 0.94), (L, 0.0)]

    def ring(i):
        s, q = prof[i]
        out = []
        for j in range(40):
            t = j * TAU / 40
            # The slanted cut leaves the lower lip longest.
            cut = mouth * (0.5 + 0.5 * math.sin(t)) * max(0, (s - (L - 0.42)) / 0.42) if mouth else 0
            out.append(a + along * (s - cut) + side * math.cos(t) * q + up * math.sin(t) * q)
        return out

    m.add(sweep(len(prof), ring), "Bamboo" + axis, name, seed=seed)


def lash(m, c, r, axis, turns=5, wide=0.017, name="Body"):
    for i in range(turns):
        o = (i - (turns - 1) / 2) * wide * 1.9
        me = lathe([(r - 0.004, -wide), (r + wide, -wide * 0.8, 0.008), (r + wide, wide * 0.8, 0.008), (r - 0.004, wide)], 40, 3)
        if axis == "x":
            me = moved(me, ry=math.pi / 2)
            m.add(moved(me, c[0] + o, c[1], c[2]), "Cord", name)
        else:
            m.add(moved(me, c[0], c[1], c[2] + o), "Cord", name)


def make():
    m = Model("tipper")
    m.pivot("Body")
    m.pivot("Tube", AXLE)
    m.pivot("Trickle", SPOUT)
    m.pivot("Pour", (-1.10, 0, 0.62))
    ax, _, az = AXLE
    # The tube lies level here; the page tilts it.
    culm(m, (ax + 1.02, 0, az), (ax - 1.27, 0, az), 0.150, "Tube", (0.46, 1.36), 0.26, "X", 0.23)
    m.add(rod((ax, -0.44, az), (ax, 0.44, az), 0.030, n=20), "HinokiY", seed=0.4)
    for s in (-1, 1):
        culm(m, (ax, s * 0.335, 0), (ax, s * 0.335, az + 0.30), 0.088, "Body", (0.52, 1.12), 0, "Z", 0.5 + s * 0.17)
    culm(m, (ax, -0.56, 0.42), (ax, 0.56, 0.42), 0.055, "Body", (), 0, "Y", 0.77)
    for s in (-1, 1):
        lash(m, (ax, s * 0.335, 0.42 + 0.085), 0.090, "z", 4)
    # The water supply: a post with a cut spout let into it.
    px, py = -1.62, 0.56
    culm(m, (px, py, 0), (px, py, 2.42), 0.118, "Body", (0.62, 1.32, 1.98), 0, "Z", 0.61)
    d = Vector(SPOUT) - Vector((px, py, 2.20))
    culm(m, (px, py, 2.20), Vector((px, py, 2.20)) + d * 1.04, 0.068, "Body", (0.40,), 0.12, "X", 0.35)
    lash(m, (px, py, 2.06), 0.120, "z", 5)

    # A worn basin with water in it.
    def dish(a, r, z):
        if r < 0.05 or r > 9:
            return 0
        w = 0.030 * math.sin(a * 2 + 0.6) + 0.018 * math.sin(a * 5 + 1.9) + 0.007 * math.sin(a * 11)
        return w * min(1, r / 0.4)

    basin = [(0, 0), (0.60, 0, 0.05), (0.74, 0.16, 0.12), (0.72, 0.38, 0.09), (0.62, 0.45, 0.05), (0.53, 0.41, 0.05), (0.46, 0.22, 0.10), (0, 0.17)]
    m.add(moved(lathe(basin, 96, 5, dish), -1.06, -0.03), "Stone", seed=0.32)
    m.add(moved(slab(disc(0.535, n=72), 0.330, 0.352, 0.002, 1), -1.06, -0.03), "Water", uv="flat")
    # The stone it knocks on, brought exactly to where the tail comes down.
    knock = rock((0.36, 0.30, 0.44), 5.2, 0.72)
    top = max(v.co.z for v in knock.vertices)
    knock.transform(Matrix.Diagonal((1, 1, 0.705 / top, 1)))
    m.add(moved(knock, ax + 0.90, 0.0), "Stone", seed=0.71)
    for x, y, size, sd in ((0.62, -0.62, (0.22, 0.17, 0.13), 2.2), (-0.32, 0.62, (0.27, 0.20, 0.17), 7.7), (1.42, 0.40, (0.17, 0.15, 0.11), 4.4)):
        m.add(moved(rock(size, sd), x, y), "Stone", seed=sd / 10)

    # Water, one unit long from its pivot: the page stretches it.
    def fall(r0, r1):
        return sweep(14, lambda i: [Vector((math.cos(t) * (r0 + (r1 - r0) * (i / 13) ** 0.5), math.sin(t) * (r0 + (r1 - r0) * (i / 13) ** 0.5), -i / 13)) for t in (j * TAU / 16 for j in range(16))])

    m.add(moved(fall(0.046, 0.030), *SPOUT), "Stream", "Trickle", uv="flat")
    m.add(moved(fall(0.085, 0.045), -1.10, 0, 0.62), "Stream", "Pour", uv="flat")
    import random

    rnd = random.Random(9)
    for z, n in ((1.98, 6), (1.33, 4)):
        for _ in range(n):
            size = 0.30 + rnd.random() * 0.22
            m.add(moved(moved(blade(size, size * 0.10, 0.5 + rnd.random() * 0.4), 0.11, 0, 0, ry=0.1 + rnd.random() * 0.5), px, py, z, rz=1.2 + rnd.random() * 3.6), "Leaf", seed=rnd.random())
    return m


SETTINGS = dict(size=2048, floor=2.3, samples=48)
