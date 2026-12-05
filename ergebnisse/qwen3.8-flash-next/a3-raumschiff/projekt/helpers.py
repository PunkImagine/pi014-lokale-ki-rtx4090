"""Netz-Helfer: Boxen, Drehkoerper, Prismen, Waende mit Tueroeffnungen."""
import itertools
import math

import bpy
import bmesh
from mathutils import Matrix, Vector, Euler

_counters = {}


def uniq(base):
    n = _counters[base] = _counters.get(base, 0) + 1
    return "%s_%02d" % (base, n)


def collection(name):
    scene = bpy.context.scene
    c = bpy.data.collections.get(name)
    if c is None:
        c = bpy.data.collections.new(name)
        scene.collection.children.link(c)
    return c


def finish(a=None, b=None, coll_name=None, mat=None, smooth=True,
           sharp=35.0, coll=None, solid=None, shade=True):
    """BMesh -> Objekt. Akzeptiert finish(name, bm, ...) und finish(bm, name, ...)."""
    if hasattr(a, "faces"):
        bm, name = a, b
    else:
        bm, name = b, a
    coll_name = coll_name or coll or "Aussen"
    if solid:
        bmesh.ops.solidify(bm, geom=list(bm.faces) + list(bm.edges) + list(bm.verts),
                           thickness=abs(solid),
                           use_even_offset=True, use_relative_offset=False)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if mat is not None:
        me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    collection(coll_name).objects.link(ob)
    if smooth and shade:
        for p in me.polygons:
            p.use_smooth = True
        if sharp is not None:
            lim = math.cos(math.radians(sharp))
            faces_of = {}
            for p in me.polygons:
                for ek in p.edge_keys:
                    faces_of.setdefault((min(ek), max(ek)), []).append(p.index)
            for e in me.edges:
                k = (min(e.vertices), max(e.vertices))
                fs = faces_of.get(k, ())
                if len(fs) == 2:
                    if me.polygons[fs[0]].normal.dot(me.polygons[fs[1]].normal) < lim:
                        e.use_edge_sharp = True
    return ob


def _mat4(loc, rot):
    r = Euler(rot, "XYZ").to_matrix().to_4x4() if rot else Matrix.Identity(4)
    return Matrix.Translation(Vector(loc)) @ r


# ---------------------------------------------------------------- primitive
def box(name, size, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, coll="Aussen",
        smooth=False):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0,
                          matrix=_mat4(loc, rot) @ Matrix.Scale(1.0, 4,
                                                                Vector(size)))
    return finish(uniq(name), bm, coll, mat, smooth=smooth)


def cyl(name, r, depth, loc=(0, 0, 0), rot=(0, 0, 0), seg=24, mat=None,
        coll="Aussen", smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r,
                          radius2=r, depth=depth, matrix=_mat4(loc, rot))
    return finish(uniq(name), bm, coll, mat, smooth=smooth)


def tube(name, r_out, r_in, depth, loc=(0, 0, 0), rot=(0, 0, 0), seg=24,
         mat=None, coll="Aussen"):
    """offenes Rohr (zwei konzentrische Zylinder, ohne Deckel)"""
    bm = bmesh.new()
    rings = []
    for rr, off in ((r_out, 1), (r_in, -1)):
        ring = []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            ring.append(bm.verts.new((rr * math.cos(a), rr * math.sin(a),
                                      -depth / 2 if off < 0 else depth / 2)))
        rings.append(ring)
    for i in range(seg):
        j = (i + 1) % seg
        bm.faces.new([rings[0][i], rings[0][j], rings[1][j], rings[1][i]])
    bm.normal_update()
    return finish(uniq(name), bm, coll, mat, smooth=smooth)


def cone(name, r1, r2, depth, loc=(0, 0, 0), rot=(0, 0, 0), seg=24, mat=None,
         coll="Aussen", smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1,
                          radius2=r2, depth=depth, matrix=_mat4(loc, rot))
    return finish(uniq(name), bm, coll, mat, smooth=smooth)


def sphere(name, r, loc=(0, 0, 0), u=24, v=14, mat=None, coll="Aussen",
           scale=(1, 1, 1)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r,
                              matrix=Matrix.Scale(1.0, 4, Vector(scale))
                              if scale != (1, 1, 1) else Matrix.Identity(4))
    if any(loc):
        bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)),
                            verts=bm.verts)
    return finish(uniq(name), bm, coll, mat)


