"""
Shared modelling kit for the pit lane and garden objects. Runs with the `bpy` package:

    python design/models/build.py gate

x is right, y away from the viewer, z up; the floor is z = 0. Shapes are drawn
flat with shapely, then given thickness and rounded edges, because an edge that
catches no light looks fake. Parts are merged into one mesh per moving group
and material: those two names are all the web page needs to know.
"""

import math
import os

import bpy  # before bmesh and mathutils
import bmesh
from mathutils import Matrix, Vector
from PIL import Image
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box as _box
from shapely.ops import unary_union

TAU = math.tau


# ---------------------------------------------------------------- flat shapes
def disc(r, x=0.0, y=0.0, n=64):
    return Point(x, y).buffer(r, quad_segs=max(n // 4, 2))


def rrect(hw, hh, r, x=0.0, y=0.0, n=8):
    """Rounded rectangle from half sizes."""
    return _box(x - hw + r, y - hh + r, x + hw - r, y + hh - r).buffer(r, quad_segs=n)


def line(points, r, n=8, cap="round"):
    return LineString(points).buffer(r, quad_segs=n, cap_style=cap)


def hexagon(r, x=0.0, y=0.0, turn=0.0):
    return Polygon([(x + r * math.cos(turn + i * TAU / 6), y + r * math.sin(turn + i * TAU / 6)) for i in range(6)])


def union(*shapes):
    return unary_union(shapes)


def rounded(shape, r, n=6):
    """Rounds inside and outside corners."""
    return shape.buffer(r, quad_segs=n).buffer(-2 * r, quad_segs=n).buffer(r, quad_segs=n)


# --------------------------------------------------------------- solid meshes
def slab(shape, z0, z1, bevel=0.01, seg=2):
    """A flat shape with thickness and rounded edges, holes included."""
    core = shape.buffer(-bevel, quad_segs=4) if bevel else shape
    polys = core.geoms if isinstance(core, MultiPolygon) else [core]
    cu = bpy.data.curves.new("slab", "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    cu.extrude = max((z1 - z0) / 2 - bevel, 0.0)
    cu.bevel_depth = bevel
    cu.bevel_resolution = max(seg - 1, 0)
    for p in polys:
        for ring in (p.exterior, *p.interiors):
            pts = list(ring.simplify(0.0004).coords)[:-1]
            if len(pts) < 3:
                continue
            s = cu.splines.new("POLY")
            s.points.add(len(pts) - 1)
            s.use_cyclic_u = True
            for q, (x, y) in zip(s.points, pts):
                q.co = (x, y, 0, 1)
    ob = bpy.data.objects.new("slab", cu)
    bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob, do_unlink=True)
    me.transform(Matrix.Translation((0, 0, (z0 + z1) / 2)))
    return me


def _round_profile(pts, seg):
    """Corners given as (r, z, radius) become short arcs."""
    out = []
    for i, p in enumerate(pts):
        k = p[2] if len(p) > 2 else 0
        v = Vector(p[:2])
        if not k or i in (0, len(pts) - 1):
            out.append(tuple(v))
            continue
        a, b = Vector(pts[i - 1][:2]) - v, Vector(pts[i + 1][:2]) - v
        k = min(k, a.length * 0.49, b.length * 0.49)
        p0, p1 = v + a.normalized() * k, v + b.normalized() * k
        for j in range(seg + 1):
            t = j / seg
            out.append(tuple(p0 * (1 - t) ** 2 + v * 2 * t * (1 - t) + p1 * t * t))
    return out


def lathe(profile, n=64, seg=3, wobble=None):
    """Turns a profile of (radius, height, corner radius) about the z axis, from the bottom up."""
    prof = _round_profile(profile, seg)
    bm = bmesh.new()
    rings = []
    for r, z in prof:
        if r < 1e-6:
            rings.append([bm.verts.new((0, 0, z))])
            continue
        ring = []
        for i in range(n):
            a = i * TAU / n
            q = r + (wobble(a, r, z) if wobble else 0)
            ring.append(bm.verts.new((q * math.cos(a), q * math.sin(a), z)))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            f = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            f = list(dict.fromkeys(f))
            if len(f) > 2:
                bm.faces.new(f)
    me = bpy.data.meshes.new("lathe")
    bm.to_mesh(me)
    bm.free()
    return me


def rod(a, b, r, r2=None, n=24, bevel=0.006):
    """Round bar between two points, with softened ends."""
    a, b = Vector(a), Vector(b)
    h = (b - a).length
    r2 = r if r2 is None else r2
    me = lathe([(0, 0), (r, 0, bevel), (r2, h, bevel), (0, h)], n, 2)
    me.transform(Matrix.Translation(a) @ Vector((0, 0, 1)).rotation_difference(b - a).to_matrix().to_4x4())
    return me


def ball(c, r, n=32, squash=1.0):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=n // 2, radius=r, matrix=Matrix.Translation(c) @ Matrix.Diagonal((1, 1, squash, 1)))
    me = bpy.data.meshes.new("ball")
    bm.to_mesh(me)
    bm.free()
    return me


def sweep(path, section, closed=False):
    """Lofts a list of 3D points per station: `section(i)` returns one ring."""
    bm = bmesh.new()
    rings = [[bm.verts.new(v) for v in section(i)] for i in range(path)]
    n = len(rings[0])
    pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if closed else [])
    for a, b in pairs:
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    if not closed:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
    me = bpy.data.meshes.new("sweep")
    bm.to_mesh(me)
    bm.free()
    return me


def surface(nx, ny, at, back=None):
    """A sheet from `at(u, v)`, both 0 to 1; `back` closes it behind with a flat rim at that offset."""
    bm = bmesh.new()
    rows = [[bm.verts.new(at(i / nx, j / ny)) for i in range(nx + 1)] for j in range(ny + 1)]
    for j in range(ny):
        for i in range(nx):
            bm.faces.new((rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]))
    if back:
        rim = rows[0] + [r_[-1] for r_ in rows[1:]] + rows[-1][-2::-1] + [r_[0] for r_ in rows[-2:0:-1]]
        low = [bm.verts.new(v.co + Vector(back)) for v in rim]
        for i in range(len(rim)):
            j = (i + 1) % len(rim)
            bm.faces.new((rim[j], rim[i], low[i], low[j]))
        bm.faces.new(low)
    me = bpy.data.meshes.new("surface")
    bm.to_mesh(me)
    bm.free()
    return me


