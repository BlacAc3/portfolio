"""Two dark elm beams, scarfed end to end and locked by one hinoki key. One unit is about 60 mm.

Seen from the front, each half is the other turned half a circle. Tongues at both ends stop the halves
lifting; they come free only by sliding 0.14 lengthwise, and the key fills exactly that gap.
"""
from kit import *

L, Z, D, K = 1.62, 0.86, 0.40, 0.100
C = Z / 2
E_, T0, T1, TL = 0.86, 0.545, 0.665, 0.13


def make():
    m = Model("joint")
    m.pivot("Body")
    m.pivot("Right")
    m.pivot("Key")
    # Left half, as x and height: a long lower arm with a raised lip beyond the key, and a tongue at its tip.
    left = [(-L, 0), (E_, 0), (E_, Z - T1), (E_ + TL, Z - T1), (E_ + TL, Z - T0), (E_, Z - T0), (E_, C + K), (K, C + K), (K, C - K), (-E_, C - K), (-E_, T0), (-E_ - TL, T0), (-E_ - TL, T1), (-E_, T1), (-E_, Z), (-L, Z)]
    right = [(-x, Z - z) for x, z in left]
    gap = 0.0035
    for pts, name, sd in ((left, "Body", 0.37), (right, "Right", 0.58)):
        shape = Polygon(pts).buffer(-gap, join_style=2)
        m.add(moved(slab(shape, -D, D, 0.011, 3), rx=math.pi / 2), "ElmX", name, seed=sd)
    # The key: slightly tapered, proud at both ends, with planed corners.
    k = K - gap
    m.add(moved(slab(rrect(k, k, 0.012, 0, C, n=3), -D - 0.17, D + 0.12, 0.018, 4), rx=math.pi / 2), "HinokiY", "Key", seed=0.44)
    return m


SETTINGS = dict(size=2048, floor=2.3, samples=64, hide_floor=("Key",))
