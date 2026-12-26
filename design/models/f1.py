"""
The racing car that brings dark mode back, seen from above. An original shape
to the 2026 limits: 3400 mm between the axles, 1900 mm wide, tyres 280 and
375 mm. No team's colours or marks. Only a picture of it is used on the site.

  python design/models/f1.py out.png [samples]
"""
import math
import sys

import bpy
from mathutils import Vector

OUT = sys.argv[1]
SAMPLES = int(sys.argv[2]) if len(sys.argv) > 2 else 64

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def paint(name, colour, rough=0.4, metal=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*colour, 1)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    p.inputs["Coat Weight"].default_value = coat
    p.inputs["Coat Roughness"].default_value = 0.06
    return m


RED = paint("Red", (0.40, 0.006, 0.006), 0.34, 0.15, 1)
CREAM = paint("Cream", (0.80, 0.74, 0.62), 0.35, 0, 1)
CARBON = paint("Carbon", (0.012, 0.012, 0.014), 0.34, 0.2, 0.6)
FLOOR = paint("Floor", (0.009, 0.009, 0.010), 0.55, 0.1)
RUBBER = paint("Rubber", (0.010, 0.0095, 0.009), 0.8)
BAND = paint("Band", (0.72, 0.50, 0.05), 0.6)
METAL = paint("Metal", (0.35, 0.34, 0.33), 0.3, 1)
VISOR = paint("Visor", (0.02, 0.02, 0.03), 0.08, 0.3, 1)
LAMP = paint("Lamp", (0.9, 0.02, 0.01), 0.3)
LAMP.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (1, 0.03, 0.01, 1)
LAMP.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 6


def mesh(name, verts, faces, mat, smooth=True, bevel=0.0):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.validate()
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    o.data.materials.append(mat)
    for f in me.polygons:
        f.use_smooth = smooth
    if bevel:
        b = o.modifiers.new("Edge", "BEVEL")
        b.width = bevel
        b.segments = 3
        b.limit_method = "ANGLE"
    return o


def loft(name, rings, mat, side=0.0, power=2.6, n=40):
    """Rings of (x, half width, bottom, top, y offset): a skin over rounded boxes."""
    # Smooth stations between the given ones.
    fine = []
    for i in range(len(rings) - 1):
        p0, p1, p2, p3 = (rings[max(0, min(len(rings) - 1, i + k))] for k in (-1, 0, 1, 2))
        for s in range(8):
            t = s / 8
            fine.append([0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3) for a, b, c, d in zip(p0, p1, p2, p3)])
    fine.append(list(rings[-1]))
    verts, faces = [], []
    for x, w, lo, hi, y in fine:
        for k in range(n):
            a = 2 * math.pi * k / n
            c, s = math.cos(a), math.sin(a)
            verts.append((x, side + y + max(w, 0.002) * math.copysign(abs(c) ** (2 / power), c), (lo + hi) / 2 + max((hi - lo) / 2, 0.002) * math.copysign(abs(s) ** (2 / power), s)))
    for i in range(len(fine) - 1):
        for k in range(n):
            faces.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
    faces += [tuple(range(n)), tuple(range(len(verts) - n, len(verts)))]
    return mesh(name, verts, faces, mat)


def plate(name, pts, z, thick, mat, bevel=0.004):
    n = len(pts)
    zs = z if callable(z) else (lambda x, y: z)
    verts = [(x, y, zs(x, y)) for x, y in pts] + [(x, y, zs(x, y) + thick) for x, y in pts]
    faces = [tuple(reversed(range(n))), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return mesh(name, verts, faces, mat, False, bevel)


def both(pts):
    """A half outline, mirrored to the other side."""
    return pts + [(x, -y) for x, y in reversed(pts)]


def rod(a, b, r, mat, flat=1.0):
    a, b = Vector(a), Vector(b)
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=(b - a).length, location=(a + b) / 2, vertices=16)
    o = bpy.context.object
    o.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    o.data.materials.append(mat)
    for f in o.data.polygons:
        f.use_smooth = True
    return o


def tube(pts, r, mat):
    c = bpy.data.curves.new("Tube", "CURVE")
    c.dimensions = "3D"
    c.bevel_depth = r
    c.bevel_resolution = 5
    s = c.splines.new("NURBS")
    s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts):
        p.co = (*q, 1)
    s.use_endpoint_u = True
    s.order_u = 3
    s.resolution_u = 16
    o = bpy.data.objects.new("Tube", c)
    scene.collection.objects.link(o)
    c.materials.append(mat)