def stitch(a, b, out, r, rise=1.0, n=9, sides=8):
    """One stitch of thread from hole to hole: it comes up out of the leather, lies on it and goes back in."""
    a, b, out = Vector(a), Vector(b), Vector(out).normalized()
    along = (b - a).normalized()
    side = along.cross(out).normalized()

    def ring(i):
        t = i / (n - 1)
        # Steep at the holes, flat between them.
        lift = r * rise * (1 - abs(2 * t - 1) ** 5) * 1.35 - r * 0.75
        c = a.lerp(b, t) + out * lift
        k = 0.72 + 0.28 * (1 - abs(2 * t - 1) ** 4)
        return [c + side * math.cos(q) * r * 1.12 * k + out * math.sin(q) * r * 0.92 * k for q in (j * TAU / sides for j in range(sides))]

    me = sweep(n, ring)
    # Along and around, so the page can lay the twist of the thread on it.
    uv = me.uv_layers.new(name="UVMap").data
    for poly in me.polygons:
        loops = list(poly.loop_indices)
        idx = [me.loops[l].vertex_index for l in loops]
        wrap = max(i % sides for i in idx) - min(i % sides for i in idx) > sides / 2
        for l, i in zip(loops, idx):
            k = i % sides
            uv[l].uv = ((i // sides) / (n - 1), (k + (sides if wrap and k < sides / 2 else 0)) / sides / 2)
    return me


def seam(points, per, r, out, slant=0.0, fill=0.80, rise=1.0):
    """Hand stitches along a line of points, evenly spaced to fit it. Also returns where the holes are."""
    pts = [Vector(p) for p in points]
    legs = [(q - p).length for p, q in zip(pts, pts[1:])]
    total = sum(legs)
    n = max(1, round(total / per))
    out = Vector(out).normalized()

    def at(s):
        for p, q, leg in zip(pts, pts[1:], legs):
            if s <= leg + 1e-9:
                return p.lerp(q, s / leg), (q - p).normalized()
            s -= leg
        return pts[-1], (pts[-1] - pts[-2]).normalized()

    made, holes = [], []
    for i in range(n):
        s = total * (i + 0.5) / n
        c, along = at(s)
        side = along.cross(out).normalized()
        half = total / n * fill / 2
        a, b = c - along * half + side * slant * per, c + along * half - side * slant * per
        made.append(stitch(a, b, out, r, rise))
        holes += [a, b]
    return made, holes


def rock(size, seed=0.0, flat=0.6, detail=4, rough=0.16):
    """A worn stone, sitting on the floor."""
    from mathutils import noise

    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=detail, radius=1.0)
    for v in bm.verts:
        d = v.co.normalized()
        k = 1 + rough * 1.5 * noise.noise(d * 1.15 + Vector((seed, 0, 0))) + rough * 0.5 * noise.noise(d * 2.9 + Vector((0, seed, 3)))
        v.co = Vector((d.x * size[0], d.y * size[1], d.z * size[2])) * k
        # Flattened on top and cut off below.
        top = size[2] * flat
        if v.co.z > top:
            v.co.z = top + (v.co.z - top) * 0.25
        v.co.z = max(v.co.z, -size[2] * 0.25)
    me = bpy.data.meshes.new("rock")
    bm.to_mesh(me)
    bm.free()
    me.transform(Matrix.Translation((0, 0, size[2] * 0.2)))
    return me


def blade(length, wide, droop=0.3, curl=0.25, n=9):
    """A bamboo leaf growing along x from the origin, folded a little along its rib."""
    def at(u, v):
        w = wide * 2.9 * u ** 0.62 * (1 - u) ** 1.15
        q = (v - 0.5) * 2
        return (u * length, q * w, -droop * length * u * u + abs(q) * w * curl)

    return surface(n, 2, at)


def moved(me, x=0.0, y=0.0, z=0.0, rx=0.0, ry=0.0, rz=0.0):
    me.transform(Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, "Z") @ Matrix.Rotation(ry, 4, "Y") @ Matrix.Rotation(rx, 4, "X"))
    return me


