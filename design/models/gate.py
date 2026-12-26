"""An open six-speed gate. The lever rides a bridge that slides under the plate; two rods carry its movement out to rockers. One unit is about 90 mm."""
from kit import *

X = (-0.52, 0.0, 0.52)
Y = 0.36
TOP = 0.645


def make():
    m = Model("gate")
    for n in ("Body", "Bridge", "RodX", "RodY"):
        m.pivot(n)
    m.pivot("Lever", (0, 0, 0.6))
    m.pivot("RockerX", (1.42, 0.24, 0.09))
    m.pivot("RockerY", (1.42, -0.24, 0.09))

    slots = union(line([(X[0], 0), (X[2], 0)], 0.066, 12), *[line([(x, -Y), (x, Y)], 0.066, 12) for x in X])
    m.add(slab(rrect(0.94, 0.66, 0.12, n=16).difference(slots), 0.555, TOP, 0.020, 4), "TiPlate", uv="top")
    foot = union(rrect(0.96, 0.68, 0.14, n=14), rrect(0.36, 0.40, 0.10, 1.28, 0, n=10))
    m.add(slab(rounded(foot, 0.06), 0, 0.07, 0.014, 3), "TiDark")

    for sx in (-1, 1):
        for sy in (-1, 1):
            c = (sx * 0.81, sy * 0.55)
            m.add(moved(lathe([(0.048, 0), (0.048, 0.50)], 28), *c, 0.065), "Ti", uv="round", centre=(*c, 0))
            m.add(moved(lathe([(0.066, 0), (0.066, 0.035, 0.008), (0.048, 0.035)], 28), *c, 0.065), "Copper", uv="round", centre=(*c, 0))
            m.add(moved(lathe([(0.048, -0.04), (0.066, -0.04, 0.008), (0.066, 0.0)], 28), *c, 0.556), "Copper", uv="round", centre=(*c, 0))
            m.add(moved(slab(disc(0.058, n=36).difference(hexagon(0.030, turn=0.3 * sx)), 0, 0.05, 0.009, 3), *c, TOP - 0.004), "Ti", uv="round", centre=(*c, 0))
            m.add(moved(slab(disc(0.034), 0, 0.012, 0), *c, TOP), "Black")
    for c in ((1.54, 0.0), (1.04, 0.0)):
        m.add(moved(slab(disc(0.05, n=32).difference(hexagon(0.026)), 0, 0.035, 0.008, 2), *c, 0.066), "Ti", uv="round", centre=(*c, 0))
        m.add(moved(slab(disc(0.03), 0, 0.008, 0), *c, 0.066), "Black")

    # Rails the bridge slides on, held at both ends.
    for sx in (-1, 1):
        x = sx * 0.66
        m.add(rod((x, -0.62, 0.40), (x, 0.62, 0.40), 0.030, n=20), "Ti", uv="round", axis="y", centre=(x, 0, 0.40))
        for sy in (-1, 1):
            m.add(moved(slab(rrect(0.055, 0.17, 0.03), -0.035, 0.035, 0.010, 2), x, sy * 0.59, 0.235, rx=math.pi / 2), "TiDark", axis="y")
        m.add(moved(lathe([(0.032, -0.085), (0.066, -0.085, 0.012), (0.066, 0.085, 0.012), (0.032, 0.085)], 32), x, 0, 0.40, rx=math.pi / 2), "Copper", "Bridge", "round", "y", (x, 0, 0.40))
    for dy in (-0.075, 0.075):
        m.add(rod((-0.66, dy, 0.40), (0.66, dy, 0.40), 0.020, n=16), "Ti", "Bridge", "round", "x", (0, dy, 0.40))
    m.add(moved(slab(rrect(0.10, 0.095, 0.03), 0, 0.10, 0.012, 3), 0, 0, 0.35), "TiDark", "Lever")

    # Selector rods, guides, ball joints and rockers.
    for name, y in (("X", 0.24), ("Y", -0.24)):
        m.add(rod((-0.62, y, 0.22), (1.40, y, 0.22), 0.034, n=22), "Ti", f"Rod{name}", "round", "x", (0, y, 0.22))
        for x in (-0.40, 0.10, 0.52):
            m.add(moved(lathe([(0.034, -0.03), (0.056, -0.03, 0.008), (0.056, 0.03, 0.008), (0.034, 0.03)], 28), x, y, 0.22, ry=math.pi / 2), "TiDark", f"Rod{name}", "round", "x", (x, y, 0.22))
        for x in (-0.68, 0.80):
            m.add(moved(slab(union(rrect(0.075, 0.09, 0.02, 0, -0.06), disc(0.075, 0, 0.02, 32)).difference(disc(0.036, 0, 0.02, 24)), -0.03, 0.03, 0.008, 2), x, y, 0.20, rx=math.pi / 2, rz=math.pi / 2), "TiDark", axis="x")
        m.add(ball((1.42, y, 0.22), 0.072, 28), "Copper", f"Rod{name}", "round", "x", (1.42, y, 0.22))
        m.add(moved(lathe([(0.034, 0), (0.050, 0, 0.008), (0.050, 0.08, 0.008), (0.034, 0.08)], 28), 1.27, y, 0.22, ry=math.pi / 2), "Copper", f"Rod{name}", "round", "x", (1.3, y, 0.22))
        arm = union(line([(0, 0), (0, 0.16)], 0.036), disc(0.052, 0, 0, 28), disc(0.052, 0, 0.14, 28))
        for s in (-1, 1):
            m.add(moved(slab(arm, -0.012, 0.012, 0.005, 2), 1.42, y + s * 0.075, 0.09, rx=math.pi / 2), "Ti", f"Rocker{name}", axis="y")
        m.add(rod((1.42, y - 0.105, 0.22), (1.42, y + 0.105, 0.22), 0.020, n=16), "Ti", f"Rocker{name}", "round", "y", (1.42, y, 0.22))
        m.add(moved(slab(rrect(0.06, 0.045, 0.012), 0, 0.075, 0.008, 2), 1.42, y, 0.062), "TiDark")

    # The lever: ball in the bridge, tapered shaft, collar, and a walnut knob with a copper inlay.
    m.add(ball((0, 0, 0.40), 0.108, 32), "Copper", "Lever", "round", centre=(0, 0, 0.4))
    m.add(lathe([(0.046, 0.36), (0.050, 0.60), (0.040, 1.0), (0.034, 1.36)], 32, 4), "Ti", "Lever", "round")
    m.add(moved(lathe([(0.036, 0), (0.060, 0, 0.012), (0.060, 0.07, 0.012), (0.040, 0.07)], 36), 0, 0, 0.72), "Copper", "Lever", "round")
    m.add(moved(lathe([(0.034, 0), (0.062, 0.0, 0.014), (0.080, 0.075, 0.012), (0.05, 0.10)], 36), 0, 0, 1.285), "Ti", "Lever", "round")
    knob = [(0.0, -0.185), (0.075, -0.185, 0.02), (0.150, -0.120, 0.09), (0.212, 0.02, 0.12), (0.165, 0.165, 0.09), (0.092, 0.200, 0.01)]
    m.add(moved(lathe(knob, 56, 8), 0, 0, 1.55), "Walnut", "Lever", "round", "z", (0, 0, 1.55))
    m.add(moved(lathe([(0.093, 0.190), (0.093, 0.201, 0.004), (0.078, 0.207, 0.004), (0.074, 0.198, 0.003), (0.0, 0.203)], 48, 2), 0, 0, 1.55), "Copper", "Lever", "round", "z", (0, 0, 1.55))
    return m


SETTINGS = dict(floor=2.4)