FRONT, REAR = 1.7, -1.7


def tyre(x, y, wide, r):
    """Shoulders rounded, tread worn slightly paler in the middle."""
    prof = [(-0.5, 0.62), (-0.5, 0.86), (-0.47, 0.95), (-0.40, 0.99), (-0.2, 1.0), (0.2, 1.0), (0.40, 0.99), (0.47, 0.95), (0.5, 0.86), (0.5, 0.62)]
    n = 72
    verts = [(x + r * q * math.cos(2 * math.pi * k / n), y + p * wide, r + r * q * math.sin(2 * math.pi * k / n)) for k in range(n) for p, q in prof]
    m = len(prof)
    faces = [(k * m + i, k * m + i + 1, ((k + 1) % n) * m + i + 1, ((k + 1) % n) * m + i) for k in range(n) for i in range(m - 1)]
    o = mesh("Tyre", verts, faces, RUBBER)
    o.data.materials.append(BAND)
    for f in o.data.polygons:
        if f.index % (m - 1) in (1, m - 3):
            f.material_index = 1
    bpy.ops.mesh.primitive_cylinder_add(radius=r * 0.64, depth=wide * 0.9, location=(x, y, r), rotation=(math.pi / 2, 0, 0), vertices=48)
    bpy.context.object.data.materials.append(CARBON)


for s in (1, -1):
    tyre(FRONT, s * 0.81, 0.28, 0.355)
    tyre(REAR, s * 0.7625, 0.375, 0.36)

# Floor: narrow at the front, full width beside the pods, drawn in ahead of the rear tyres.
plate("Floor", both([(1.05, 0.30), (0.92, 0.50), (0.70, 0.66), (0.40, 0.72), (-0.95, 0.74), (-1.16, 0.70), (-1.30, 0.53), (-1.95, 0.50), (-2.12, 0.46)]), 0.05, 0.022, FLOOR)
for s in (1, -1):
    plate("FloorEdge", [(0.55, s * 0.735), (-0.92, s * 0.755), (-0.92, s * 0.735), (0.55, s * 0.712)], 0.075, 0.05, CARBON, 0.003)
    # Turning vanes ahead of the pods.
    for i in range(4):
        x = 1.05 - i * 0.12
        plate("Vane", [(x, s * (0.34 + i * 0.075)), (x - 0.30, s * (0.44 + i * 0.07)), (x - 0.30, s * (0.452 + i * 0.07)), (x, s * (0.352 + i * 0.075))], 0.07, 0.16, CARBON, 0.002)

# Tub, nose and engine cover, one long skin.
loft("Body", [
    (2.72, 0.055, 0.17, 0.225, 0), (2.62, 0.085, 0.16, 0.255, 0), (2.30, 0.110, 0.17, 0.34, 0), (1.80, 0.150, 0.18, 0.47, 0),
    (1.30, 0.200, 0.16, 0.57, 0), (0.85, 0.265, 0.10, 0.62, 0), (0.45, 0.305, 0.08, 0.62, 0), (0.05, 0.300, 0.08, 0.60, 0),
    (-0.30, 0.270, 0.08, 0.72, 0), (-0.70, 0.215, 0.08, 0.74, 0), (-1.20, 0.140, 0.10, 0.62, 0), (-1.70, 0.085, 0.14, 0.46, 0), (-2.10, 0.045, 0.20, 0.36, 0),
], RED)
# Cream stripe down the nose, following the skin.
strip = [(2.60, 0.016), (2.30, 0.024), (1.80, 0.034), (1.30, 0.046), (0.98, 0.056)]
tops = {2.60: 0.262, 2.30: 0.342, 1.80: 0.472, 1.30: 0.572, 0.98: 0.611}
v = [(x, s * w, tops[x] - 0.001) for x, w in strip for s in (1, -1)] + [(x, s * w, tops[x] + 0.003) for x, w in strip for s in (1, -1)]
mesh("Stripe", v, [(10 + 2 * i, 11 + 2 * i, 13 + 2 * i, 12 + 2 * i) for i in range(4)], CREAM)

