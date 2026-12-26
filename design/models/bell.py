"""A blown glass wind bell on a cord, with a paper strip to catch the air. One unit is about 70 mm."""
from kit import *

HANG = (0, 0, 2.38)
MID, R = 0.98, 0.64


def make():
    m = Model("bell")
    m.pivot("Body")
    m.pivot("Bell", HANG)
    m.pivot("Strip", (0, 0, MID + 0.30), "Bell")
    # A hinoki peg it hangs from.
    m.add(rod((0, -0.16, 2.38), (0, 0.16, 2.38), 0.045, n=28), "HinokiY", seed=0.3)
    m.add(rod((0, 0, 2.38), (0, 0, MID + R), 0.010, n=10, bevel=0), "Cord", "Bell")
    # The glass, a little uneven, open below with a cut lip.
    lip = -0.66
    out = [(R * math.cos(a), MID + R * 0.94 * math.sin(a)) for a in (math.asin(lip) + (math.pi / 2 - math.asin(lip)) * i / 30 for i in range(31))]
    inn = [(r * 0.955, MID + (z - MID) * 0.955) for r, z in out]
    prof = [(max(r, 0), z) for r, z in out[::-1]] + [(r - 0.004, z - 0.010) for r, z in out[:1]] + [(max(r, 0), z) for r, z in inn]
    m.add(lathe(prof, 96, 1), "Bell", "Bell", uv="round", centre=(0, 0, MID))
    m.add(moved(lathe([(0, 0), (0.085, 0, 0.02), (0.075, 0.045, 0.02), (0.03, 0.075, 0.015), (0, 0.078)], 36), z=MID + R * 0.94 - 0.012), "Brass", "Bell", uv="round")
    m.add(ball((0, 0, MID + R * 0.94 + 0.105), 0.044), "HinokiZ", "Bell", seed=0.6)
    # Bamboo leaves painted inside, following the curve of the glass.
    for lon, lat, turn, size in ((-0.55, 0.26, -0.9, 0.44), (-0.20, 0.10, -1.25, 0.50), (0.16, 0.34, -0.75, 0.42), (0.44, 0.02, -1.05, 0.30)):
        def on(u, v, lon=lon, lat=lat, turn=turn, size=size):
            w = 0.040 * size / 0.44 * 3.3 * u ** 0.62 * (1 - u) ** 1.25 * (v * 2 - 1)
            s = u * size
            a, b = s * math.cos(turn) - w * math.sin(turn), s * math.sin(turn) + w * math.cos(turn)
            p, q = lon + a / R / math.cos(lat), lat + b / R
            k = R * 0.945
            return (k * math.cos(q) * math.sin(p), -k * math.cos(q) * math.cos(p), MID + k * 0.94 * math.sin(q))

        m.add(surface(30, 4, on), "Leaf", "Bell", seed=(lon + 1) / 5)
    # Cord, clapper and strip.
    m.add(rod((0, 0, MID + 0.30), (0, 0, -0.06), 0.008, n=8, bevel=0), "Cord", "Strip")
    m.add(rod((0, 0, MID + R * 0.92), (0, 0, MID + 0.28), 0.008, n=8, bevel=0), "Cord", "Bell")
    m.add(moved(lathe([(0, 0), (0.30, 0, 0.010), (0.30, 0.022, 0.010), (0, 0.022)], 48), z=0.64), "HinokiX", "Strip", seed=0.2)

    def paper(u, v):
        x, z = (u - 0.5) * 0.40, -0.07 - v * 1.62
        return (x, 0.05 * math.sin(v * 3.0) * v + 0.02 * math.cos(u * 3 + v * 2), z)

    m.add(surface(8, 40, paper), "Slip", "Strip", seed=0.5)
    # Its top is folded over the cord and sewn down.
    path = [(-0.165, -0.022, -0.135), (0.165, -0.022, -0.135)]
    for t in seam(path, 0.048, 0.0052, (0, -1, 0), 0.05, 0.75)[0]:
        m.add(t, "Thread", "Strip", "own")
    return m


SETTINGS = dict(size=1024, floor=1.0, samples=32)
