"""
A formula steering wheel lying on its hub, our own shape. One unit is 100 mm:
a carbon shell with a 4.3 inch screen, moulded grips round two hand openings,
ten buttons, three rotary switches and thumb wheels.
"""
from kit import *

FACE = 0.70  # height of the wheel's middle above its plate
COLUMN = [0.50, 0.30, 0.10, -0.10]
LEFT = ["UX", "DEV", "API", "LOG"]
RIGHT = ["TEST", "RUN", "DB", "CI"]


def bez(a, b, c, n):
    return [tuple(Vector(a).lerp(Vector(b), t).lerp(Vector(b).lerp(Vector(c), t), t)) for t in [i / n for i in range(n + 1)]]


SHOULDER, OUT, HEEL = (0.90, 0.665), (1.27, 0.10), (1.06, -0.72)
LINE = bez(SHOULDER, (1.275, 0.665), OUT, 17)[:-1] + bez(OUT, (1.265, -0.40), HEEL, 20)


def grip(side):
    n = len(LINE)

    def at(i):
        p = Vector(LINE[i])
        d = (Vector(LINE[min(i + 1, n - 1)]) - Vector(LINE[max(i - 1, 0)])).normalized()
        out = Vector((d.y, -d.x)) * -1
        t = i / (n - 1) * 2
        s = lambda a, b: (lambda k: k * k * (3 - 2 * k))(min(1, max(0, (t - a) / (b - a))))
        fat = 0.118 + 0.036 * s(1.05, 1.7) - 0.017 * math.exp(-(((t - 1) / 0.17) ** 2)) - 0.030 * (1 - s(0, 0.34))
        fat *= min(1, 0.55 + 0.45 * s(-0.04, 0.10)) * (1 - 0.40 * s(1.93, 2.0))
        ring = []
        for k in range(30):
            a = k * TAU / 30
            c, z = math.cos(a), math.sin(a)
            q = (abs(c) ** 2.5 + abs(z) ** 2.5) ** (-1 / 2.5)
            # Finger swells on the inside, where the hand closes.
            swell = 0.010 * max(0, -c) * math.cos(t * 19) * s(0.55, 0.8) * (1 - s(1.7, 1.9))
            r = fat * q + swell
            v = p - out * c * r
            ring.append((side * v.x, v.y, z * r * 1.18))
        return ring if side > 0 else list(reversed(ring))

    return sweep(n, at)