# Side pods, undercut and swept in to the back.
for s in (1, -1):
    loft("Pod", [
        (0.62, 0.150, 0.30, 0.50, s * 0.02), (0.55, 0.185, 0.24, 0.54, s * 0.01), (0.25, 0.200, 0.18, 0.55, 0), (-0.25, 0.195, 0.14, 0.51, -s * 0.02),
        (-0.75, 0.160, 0.10, 0.41, -s * 0.08), (-1.20, 0.105, 0.09, 0.29, -s * 0.17), (-1.62, 0.050, 0.09, 0.19, -s * 0.24),
    ], RED, side=s * 0.42, power=3.2)
    plate("Inlet", [(0.665, s * 0.30), (0.665, s * 0.575), (0.56, s * 0.585), (0.56, s * 0.29)], 0.44, 0.075, CARBON, 0.012)
    # Cream blade along each pod, and cooling slots.
    plate("Blade", [(0.40, s * 0.560), (-0.45, s * 0.535), (-0.95, s * 0.425), (-0.45, s * 0.505), (0.40, s * 0.532)], lambda x, y: 0.553 if x > 0.2 else (0.475 if x > -0.6 else 0.352), 0.006, CREAM, 0.001)
    for i in range(6):
        x = -0.12 - i * 0.085
        plate("Slot", [(x, s * 0.345), (x - 0.03, s * (0.455 - i * 0.012)), (x - 0.048, s * (0.455 - i * 0.012)), (x - 0.018, s * 0.345)], 0.535 - i * 0.018, 0.008, CARBON, 0.001)
    # Mirrors.
    plate("Mirror", [(0.74, s * 0.47), (0.74, s * 0.60), (0.68, s * 0.605), (0.68, s * 0.465)], 0.66, 0.055, RED, 0.012)
    rod((0.70, s * 0.30, 0.58), (0.71, s * 0.50, 0.67), 0.008, CARBON)

# Cockpit, driver and halo.
loft("Opening", [(0.86, 0.10, 0.50, 0.632, 0), (0.75, 0.185, 0.50, 0.640, 0), (0.45, 0.225, 0.5, 0.642, 0), (0.12, 0.215, 0.5, 0.640, 0), (0.0, 0.14, 0.5, 0.636, 0)], CARBON, power=2.4)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.135, location=(0.24, 0, 0.665), segments=96, ring_count=48)
helmet = bpy.context.object
helmet.scale = (1.12, 0.95, 1)
helmet.data.materials.append(CREAM)
helmet.data.materials.append(VISOR)
for f in helmet.data.polygons:
    f.use_smooth = True
    c = f.center
    f.material_index = 1 if c.x > 0.055 and -0.05 < c.z < 0.085 else 0
bpy.ops.mesh.primitive_torus_add(location=(0.62, 0, 0.66), major_radius=0.105, minor_radius=0.014, rotation=(0, math.radians(70), 0))
bpy.context.object.data.materials.append(CARBON)
for s in (1, -1):
    for a in ((0.60, s * 0.09, 0.655), ):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.045, location=a)
        bpy.context.object.data.materials.append(CARBON)
tube([(-0.12, 0.225, 0.62), (0.05, 0.245, 0.78), (0.35, 0.235, 0.83), (0.62, 0.14, 0.82), (0.72, 0, 0.81), (0.62, -0.14, 0.82), (0.35, -0.235, 0.83), (0.05, -0.245, 0.78), (-0.12, -0.225, 0.62)], 0.030, CARBON)
rod((0.71, 0, 0.81), (0.90, 0, 0.62), 0.020, CARBON)

# Air intake and fin.
loft("Intake", [(-0.02, 0.105, 0.70, 0.93, 0), (-0.10, 0.115, 0.66, 0.95, 0), (-0.45, 0.085, 0.60, 0.90, 0), (-0.95, 0.035, 0.55, 0.76, 0), (-1.5, 0.010, 0.45, 0.60, 0)], RED)
loft("Mouth", [(0.004, 0.075, 0.74, 0.90, 0), (-0.06, 0.075, 0.74, 0.90, 0)], CARBON)
plate("Camera", [(-0.12, 0.14), (-0.12, -0.14), (-0.17, -0.14), (-0.17, 0.14)], 0.955, 0.03, CARBON, 0.01)

# Front wing: four elements, each set further back and higher, with end plates.
for i, (x, c, z) in enumerate([(2.86, 0.19, 0.08), (2.70, 0.13, 0.115), (2.585, 0.10, 0.155), (2.495, 0.085, 0.20)]):
    y0 = 0.0 if i == 0 else 0.115
    half = [(x - 0.02, y0), (x - 0.03, 0.30), (x - 0.10, 0.62), (x - 0.17, 0.91), (x - 0.17 - c * 0.8, 0.91), (x - 0.10 - c, 0.62), (x - 0.03 - c, 0.30), (x - 0.02 - c, y0)]
    for s in (1, -1):
        plate("Wing", [(a, s * b) for a, b in half], lambda px, py, z=z: z + abs(py) * 0.02, 0.012, RED if i == 1 else CREAM if i == 3 else CARBON, 0.004)