def torus(name, R, r, loc=(0, 0, 0), rot=(0, 0, 0), maj=28, minor=10,
          mat=None, coll="Aussen"):
    bm = bmesh.new()
    rings = []
    for i in range(maj):
        th = 2 * math.pi * i / maj
        cx, cy = R * math.cos(th), R * math.sin(th)
        rx, ry = math.cos(th), math.sin(th)
        ring = []
        for j in range(minor):
            ph = 2 * math.pi * j / minor
            p = Vector((cx + r * math.cos(ph) * rx,
                        cy + r * math.cos(ph) * ry,
                        r * math.sin(ph)))
            ring.append(bm.verts.new(p))
        rings.append(ring)
    for i in range(maj):
        j = (i + 1) % maj
        bm.faces.new([rings[i][0], rings[j][0], rings[j][1], rings[i][1]])
        for k in range(1, minor - 1):
            bm.faces.new([rings[i][k], rings[j][k], rings[j][k + 1],
                          rings[i][k + 1]])
        bm.faces.new([rings[i][minor - 1], rings[j][minor - 1], rings[j][0],
                      rings[i][0]])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    if rot or any(loc):
        bmesh.ops.transform(bm, matrix=_mat4(loc, rot), verts=bm.verts)
    return finish(uniq(name), bm, coll, mat)


def lathe(name, profile, steps=36, sx=1.0, sz=1.0, mat=None, coll="Aussen",
          axis="Y", smooth=True, cap_open=False):
    """Drehkoerper: profile = [(achs_koordinate, radius), ...]; Querschnitt
    elliptisch skaliert mit sx (X) und sz (Querachse)."""
    bm = bmesh.new()
    rings = []
    for a, r in profile:
        if r <= 1e-5:
            p = _pt(bm, axis, a, 0.0, 0.0, 0.0, sx, sz)
            rings.append([p])
        else:
            ring = []
            for i in range(steps):
                th = 2 * math.pi * i / steps
                ring.append(_pt(bm, axis, a, r * math.cos(th),
                                r * math.sin(th), 0.0, sx, sz))
            rings.append(ring)
    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        if len(r0) == 1 and len(r1) == 1:
            continue
        if len(r0) == 1:
            for j in range(len(r1)):
                bm.faces.new([r0[0], r1[j], r1[(j + 1) % len(r1)]])
        elif len(r1) == 1:
            for j in range(len(r0)):
                bm.faces.new([r1[0], r0[(j + 1) % len(r0)], r0[j]])
        else:
            for j in range(steps):
                k2 = (j + 1) % steps
                bm.faces.new([r0[j], r0[k2], r1[k2], r1[j]])
    if cap_open and len(rings[-1]) > 1:
        bm.faces.new(list(reversed(rings[-1])))
    if cap_open is False and len(rings[-1]) > 1:
        bm.faces.new(list(reversed(rings[-1])))
    return finish(uniq(name), bm, coll, mat, smooth=smooth)


def _pt(bm, axis, a, u, v, _off, sx, sz):
    """Punkt eines Drehkoerpers: a entlang der Achse, u/v in der Querebene."""
    x, z = u * sx, v * sz
    if axis == "Y":
        return bm.verts.new((x, a, z))
    if axis == "Z":
        return bm.verts.new((x, v * sx, a))
    return bm.verts.new((a, x, z))


def prism(name, pts, a0, a1, axis="Z", loc=(0, 0, 0), rot=(0, 0, 0), mat=None,
          coll="Aussen", smooth=False):
    """Prisma: 2D-Polygon (u,v) senkrecht zur Achse, extrudiert a0..a1."""
    bm = bmesh.new()
    vb, vt = [], []
    for (u, v) in pts:
        vb.append(_pt3(bm, axis, a0, u, v))
        vt.append(_pt3(bm, axis, a1, u, v))
    n = len(pts)
    bm.faces.new(list(reversed(vb)))
    bm.faces.new(vt)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([vb[i], vb[j], vt[j], vt[i]])
    if rot or any(loc):
        bmesh.ops.transform(bm, matrix=_mat4(loc, rot), verts=bm.verts)
    return finish(uniq(name), bm, coll, mat, smooth=smooth)


def _pt3(bm, axis, a, u, v):
    if axis == "Z":
        return bm.verts.new((u, v, a))
    if axis == "Y":
        return bm.verts.new((u, a, v))
    return bm.verts.new((a, u, v))


# ------------------------------------------------------------------ Wände
def wall(name, axis, coord, u0, u1, v0, v1, holes=(), thick=0.14, mat=None,
         coll="Innen", smooth=False):
    """Wand mit rechteckigen Öffnungen. axis: Normale. u/v: Achsen der Wand.
    Oeffnungen: (u0,u1,v0,v1), ueberlappen sich nicht in u."""
    us = sorted({u0, u1} | {h[0] for h in holes} | {h[1] for h in holes})
    for a, b in zip(us[:-1], us[1:]):
        if b - a < 1e-6:
            continue
        hole = next((h for h in holes if h[0] <= a + 1e-6 and b <= h[1] + 1e-6),
                    None)
        if hole is None:
            _slab(name, axis, coord, a, b, v0, v1, thick, mat, coll, smooth)
        else:
            if hole[2] - v0 > 1e-6:
                _slab(name, axis, coord, a, b, v0, hole[2], thick, mat, coll,
                      smooth)
            if v1 - hole[3] > 1e-6:
                _slab(name, axis, coord, a, b, hole[3], v1, thick, mat, coll,
                      smooth)
    return None


