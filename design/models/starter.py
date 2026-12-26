"""An engine start button in a knurled ring, under a guard that lifts. One unit is about 28 mm."""
from kit import *

HINGE = (0, 0.97, 0.19)


def make():
    m = Model("starter")
    m.pivot("Body")
    m.pivot("Button")
    m.pivot("Guard", HINGE)

    m.add(lathe([(0, 0), (1.02, 0), (1.02, 0.09, 0.022), (0.80, 0.092)], 112, 4), "Ti", uv="round")
    # Knurling: two sets of crossing cuts, faded out before the rounded edges.
    def knurl(a, r, z):
        f = min(1, max(0, (z - 0.115) / 0.02)) * min(1, max(0, (0.365 - z) / 0.02)) * (r > 0.84)
        s, t = a * 60 / TAU, z * 9.6
        return -0.030 * f * (1 - min(abs((s + t) % 1 - 0.5), abs((s - t) % 1 - 0.5)) * 2) if f else 0

    wall = [(0.875, 0.09), (0.875, 0.112)] + [(0.875, 0.112 + 0.256 * i / 14) for i in range(1, 14)] + [(0.875, 0.368)]
    ring = wall + [(0.875, 0.375), (0.862, 0.406), (0.835, 0.420), (0.745, 0.420), (0.722, 0.410), (0.712, 0.385), (0.712, 0.12)]
    m.add(lathe(ring, 240, 1, knurl), "Knurl", uv="round")
    m.add(lathe([(0.712, 0.12), (0.712, 0.425), (0.704, 0.442), (0.688, 0.442), (0.676, 0.428), (0.668, 0.40), (0.668, 0.10)], 96, 1), "Copper", uv="round")
    # The gap round the button holds a ring of light.
    m.add(lathe([(0.670, 0.10), (0.670, 0.366), (0.645, 0.366), (0.645, 0.10)], 96, 1), "Glow", uv="round")
    cap = [(0.0, 0.18), (0.640, 0.18), (0.640, 0.352, 0.03), (0.585, 0.372, 0.03), (0.545, 0.366, 0.01), (0.500, 0.372, 0.02), (0.30, 0.392, 0.2), (0.0, 0.400)]
    m.add(lathe(cap, 96, 3), "Cap", "Button", "top")
    for i in range(6):
        a = i * TAU / 6 + TAU / 12
        c = (0.948 * math.cos(a), 0.948 * math.sin(a))
        m.add(moved(slab(disc(0.044, n=28).difference(hexagon(0.022, turn=a)), 0, 0.032, 0.008, 3), *c, 0.086), "Ti", uv="round", centre=(*c, 0))
        m.add(moved(slab(disc(0.028), 0, 0.006, 0), *c, 0.087), "Black")

    # Hinge: two lugs on the base, a pin, and the guard's own knuckle between them.
    hy, hz = HINGE[1], HINGE[2]
    tongue = rrect(0.52, 0.15, 0.05, 0, 0.97)
    m.add(slab(tongue, 0, 0.09, 0.02, 3), "Ti")
    for s in (-1, 1):
        lug = union(disc(0.085, 0, 0, 36), rrect(0.085, 0.09, 0.005, 0, -0.08)).difference(disc(0.036, 0, 0, 24))
        m.add(moved(slab(lug, -0.055, 0.055, 0.012, 3), s * 0.40, hy, hz, rx=math.pi / 2, rz=math.pi / 2), "Ti", axis="x")
        m.add(moved(lathe([(0, 0), (0.052, 0, 0.012), (0.052, 0.03, 0.012), (0, 0.032)], 28), s * 0.455, hy, hz, ry=s * math.pi / 2), "Copper", uv="round", axis="x", centre=(0, hy, hz))
    m.add(rod((-0.46, hy, hz), (0.46, hy, hz), 0.034, n=24), "Ti", uv="round", axis="x", centre=(0, hy, hz))
    m.add(moved(lathe([(0.036, -0.335), (0.075, -0.335, 0.012), (0.075, 0.335, 0.012), (0.036, 0.335)], 40), 0, hy, hz, ry=math.pi / 2), "TiDark", "Guard", "round", "x", (0, hy, hz))

    # The guard, modelled closed: a cage that clears the button, open in the middle so the word shows.
    outer = rrect(0.70, 0.86, 0.34, 0, 0.12, n=18)
    hole = rrect(0.56, 0.66, 0.24, 0, 0.06, n=16)
    m.add(slab(outer.difference(hole), 0.500, 0.565, 0.024, 5), "TiDark", "Guard")
    for x in (-0.18, 0.18):
        m.add(moved(slab(rrect(0.040, 0.67, 0.02, 0, 0.06), 0.512, 0.553, 0.014, 3), x, 0, 0), "TiDark", "Guard")
    arm = rounded(union(line([(0.97, 0.19), (0.90, 0.53)], 0.050), disc(0.075, 0.97, 0.19, 28)), 0.02)
    for s in (-1, 1):
        m.add(moved(slab(arm, -0.045, 0.045, 0.014, 3), s * 0.26, 0, 0, rx=math.pi / 2, rz=math.pi / 2), "TiDark", "Guard", axis="x")
    m.add(moved(slab(rrect(0.16, 0.045, 0.03), -0.05, 0.03, 0.016, 4), 0, -0.70, 0.545), "Copper", "Guard")
    return m


SETTINGS = dict(floor=2.1, hide_floor=("Guard",))
