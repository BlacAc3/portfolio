"""One loose rear wheel, lying on its back; the page stands a second one beside it. Lengths are in tyre radii (352 mm)."""
from kit import *

SPOKES = 10


def make():
    m = Model("tyres")
    m.lift = 0.531
    m.pivot("Wheel", (0, 0, m.lift))
    hw = 0.50
    # Rubber: crowned tread, square shoulders, a bulging wall with moulded rings, down to the bead.
    side = [(0.672, 0.455), (0.690, 0.492, 0.02), (0.728, 0.516), (0.731, 0.521), (0.739, 0.521), (0.742, 0.518), (0.80, 0.530, 0.05), (0.885, 0.526), (0.918, 0.518), (0.921, 0.521), (0.929, 0.520), (0.932, 0.513), (0.962, 0.494, 0.03), (0.985, 0.440, 0.05)]
    tread = [(0.9925 + 0.0075 * (1 - (z / 0.40) ** 2), z) for z in [0.40 - 0.10 * i for i in range(9)]]
    # The lettered band is its own part, so the lettering can be laid on it flat.
    wall = side[4:12]
    m.add(lathe(list(reversed(wall)), 144, 3), "Sidewall", "Wheel", "top")
    rest = side[11:] + tread + [(p[0], -p[1], *p[2:]) for p in reversed(side)] + [(0.660, -0.440), (0.660, 0.440)] + side[:5]
    m.add(lathe(rest, 128, 3), "Rubber", "Wheel", "round")
    # Rim: a barrel with a lip each side.
    lip = [(0.610, -0.40), (0.628, -0.470, 0.01), (0.655, -0.496, 0.012), (0.684, -0.490, 0.010), (0.684, -0.462), (0.660, -0.44)]
    barrel = lip + [(0.660, 0.44), (0.684, 0.462), (0.684, 0.490, 0.010), (0.655, 0.496, 0.012), (0.628, 0.470, 0.01), (0.606, 0.40, 0.04), (0.596, 0.10, 0.05), (0.560, -0.20, 0.08), (0.600, -0.36, 0.04), (0.610, -0.40)]
    m.add(lathe(barrel, 112, 3), "Rim", "Wheel", "round")

    # Forged spokes: each one waisted, dished towards the hub, with a milled channel.
    def spoke(i):
        t = i / 15
        r = 0.115 + t * 0.505
        k = min(1, max(0, (t - 0.05) / 0.95))
        z = 0.285 + 0.125 * (k * k * (3 - 2 * k))
        w = 0.060 - 0.030 * math.sin(math.pi * min(1, t * 1.05)) ** 0.8 + 0.040 * max(0, (t - 0.82) / 0.18) ** 2
        d = 0.052 + 0.03 * (1 - t)
        c = w * 0.52
        g = 0.026 * math.sin(math.pi * min(1, max(0, (t - 0.12) / 0.74))) ** 0.5 if 0.12 < t < 0.86 else 0
        e = 0.010
        pts = [(-w, -d), (-w, -e), (-w + e, 0), (-c - e, 0), (-c, -g), (c, -g), (c + e, 0), (w - e, 0), (w, -e), (w, -d), (w * 0.6, -d - 0.03), (-w * 0.6, -d - 0.03)]
        return [(r, x, z + h) for x, h in pts]

    for i in range(SPOKES):
        m.add(moved(sweep(16, spoke), rz=i * TAU / SPOKES), "Forged", "Wheel")
    m.add(lathe([(0.070, 0.13), (0.150, 0.13), (0.185, 0.18, 0.02), (0.185, 0.305, 0.02), (0.150, 0.325, 0.01), (0.070, 0.325)], 72, 4), "Forged", "Wheel", "round")
    # Centre nut with driving lugs, in copper.
    lugs = rounded(union(disc(0.098, n=72), *[line([(0, 0), (0.118 * math.cos(a), 0.118 * math.sin(a))], 0.016, 4) for a in [i * TAU / 8 for i in range(8)]]), 0.006)
    m.add(slab(lugs.difference(disc(0.064, n=48)), 0.318, 0.398, 0.010, 3), "Copper", "Wheel", "round")
    m.add(lathe([(0.066, 0.20), (0.066, 0.330), (0.050, 0.352, 0.01), (0, 0.352)], 40, 3), "TiDark", "Wheel", "round")
    a = 0.4
    m.add(rod((0.64 * math.cos(a), 0.64 * math.sin(a), 0.40), (0.60 * math.cos(a), 0.60 * math.sin(a), 0.47), 0.010, n=12), "Copper", "Wheel")
    return m


# The second floor touches the tread, for the wheel that stands.
SETTINGS = dict(floor=1.7, grounds_at={"stand": Matrix.Translation((1.001, 0, 0.531)) @ Matrix.Rotation(-math.pi / 2, 4, "Y")})