for s in (1, -1):
    plate("End", [(2.74, s * 0.905), (2.70, s * 0.935), (2.28, s * 0.95), (2.28, s * 0.93), (2.70, s * 0.915)], 0.05, 0.20, CARBON, 0.004)

# Wishbones, track rods and drive shafts.
for s in (1, -1):
    for a, b in [((1.98, s * 0.13, 0.42), (1.74, s * 0.66, 0.47)), ((1.40, s * 0.18, 0.45), (1.68, s * 0.66, 0.47)), ((1.92, s * 0.13, 0.22), (1.72, s * 0.66, 0.20)), ((1.36, s * 0.18, 0.2), (1.66, s * 0.66, 0.2)), ((1.56, s * 0.16, 0.36), (1.60, s * 0.66, 0.36)),
                 ((-1.42, s * 0.13, 0.40), (-1.66, s * 0.60, 0.46)), ((-1.98, s * 0.07, 0.36), (-1.74, s * 0.60, 0.46)), ((-1.70, s * 0.07, 0.34), (-1.70, s * 0.60, 0.35)), ((-1.35, s * 0.14, 0.2), (-1.64, s * 0.60, 0.2))]:
        o = rod(a, b, 0.017, CARBON)
    # Brake ducts.
    plate("Duct", [(1.86, s * 0.60), (1.86, s * 0.665), (1.54, s * 0.665), (1.56, s * 0.60)], 0.25, 0.22, CARBON, 0.02)
    plate("Duct", [(-1.54, s * 0.50), (-1.54, s * 0.57), (-1.88, s * 0.57), (-1.86, s * 0.50)], 0.25, 0.22, CARBON, 0.02)

# Rear wing.
for x, c, z, m in [(-2.10, 0.26, 0.80, CARBON), (-2.31, 0.15, 0.86, RED)]:
    plate("Rear", both([(x, 0.0), (x + 0.01, 0.30), (x, 0.505), (x - c, 0.505), (x - c, 0.0)]), z, 0.016, m, 0.005)
plate("Lip", both([(-2.445, 0.0), (-2.445, 0.505), (-2.475, 0.505), (-2.475, 0.0)]), 0.885, 0.012, CREAM, 0.003)
for s in (1, -1):
    plate("End", [(-2.00, s * 0.505), (-2.00, s * 0.522), (-2.50, s * 0.522), (-2.50, s * 0.505)], 0.42, 0.48, CARBON, 0.004)
    rod((-2.0, s * 0.05, 0.35), (-2.12, s * 0.05, 0.82), 0.014, CARBON)
rod((-2.12, 0, 0.30), (-2.34, 0, 0.30), 0.045, METAL)
plate("Light", [(-2.44, 0.05), (-2.44, -0.05), (-2.53, -0.05), (-2.53, 0.05)], 0.33, 0.08, LAMP, 0.008)

# From straight above, lit from the upper left like everything on the site.
cam = bpy.data.cameras.new("Cam")
cam.type = "ORTHO"
cam.ortho_scale = 5.8
co = bpy.data.objects.new("Cam", cam)
co.location = (0.15, 0, 8)
scene.collection.objects.link(co)
scene.camera = co


def lamp(at, size, power, colour):
    l = bpy.data.lights.new("L", "AREA")
    l.shape = "RECTANGLE"
    l.size, l.size_y, l.energy, l.color = size[0], size[1], power, colour
    o = bpy.data.objects.new("L", l)
    o.location = at
    o.rotation_euler = (Vector((0, 0, 0.3)) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)


# Long strips, as in a studio: they draw bright lines along the bodywork.
lamp((0, 3.2, 3.4), (7, 0.7), 420, (1, 0.97, 0.92))
lamp((0, -3.4, 2.6), (7, 0.5), 150, (0.85, 0.92, 1))
lamp((-1, 0.6, 6), (5, 1.2), 170, (1, 1, 1))
w = bpy.data.worlds.new("W")
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.52, 0.56, 1)
w.node_tree.nodes["Background"].inputs[1].default_value = 0.35
scene.world = w

scene.render.engine = "CYCLES"
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
scene.view_settings.exposure = -0.25
scene.render.resolution_x = 1740
scene.render.resolution_y = 630
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.filepath = OUT
bpy.ops.render.render(write_still=True)