# ------------------------------------------------------------------ the model
class Model:
    """Collects parts, then writes <name>.glb and its baked shading."""

    def __init__(self, name):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.name = name
        self.groups = {}
        self.pivots = {}
        self.lift = 0.0  # raises everything, for parts drawn about their own middle

    def pivot(self, name, at=(0, 0, 0), parent=None):
        self.pivots[name] = (Vector(at), parent)
        return name

    def add(self, me, mat, pivot="Body", uv="flat", axis="z", centre=(0, 0, 0), seed=None):
        """`seed` (0 to 1) is for finishes that are solid all through, such as wood: it says which piece of the plank this is.
        `uv` may be "own" when the mesh brings its own. Otherwise `uv` is flat (as seen along `axis`), top (the same, sides too, for printed parts) or round (circling `axis`): grain follows it."""
        c = Vector(centre)
        order = {"z": (0, 1, 2), "y": (0, 2, 1), "x": (1, 2, 0)}[axis]
        layer = (me.uv_layers.get("UVMap") or me.uv_layers.new(name="UVMap")).data
        me.update()
        for poly in me.polygons:
            if uv == "own":
                break
            if seed is not None:
                for i in poly.loop_indices:
                    layer[i].uv = (seed, 0.5)
                continue
            pts = [me.vertices[me.loops[i].vertex_index].co - c for i in poly.loop_indices]
            pts = [(p[order[0]], p[order[1]], p[order[2]]) for p in pts]
            if uv != "round":
                n = [abs(poly.normal[k]) for k in order]
                side = max(range(3), key=lambda k: n[k])
                pick = {2: (0, 1), 1: (0, 2), 0: (1, 2)}[side] if n[2] < 0.6 and uv == "flat" else (0, 1)
                vals = [(p[pick[0]] / 4 + 0.5, p[pick[1]] / 4 + 0.5) for p in pts]
            else:
                a0 = math.atan2(sum(p[1] for p in pts), sum(p[0] for p in pts))
                vals = []
                for p in pts:
                    r = math.hypot(p[0], p[1])
                    d = (math.atan2(p[1], p[0]) - a0 + math.pi) % TAU - math.pi if r > 1e-6 else 0
                    vals.append(((a0 + d) / TAU / 2 + 0.5, (r + p[2]) / 8 + 0.5))
            for i, v in zip(poly.loop_indices, vals):
                layer[i].uv = v
        me.transform(Matrix.Translation((0, 0, self.lift)))
        self.groups.setdefault((pivot, mat), []).append(me)

    # Everything below turns the parts into files.
    def _join(self):
        self.objects = []
        nodes = {}
        for name, (at, parent) in self.pivots.items():
            e = bpy.data.objects.new(name, None)
            bpy.context.scene.collection.objects.link(e)
            e.location = at - (self.pivots[parent][0] if parent else Vector())
            if parent:
                e.parent = nodes[parent]
            nodes[name] = e
        for (pivot, mat), meshes in self.groups.items():
            bm = bmesh.new()
            for me in meshes:
                bm.from_mesh(me)
            at = self.pivots[pivot][0] if pivot in self.pivots else Vector()
            bmesh.ops.translate(bm, verts=bm.verts, vec=-at)
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
            bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            me = bpy.data.meshes.new(f"{pivot}_{mat}")
            bm.to_mesh(me)
            bm.free()
            for p in me.polygons:
                p.use_smooth = True
            me.set_sharp_from_angle(angle=math.radians(38))
            me.materials.append(bpy.data.materials.get(mat) or bpy.data.materials.new(mat))
            ob = bpy.data.objects.new(f"{pivot}_{mat}", me)
            bpy.context.scene.collection.objects.link(ob)
            if pivot in nodes:
                ob.parent = nodes[pivot]
            w = ob.modifiers.new("n", "WEIGHTED_NORMAL")
            w.keep_sharp = True
            self.objects.append(ob)
        bpy.context.view_layer.update()

    # Too fine to be worth shading, or not solid: they cast shade but carry none.
    UNSHADED = ("Thread", "Leaf", "Bell", "Water", "Stream", "Cord", "Slip")

    def _shaded(self):
        return [o for o in self.objects if not o.name.rsplit("_", 1)[-1].startswith(self.UNSHADED)]

    def _select(self, obs):
        for o in bpy.context.scene.objects:
            o.select_set(o in obs)
        bpy.context.view_layer.objects.active = obs[0]

    def _unwrap(self):
        for o in self.objects:
            uv = o.data.uv_layers.new(name="AO")
            o.data.uv_layers.active = uv
        self._select(self._shaded())
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.005, area_weight=0.0, correct_aspect=False, scale_to_bounds=False)
        bpy.ops.object.mode_set(mode="OBJECT")

    def _bake(self, obs, size, path, samples, blur=0):
        img = bpy.data.images.new(path, size, size, float_buffer=False)
        img.colorspace_settings.name = "Non-Color"
        img.generated_color = (1, 1, 1, 1)
        for m in {s.material for o in obs for s in o.material_slots}:
            t = m.node_tree.nodes.new("ShaderNodeTexImage")
            t.image = img
            m.node_tree.nodes.active = t
        for o in obs:
            if "AO" in o.data.uv_layers:
                o.data.uv_layers["AO"].active_render = True
        sc = bpy.context.scene
        sc.render.engine = "CYCLES"
        sc.cycles.samples = samples
        sc.cycles.use_denoising = False
        sc.render.bake.margin = 2
        sc.render.bake.margin_type = "EXTEND"
        self._select(obs)
        bpy.ops.object.bake(type="AO")
        for o in obs:
            if "AO" in o.data.uv_layers:
                o.data.uv_layers["UVMap"].active_render = True
        img.filepath_raw = path + ".png"
        img.file_format = "PNG"
        img.save()
        from PIL import ImageFilter

        im = Image.open(path + ".png").convert("L")
        # Covered faces bake black; nothing you can see should be that dark, nor speckled.
        im = im.filter(ImageFilter.MedianFilter(3)) if not blur else im
        im = im.point(lambda v: max(v, 46)) if not blur else im
        if blur:
            im = im.filter(ImageFilter.GaussianBlur(blur))
        im.save(path + ".webp", quality=70, method=6)
        os.remove(path + ".png")

    def build(self, out, size=1024, reach=0.45, floor=2.5, samples=112, hide_floor=(), grounds_at=None):
        """`floor` is half the width of the square of floor that is shaded. `grounds_at` adds other floors, by name and placing, for objects that move."""
        grounds_at = {"floor": Matrix.Identity(4), **(grounds_at or {})}
        self._join()
        self._unwrap()
        world = bpy.data.worlds.new("w")
        bpy.context.scene.world = world
        world.light_settings.distance = reach
        grounds = []
        for suffix, turn in grounds_at.items():
            fl = bpy.data.meshes.new(suffix)
            fl.from_pydata([(-floor, -floor, 0), (floor, -floor, 0), (floor, floor, 0), (-floor, floor, 0)], [], [(0, 1, 2, 3)])
            layer = fl.uv_layers.new(name="AO")
            for i, v in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
                layer.data[i].uv = v
            fl.uv_layers.new(name="UVMap")
            fl.materials.append(bpy.data.materials.new(suffix))
            g = bpy.data.objects.new(suffix, fl)
            g.matrix_world = turn
            g.hide_render = suffix != "floor"
            bpy.context.scene.collection.objects.link(g)
            grounds.append(g)
        os.makedirs(out, exist_ok=True)
        base = os.path.join(out, self.name)
        self._bake(self._shaded(), size, base + "-ao", samples)
        world.light_settings.distance = 1.1
        for o in self.objects:
            if any(o.name.startswith(h) for h in hide_floor) or o.name.rsplit("_", 1)[-1].startswith(("Water", "Stream", "Bell")):
                o.hide_render = True
        for g in grounds:
            for o in grounds:
                o.hide_render = o is not g
            self._bake([g], 256, f"{base}-{g.name}", 160, blur=1.2)
        for g in grounds:
            bpy.data.objects.remove(g, do_unlink=True)
        bpy.ops.object.select_all(action="SELECT")
        bpy.ops.export_scene.gltf(
            filepath=base + "-raw.glb", export_format="GLB", use_selection=True, export_apply=True,
            export_animations=False, export_cameras=False, export_lights=False, export_image_format="NONE",
            export_texcoords=True, export_normals=True, export_tangents=False, export_yup=True)
        dg = bpy.context.evaluated_depsgraph_get()
        tris = sum(len(p.vertices) - 2 for o in self.objects for p in o.evaluated_get(dg).data.polygons)
        print(f"{self.name}: {len(self.objects)} meshes, {tris} triangles, {os.path.getsize(base + '-raw.glb') // 1024} KB raw")
