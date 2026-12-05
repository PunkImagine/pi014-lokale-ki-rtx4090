# Helfe: bmesh-Primer (Blender 5.2, headless)
import bpy
import bmesh
import math
import mathutils

NGE = 42


def new_obj(name, me, mat=None, coll=None):
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if mat is not None:
        me.materials.append(mat)
    if coll is not None:
        coll.objects.link(ob)
    return ob


def make_box(name, dx, dy, dz, loc, mat=None, coll=None):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    sx, sy, sz = dx / 2, dy / 2, dz / 2
    vs = [bm.verts.new((sx * x, sy * y, sz * z)) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    for f in ((0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (3, 2, 6, 7), (0, 4, 7, 3), (1, 2, 6, 5)):
        bm.faces.new([vs[i] for i in f])
    bm.to_mesh(me)
    bm.free()
    ob = new_obj(name, me, mat, coll)
    ob.location = loc
    return ob


def make_cyl(r1, r2, h, loc, name, mat=None, coll=None, n=14, axis="z"):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    a = [i * 2 * math.pi / n for i in range(n)]
    vs0 = [bm.verts.new((r1 * math.cos(t), r1 * math.sin(t), -h / 2)) for t in a]
    vs1 = [bm.verts.new((r2 * math.cos(t), r2 * math.sin(t), h / 2)) for t in a]
    for i in range(n):
        bm.faces.new([vs0[i], vs1[i], vs1[(i + 1) % n], vs0[(i + 1) % n]])
    bm.faces.new(vs0)
    bm.faces.new(vs1)
    bm.to_mesh(me)
    bm.free()
    ob = new_obj(name, me, mat, coll)
    if axis == "x":
        ob.rotation_euler = (0.0, math.pi / 2, 0.0)
    ob.location = loc
    return ob


def make_hull(rings, name="Rumpf"):
    # rings: (x, yr, zr, zc), von Nase (+x) nach Heck (-x)
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    a = [i * 2 * math.pi / NGE for i in range(NGE)]
    rv = []
    for x, yr, zr, zc in rings:
        rv.append([bm.verts.new((x, yr * math.sin(t), zc + zr * math.cos(t))) for t in a])
    for i in range(len(rv) - 1):
        for j in range(NGE):
            bm.faces.new([rv[i][j], rv[i][(j + 1) % NGE], rv[i + 1][(j + 1) % NGE], rv[i + 1][j]])
    nc = bm.verts.new((rings[0][0] + 0.9, rings[0][3], 0.0))
    for j in range(NGE):
        bm.faces.new([nc, rv[0][j], rv[0][(j + 1) % NGE]])
    tc = bm.verts.new((rings[-1][0] - 0.9, rings[-1][3], 0.0))
    for j in range(NGE):
        bm.faces.new([tc, rv[-1][(j + 1) % NGE], rv[-1][j]])
    bm.to_mesh(me)
    bm.free()
    return me


def aim(ob, target):
    v = mathutils.Vector(target) - mathutils.Vector(ob.location)
    ob.rotation_euler = v.to_track_quat("-Z", "Y").to_euler()


def make_light(name, loc, target, power, size=1.0, kind="AREA", color=(1, 1, 1)):
    d = bpy.data.lights.new(name, kind)
    d.energy = power
    d.color = color
    if kind == "AREA":
        d.size = size
        d.shape = "RECTANGLE"
    ob = bpy.data.objects.new(name, d)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    aim(ob, target)
    return ob


def key_loc(ob, frame, xyz):
    ob.location = xyz
    for ch, v in enumerate(xyz):
        ob.keyframe_insert(f"location{ch + 1}", frame=frame)