def _slab(name, axis, coord, u0, u1, v0, v1, thick, mat, coll, smooth):
    du, dv = u1 - u0, v1 - v0
    cu, cv, cc = (u0 + u1) / 2, (v0 + v1) / 2, coord
    if axis == "Y":
        size, loc = (du, thick, dv), (cu, cc, cv)
    elif axis == "X":
        size, loc = (thick, du, dv), (cc, cu, cv)
    else:  # Z
        size, loc = (du, dv, thick), (cu, cv, cc)
    return box(name, size, loc=loc, mat=mat, coll=coll, smooth=smooth)


def room(name, x0, x1, y0, y1, z0, z1, doors=None, thick=0.14, mat=None,
         coll="Innen"):
    """Geschlossene Raumbox; doors: dict (x0|x1|y0|y1) -> list of Oeffnungen."""
    doors = doors or {}
    wall(name + "_boden", "Z", z0 - thick / 2, x0, x1, y0, y1,
         thick=thick * 1.4, mat=mat, coll=coll)
    wall(name + "_decke", "Z", z1 + thick / 2, x0, x1, y0, y1,
         thick=thick * 1.4, mat=mat, coll=coll)
    wall(name + "_x0", "X", x0 - thick / 2, y0, y1, z0, z1,
         holes=doors.get("x0", ()), thick=thick, mat=mat, coll=coll)
    wall(name + "_x1", "X", x1 + thick / 2, y0, y1, z0, z1,
         holes=doors.get("x1", ()), thick=thick, mat=mat, coll=coll)
    wall(name + "_y0", "Y", y0 - thick / 2, x0, x1, z0, z1,
         holes=doors.get("y0", ()), thick=thick, mat=mat, coll=coll)
    wall(name + "_y1", "Y", y1 + thick / 2, x0, x1, z0, z1,
         holes=doors.get("y1", ()), thick=thick, mat=mat, coll=coll)


def cyl_between(name, a, b, r, mat=None, coll="Aussen", seg=14, smooth=True):
    a, b = Vector(a), Vector(b)
    d = b - a
    rot = d.normalized().to_track_quat("Z", "Y").to_euler()
    return cyl(name, r, d.length, loc=((a + b) / 2), rot=rot, seg=seg,
               mat=mat, coll=coll, smooth=smooth)


def orient(direction, up="Y"):
    return Vector(direction).normalized().to_track_quat("Z", up).to_euler()


def purge():
    """Szene vollstaendig leeren (Objekte, Meshes, Materialien, Lights, Cameras)."""
    for block_list in (bpy.data.objects, bpy.data.meshes, bpy.data.materials,
                       bpy.data.lights, bpy.data.cameras, bpy.data.curves,
                       bpy.data.actions, bpy.data.worlds):
        for b in list(block_list):
            if b.users == 0 or block_list is bpy.data.objects:
                try:
                    block_list.remove(b)
                except Exception:
                    pass
    for c in list(bpy.data.collections):
        try:
            bpy.data.collections.remove(c)
        except Exception:
            pass


def aim(obj, target, up="Z"):
    """Objekt zeigen: -Z Achse auf Zielpunkt (Kamera-/Lichtkonvention)."""
    d = Vector(target) - Vector(obj.location)
    if d.length < 1e-6:
        return obj
    phi = math.atan2(d.x, -d.y)
    th = math.atan2(math.hypot(d.x, d.y), -d.z)
    obj.rotation_euler = (th, 0.0, phi + math.pi)
    return obj


def bm():
    """Neuer BMesh-Container (Kuerzung)."""
    return bmesh.new()


def area(name, size, energy, loc=(0.0, 0.0, 0.0), rot=(0.0, 0.0, 0.0),
         color=(1.0, 1.0, 1.0), coll="Innenlicht"):
    """Flaechenlicht (Quadrat)."""
    ld = bpy.data.lights.new(name, type="AREA")
    ld.shape = "SQUARE"
    ld.size = max(0.05, float(size[0]))
    ld.energy = float(energy)
    ld.color = color
    ob = bpy.data.objects.new(name, ld)
    collection(coll).objects.link(ob)
    ob.location = loc
    ob.rotation_euler = rot
    return ob
