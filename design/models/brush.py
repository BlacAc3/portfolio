"""
The brush that brings light mode in, seen from above: a wide, flat brush of
soft goat hair, stitched by hand into a split wooden handle, with a little
white on its tips. Only a picture of it is used on the site.

  python design/models/brush.py out.png [samples]
"""
import math
import random
import sys

import bpy
from mathutils import Vector

OUT = sys.argv[1]
SAMPLES = int(sys.argv[2]) if len(sys.argv) > 2 else 64
random.seed(8)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
HALF = 1.5


def material(name, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree
    p = n.nodes["Principled BSDF"]
    p.inputs["Roughness"].default_value = rough
    return m, n, p


def ramp(n, stops):
    r = n.nodes.new("ShaderNodeValToRGB")
    e = r.color_ramp.elements
    while len(e) < len(stops):
        e.new(0.5)
    for q, (at, c) in zip(e, stops):
        q.position, q.color = at, (*c, 1)
    return r


# Cherry wood, oiled: fine long grain with a few darker lines, a slow wander, tiny pores.
WOOD, n, p = material("Wood", 0.42)
p.inputs["Coat Weight"].default_value = 0.25
p.inputs["Coat Roughness"].default_value = 0.3
co = n.nodes.new("ShaderNodeTexCoord")
mp = n.nodes.new("ShaderNodeMapping")
mp.inputs["Scale"].default_value = (0.55, 6.5, 4)
n.links.new(co.outputs["Object"], mp.inputs[0])
big = n.nodes.new("ShaderNodeTexNoise")
big.inputs["Scale"].default_value = 1.6
big.inputs["Detail"].default_value = 9
big.inputs["Distortion"].default_value = 0.7
n.links.new(mp.outputs[0], big.inputs["Vector"])
mf = n.nodes.new("ShaderNodeMapping")
mf.inputs["Scale"].default_value = (3, 130, 40)
n.links.new(co.outputs["Object"], mf.inputs[0])
fine = n.nodes.new("ShaderNodeTexNoise")
fine.inputs["Scale"].default_value = 1.0
fine.inputs["Detail"].default_value = 4
n.links.new(mf.outputs[0], fine.inputs["Vector"])
mix = n.nodes.new("ShaderNodeMath")
mix.operation = "MULTIPLY_ADD"
mix.inputs[1].default_value = 0.32
n.links.new(fine.outputs["Fac"], mix.inputs[0])
less = n.nodes.new("ShaderNodeMath")
less.operation = "MULTIPLY"
less.inputs[1].default_value = 0.72
n.links.new(big.outputs["Fac"], less.inputs[0])
n.links.new(less.outputs[0], mix.inputs[2])
r = ramp(n, [(0.36, (0.085, 0.030, 0.012)), (0.47, (0.200, 0.078, 0.030)), (0.56, (0.290, 0.125, 0.050)), (0.68, (0.390, 0.190, 0.085))])
n.links.new(mix.outputs[0], r.inputs[0])
n.links.new(r.outputs[0], p.inputs["Base Color"])
b = n.nodes.new("ShaderNodeBump")
b.inputs["Strength"].default_value = 0.10
b.inputs["Distance"].default_value = 0.01
n.links.new(fine.outputs["Fac"], b.inputs["Height"])
n.links.new(b.outputs[0], p.inputs["Normal"])

# Hair: warm at the root, whiter toward the tip, where the paint is.
HAIR, n, p = material("Hair", 0.55)
co = n.nodes.new("ShaderNodeTexCoord")
sx = n.nodes.new("ShaderNodeSeparateXYZ")
n.links.new(co.outputs["Object"], sx.inputs[0])
r = ramp(n, [(0.06, (0.90, 0.90, 0.87)), (0.24, (0.83, 0.79, 0.70)), (0.40, (0.60, 0.48, 0.33)), (0.62, (0.36, 0.25, 0.15))])
n.links.new(sx.outputs["X"], r.inputs[0])
n.links.new(r.outputs[0], p.inputs["Base Color"])
THREAD, _, p = material("Thread", 0.7)
p.inputs["Base Color"].default_value = (0.72, 0.64, 0.50, 1)
BRASS, _, p = material("Brass", 0.28)
p.inputs["Base Color"].default_value = (0.55, 0.33, 0.13, 1)
p.inputs["Metallic"].default_value = 1


def curve(paths, radius, mat, kind="POLY", res=2):
    c = bpy.data.curves.new("C", "CURVE")
    c.dimensions = "3D"
    c.bevel_depth = radius
    c.bevel_resolution = res
    for pts, sizes in paths:
        s = c.splines.new(kind)
        s.points.add(len(pts) - 1)
        for q, at, z in zip(s.points, pts, sizes):
            q.co = (*at, 1)
            q.radius = z
        if kind == "NURBS":
            s.use_endpoint_u = True
            s.order_u = 3
            s.resolution_u = 8
    o = bpy.data.objects.new("C", c)
    scene.collection.objects.link(o)
    c.materials.append(mat)
    return o


# Hairs gather in tufts; each tuft has its own length and lean, and drags behind the hand.
tufts, y = [], -HALF
while y < HALF:
    w = random.uniform(0.03, 0.12)
    tufts.append((y, w, random.uniform(-0.035, 0.05), random.gauss(0, 0.009), random.uniform(0.02, 0.30)))
    y += w
hairs = []
for y0, w, short, lean, pinch in tufts:
    for _ in range(int(w * 6400)):
        a = random.random()
        ry = (y0 + a * w) * 0.985
        mid = y0 + w / 2
        ty = mid + (y0 + a * w - mid) * (1 - pinch) + lean + random.gauss(0, 0.004) + ry * 0.018
        tx = 0.02 + short + abs(random.gauss(0, 0.026)) + (0.16 * random.random() if random.random() < 0.06 else 0)
        z = random.random()
        rz = 0.05 + z * 0.13
        pts = []
        for i in range(6):
            t = i / 5
            # Straight out of the wood, then down on to the paper and dragged flat.
            pts.append((0.62 + (tx - 0.62) * t, ry + (ty - ry) * t * t, rz * (1 - t) ** 1.2 + 0.03 * z * math.sin(math.pi * t) + 0.004))
        hairs.append((pts, [1, 1, 0.95, 0.85, 0.65, 0.2]))
curve(hairs, 0.0032, HAIR, res=1)

# The handle: wide where it holds the hair, drawn in to fit the hand.
def outline(k=40):
    half = [(0.50, HALF + 0.01), (0.74, HALF + 0.01)]
    for i in range(1, k + 1):
        t = i / k
        e = t * t * (3 - 2 * t)
        half.append((0.74 + 0.40 * t, (HALF + 0.01) * (1 - e) + 0.40 * e))
    half += [(1.24, 0.385)]
    for i in range(1, 13):
        a = math.pi / 2 * i / 12
        half.append((1.24 + 0.17 * math.sin(a), 0.385 - 0.17 + 0.17 * math.cos(a)))
    return half + [(x, -y) for x, y in reversed(half)]


pts = outline()
m = len(pts)
low, high = 0.03, 0.235
me = bpy.data.meshes.new("Handle")
me.from_pydata([(x, y, low) for x, y in pts] + [(x, y, high) for x, y in pts], [], [tuple(range(m)), tuple(range(2 * m - 1, m - 1, -1))] + [(i, m + i, m + (i + 1) % m, (i + 1) % m) for i in range(m)])
me.validate()
o = bpy.data.objects.new("Handle", me)
scene.collection.objects.link(o)
me.materials.append(WOOD)
bv = o.modifiers.new("Edge", "BEVEL")
bv.width, bv.segments, bv.limit_method, bv.angle_limit = 0.038, 6, "ANGLE", math.radians(50)
# A hole to hang it by, with a brass eye.
bpy.ops.mesh.primitive_cylinder_add(radius=0.052, depth=1, location=(1.285, 0, 0.2), vertices=64)
hole = bpy.context.object
hole.hide_render = True
cut = o.modifiers.new("Hole", "BOOLEAN")
cut.object, cut.operation = hole, "DIFFERENCE"
bpy.ops.mesh.primitive_torus_add(location=(1.285, 0, high), major_radius=0.056, minor_radius=0.011, major_segments=64)
bpy.context.object.data.materials.append(BRASS)
for f in bpy.context.object.data.polygons:
    f.use_smooth = True

# Two rows of stitches through the wood hold the hair, joined by slants.
stitches = []
step = 0.078
count = int(2 * (HALF - 0.05) / step)
for i in range(count + 1):
    y = -HALF + 0.06 + i * step
    a, b_ = Vector((0.555, y, high + 0.004)), Vector((0.675, y, high + 0.004))
    lift = Vector((0, 0, 0.012))
    stitches.append(([tuple(a - lift * 2), tuple(a + lift * 0.6), tuple((a + b_) / 2 + lift), tuple(b_ + lift * 0.6), tuple(b_ - lift * 2)], [1] * 5))
    if i < count:
        c_ = Vector((0.555, y + step, high + 0.004))
        stitches.append(([tuple(b_ - lift * 2), tuple(b_ + lift * 0.4), tuple((b_ + c_) / 2 + lift * 0.7), tuple(c_ + lift * 0.4), tuple(c_ - lift * 2)], [1] * 5))
curve(stitches, 0.0058, THREAD, "NURBS", 4)

cam = bpy.data.cameras.new("Cam")
cam.type = "ORTHO"
cam.ortho_scale = 3.2
co = bpy.data.objects.new("Cam", cam)
co.location = (0.70, 0, 6)
scene.collection.objects.link(co)
scene.camera = co


def lamp(at, size, power, colour):
    l = bpy.data.lights.new("L", "AREA")
    l.size, l.energy, l.color = size, power, colour
    q = bpy.data.objects.new("L", l)
    q.location = at
    q.rotation_euler = (Vector((0.6, 0, 0)) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(q)


lamp((-2.4, 2.8, 2.6), 0.9, 190, (1, 0.96, 0.90))
lamp((2.6, -2.0, 3.0), 2.5, 50, (0.88, 0.94, 1))
w = bpy.data.worlds.new("W")
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.8, 0.84, 0.86, 1)
w.node_tree.nodes["Background"].inputs[1].default_value = 0.45
scene.world = w
scene.render.engine = "CYCLES"
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.view_settings.view_transform = "Standard"
scene.render.resolution_x = 800
scene.render.resolution_y = 1600
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.filepath = OUT
bpy.ops.render.render(write_still=True)