def make():
    m = Model("steering")
    m.lift = FACE
    m.pivot("Body")
    m.pivot("Wheel", (0, 0, FACE))
    W = "Wheel"

    half = union(rrect(0.755, 0.665, 0.13, 0, 0.11, n=12), rrect(0.27, 0.090, 0.05, 0.92, 0.05), rrect(0.20, 0.120, 0.09, 0.79, 0.645, n=10))
    shell = union(half, rrect(0.27, 0.090, 0.05, -0.92, 0.05), rrect(0.20, 0.120, 0.09, -0.79, 0.645, n=10))
    shell = rounded(shell.difference(disc(0.62, 0, -1.12, 96)), 0.045, 10)
    back, front = slab(shell, -0.125, 0.0, 0.034, 3), slab(shell.buffer(-0.022, quad_segs=8), -0.03, 0.085, 0.030, 4)
    m.add(back, "Carbon", W)
    m.add(front, "Carbon", W)
    m.add(slab(rrect(0.545, 0.375, 0.07, 0, 0.375, n=12).difference(rrect(0.480, 0.275, 0.028, 0, 0.33)), 0.05, 0.142, 0.014, 3), "Frame", W)
    m.add(slab(rrect(0.50, 0.29, 0.02, 0, 0.33), 0.06, 0.116, 0), "Frame", W)
    m.add(slab(rrect(0.476, 0.271, 0.024, 0, 0.33), 0.110, 0.124, 0.003, 2), "Screen", W, "top")

    # Shift lights: fifteen across the top, three down each side.
    for i in range(15):
        x = (i - 7) * 0.062
        m.add(moved(lathe([(0.0255, 0), (0.0255, 0.007, 0.002), (0.0205, 0.008)], 20, 2), x, 0.678, 0.140), "Black", W)
        m.add(ball((x, 0.678, 0.139), 0.0195, 12, 0.75), f"Led{i:02d}", W)
    for s in (-1, 1):
        for k in (-1, 0, 1):
            m.add(ball((s * 0.513, 0.33 + k * 0.075, 0.139), 0.015, 12, 0.7), "LedSide", W)
        m.add(grip(s), "Grip", W)

    def button(name, x, y, mat):
        m.pivot(f"Btn_{name}", (x, y, FACE), W)
        guard = [(0.055, 0), (0.078, 0, 0.004), (0.076, 0.050, 0.012), (0.066, 0.058, 0.006), (0.057, 0.050, 0.004), (0.055, 0.0)]
        m.add(moved(lathe(guard, 30, 2), x, y, 0.078), "Guard", W, "round", centre=(x, y, 0))
        m.add(moved(lathe([(0, 0), (0.052, 0), (0.052, 0.048, 0.011), (0, 0.052)], 32, 3), x, y, 0.082), mat, f"Btn_{name}", "top")

    for s, names in ((-1, LEFT), (1, RIGHT)):
        for y, n in zip(COLUMN, names):
            button(n, s * 0.645, y, {"UX": "CapCream", "API": "CapCopper", "RUN": "CapCopper", "DB": "CapCream"}.get(n, "CapDark"))
    button("GO", -0.835, 0.650, "CapCopper")
    button("OK", 0.835, 0.650, "CapCream")

    def knurl(k):
        return lambda a, r, z: -0.006 * (0.5 + 0.5 * math.cos(a * 30)) if r > 0.07 * k and 0.012 < z < 0.075 else 0

    for name, x, y, k, turn in (("Mid", 0, -0.30, 1.12, -0.35), ("Left", -0.45, -0.31, 1.0, 0.55), ("Right", 0.45, -0.31, 1.0, -0.85)):
        m.pivot(f"Knob_{name}", (x, y, FACE), W)
        mat = "Copper" if name == "Mid" else "Knob"
        m.add(slab(disc(0.158 * k, x, y, 72), 0.07, 0.100, 0.005, 2), "Scale", W, "top")
        m.add(moved(lathe([(0, 0), (0.092 * k, 0), (0.092 * k, 0.012), (0.092 * k, 0.03), (0.092 * k, 0.066), (0.085 * k, 0.080), (0, 0.082)], 120, 1, knurl(k)), x, y, 0.098), mat, f"Knob_{name}", "round", centre=(x, y, 0))
        bar = rounded(union(rrect(0.022, 0.086 * k, 0.014), disc(0.036, 0, 0, 24)), 0.008)
        m.add(moved(slab(bar, 0.07, 0.150, 0.013, 4), x, y, 0.098, rz=turn), mat, f"Knob_{name}")
        m.add(moved(slab(rrect(0.0055, 0.030 * k, 0.003, 0, 0.048 * k), 0.148, 0.1525, 0.001, 1), x, y, 0.098, rz=turn), "Mark", f"Knob_{name}")

    for s in (-1, 1):
        for i, mat in ((0, "Copper"), (1, "TiDark")):
            w = lathe([(0, -0.030), (0.068, -0.030, 0.007), (0.068, 0.030, 0.007), (0, 0.030)], 88, 2, lambda a, r, z: -0.007 * (0.5 + 0.5 * math.cos(a * 22)) if r > 0.05 else 0)
            m.add(moved(w, s * (0.865 + i * 0.078), 0.05, 0.060, ry=math.pi / 2), mat, W, "round", "x", (0, 0.05, 0.06))
    for x, y in ((0.690, 0.722), (-0.690, 0.722), (0.70, -0.40), (-0.70, -0.40), (0.225, -0.44), (-0.225, -0.44)):
        m.add(moved(slab(disc(0.026, n=24).difference(hexagon(0.0125)), 0, 0.016, 0.005, 2), x, y, 0.080), "Ti", W, "round", centre=(x, y, 0))
        m.add(slab(disc(0.017, x, y, 12), 0.080, 0.0835, 0), "Black", W)

    # Shift paddles behind, and the quick release it rests on.
    for s in (-1, 1):
        for pts, z, mat in ((((0.62, 0.33), (1.00, 0.30), (1.30, 0.38)), -0.215, "Paddle"), (((0.66, -0.30), (0.98, -0.33), (1.20, -0.40)), -0.235, "Paddle")):
            shape = rounded(line([(s * x, y) for x, y in pts], 0.105, 10), 0.03)
            m.add(slab(shape, z - 0.016, z + 0.016, 0.008, 3), mat, W)
            m.add(slab(line([(s * pts[0][0], pts[0][1]), (s * pts[1][0], pts[1][1])], 0.035), z + 0.012, z + 0.06, 0.008, 2), "TiDark", W)
    m.add(lathe([(0.0, -0.40), (0.30, -0.40, 0.02), (0.30, -0.33, 0.02), (0.245, -0.32, 0.01), (0.245, -0.12)], 72, 3), "TiDark", W, "round")
    m.add(lathe([(0.24, -0.345), (0.335, -0.345, 0.014), (0.335, -0.265, 0.014), (0.24, -0.265)], 72, 3), "Copper", W, "round")
    m.add(moved(lathe([(0, 0), (0.42, 0), (0.42, 0.07, 0.02), (0.27, 0.095, 0.015), (0.27, 0.30, 0.01), (0, 0.30)], 80, 4), 0, 0, -FACE), "Ti", "Body", "round")
    for i in range(6):
        a = i * TAU / 6 + 0.3
        c = (0.35 * math.cos(a), 0.35 * math.sin(a))
        m.add(moved(slab(disc(0.032, n=24).difference(hexagon(0.016)), 0, 0.02, 0.006, 2), *c, 0.068 - FACE), "TiDark", "Body", "round", centre=(*c, 0))
    return m


SETTINGS = dict(floor=2.1, reach=0.40)
