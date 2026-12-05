"""Aussenform der MERIDIAN KV-9: Rumpf, Bruecke, Tragflaechen, Antrieb, Details."""
import math
import random

from mathutils import Vector

import helpers as H
import layout as L


def hull_radius(y):
    p = L.HULL_PROFILE
    if y >= p[0][0]:
        return 0.0
    for (a0, r0), (a1, r1) in zip(p[:-1], p[1:]):
        if a1 <= y <= a0:
            t = (y - a0) / (a1 - a0)
            return r0 + t * (r1 - r0)
    return p[-1][1]


def surface(y, theta):
    """Punkt + Ausennormalen auf der Huellenhaut."""
    r = hull_radius(y)
    sx, sz = L.HULL_SX, L.HULL_SZ
    p = Vector((r * sx * math.cos(theta), y, r * sz * math.sin(theta)))
    n = Vector((math.cos(theta) / sx, 0.0, math.sin(theta) / sz)).normalized()
    return p, n


def hull_band(name, m, y0, y1, thick=0.05, steps=44):
    prof = []
    for i in range(6):
        y = y0 + (y1 - y0) * i / 5
        prof.append((y, hull_radius(y) + thick))
    prof.append((y1, hull_radius(y1) + thick))
    return H.lathe(name, prof, steps=steps, sx=L.HULL_SX, sz=L.HULL_SZ,
                   mat=m, coll="Aussen", cap_open=True)


def build(m):
    objs = []
    add = objs.append

    # ---------------- 1. Rumpf ------------------------------------------
    add(H.lathe("Rumpf", L.HULL_PROFILE, steps=48, sx=L.HULL_SX,
                sz=L.HULL_SZ, mat=m["rumpf"], coll="Aussen"))
    add(hull_band("Band", m["akzent"], 16.4, 17.2))
    add(hull_band("Band", m["akzent_blau"], 6.0, 7.4))
    add(hull_band("Band", m["akzent"], -20.5, -19.4))
    add(hull_band("Band", m["rumpf_dunkel"], -13.0, -11.5, thick=0.09))

    # Kielleiste (Bauch)
    add(H.prism("Kielleiste", [(-1.7, 0.2), (1.7, 0.2), (1.0, -1.15),
                               (-1.0, -1.15)], -23.0, 19.0, axis="Y",
                loc=(0, 0, -3.05), mat=m["panzer"], coll="Aussen"))
    # Rueckgrat
    add(H.prism("Rueckgrat", [(-1.5, 0.0), (1.5, 0.0), (1.15, 1.10),
                              (-1.15, 1.10)], -24.0, 16.5, axis="Y",
                loc=(0, 0, 3.55), mat=m["rumpf_dunkel"], coll="Aussen"))
    # Bugsporn / Sensorpike
    add(H.cone("Bugspitze", 0.42, 0.0, 3.6, loc=(0, 31.6, 0.35),
               rot=(math.radians(-90), 0, 0), seg=12, mat=m["metall_dunkel"],
               coll="Aussen"))

    # ---------------- 2. Bruecke ---------------------------------------
    add(H.prism("Bruecke", [(7.0, 2.30), (18.6, 2.30), (16.7, 5.05),
                            (8.7, 5.05)], -2.35, 2.35, axis="X",
                mat=m["rumpf"], coll="Aussen"))
    # Frontscheibe der Bruecke (sraege Scheiben + Stege)
    slant = math.radians(124.0)
    for i, x in enumerate((-1.95, -1.15, -0.35, 0.45, 1.25, 2.05)):
        add(H.box("Brueckenscheibe", (0.74, 2.95, 0.07),
                  loc=(x, 17.55, 3.72), rot=(slant, 0, 0), mat=m["glas"],
                  coll="Aussen"))
    for x in (-2.35, -1.55, -0.75, 0.05, 0.85, 1.65, 2.35):
        add(H.box("Steg", (0.10, 3.05, 0.16), loc=(x, 17.42, 3.72),
                  rot=(slant, 0, 0), mat=m["metall_dunkel"], coll="Aussen"))
    # Seitenfenster
    for sx in (-1, 1):
        add(H.box(" Seitenfenster", (0.07, 3.4, 0.9), loc=(sx * 2.42, 14.6, 3.9),
                  mat=m["glas"], coll="Aussen"))
    # Brueckendach + Mast + Schuessel
    add(H.box("Brueckendach", (4.4, 11.0, 0.38), loc=(0, 12.9, 5.2),
              mat=m["rumpf_dunkel"], coll="Aussen"))
    add(H.cyl("Mast", 0.11, 4.2, loc=(0, 11.2, 7.4), seg=10,
              mat=m["metall_meta"], coll="Aussen"))
    add(H.sphere("Schuessel", 1.0, loc=(0, 11.2, 9.4), u=20, v=10,
                 mat=m["metall_meta"], scale=(1, 1, 0.55)))
    add(H.cyl("Mastspitze", 0.06, 2.4, loc=(0, 11.2, 10.6), seg=8,
              mat=m["metall_dunkel"], coll="Aussen"))
    add(H.sphere("Nav_Licht", 0.16, loc=(0, 11.2, 11.9), u=10, v=8,
                 mat=m["glueh_blau"], coll="Aussen", scale=(1, 1, 1)))
    add(H.box("Sensorbalken", (7.2, 0.30, 0.30), loc=(0, 13.6, 5.6),
              mat=m["metall_dunkel"], coll="Aussen"))
    add(H.sphere("Sensorkugel", 0.62, loc=(0, 3.2, 4.45), u=18, v=12,
                 mat=m["metall_meta"], coll="Aussen"))

    # ---------------- 3. Tragflaechen ----------------------------------
    plan = [(2.0, 6.5), (14.6, -5.2), (14.6, -10.0), (2.0, -9.2)]
    for sx, dih in ((1, 0.0), (-1, 0.0)):
        pts = [(sx * u, v) for (u, v) in plan]
        add(H.prism("Tragflaeche", pts, 2.58, 3.22, axis="Z",
                    rot=(0, math.radians(dih), 0), mat=m["rumpf"],
                    coll="Aussen"))
        a = Vector((sx * 2.0, 6.5, 2.90))
        b = Vector((sx * 14.6, -5.2, 2.90))
        add(H.cyl_between("Anlaufkante", a + Vector((0, 0, 0.16)),
                          b + Vector((0, 0, 0.16)), 0.32, mat=m["rumpf"],
                          coll="Aussen"))
        # Landeklappen-Linien
        for k in range(3):
            t0, t1 = 0.25 + 0.24 * k, 0.42 + 0.24 * k
            p0 = a.lerp(b, t0) + Vector((0, -2.6, -0.33))
            p1 = a.lerp(b, t1) + Vector((0, -2.6, -0.33))
            add(H.cyl_between("Klappenlinie", p0, p1, 0.05,
                              mat=m["rumpf_dunkel"], coll="Aussen", seg=6,
                              smooth=True))
        # Flaechenendo-Gondel
        add(H.cyl("Fluegelspitze", 0.62, 5.6, loc=(sx * 14.3, -6.4, 2.90),
                  rot=(math.radians(90), 0, 0), seg=20, mat=m["panzer"],
                  coll="Aussen"))
        add(H.torus("Spitzenring", 0.62, 0.12, loc=(sx * 14.3, -9.1, 2.90),
                    rot=(math.radians(90), 0, 0), maj=20, minor=8,
                    mat=m["akzent_blau"], coll="Aussen"))
        add(H.sphere("Nav_Licht", 0.2, loc=(sx * 14.3, -9.35, 2.90), u=10, v=8,
                     mat=m["glueh_trieb"] if sx > 0 else m["glueh_blau"],
                     coll="Aussen"))
        # Wurzelverkleidung
        add(H.sphere("Wurzelverkleidung", 1.5, loc=(sx * 3.4, -1.5, 2.88),
                     u=18, v=12, mat=m["rumpf"],
                     scale=(0.9, 2.6, 1.15)))
        # Pylon zum Rumpf
        add(H.box("Pylon", (2.6, 3.0, 3.6), loc=(sx * 4.2, -1.6, 1.30),
                  rot=(0, 0, math.radians(sx * 8)), mat=m["rumpf_dunkel"],
                  coll="Aussen"))

    # Vorfluegel (Canards) am Bug
    for sx in (1, -1):
        add(H.prism("Canard", [(2.2, 24.0), (6.6, 20.2), (6.6, 18.4),
                              (2.2, 21.0)], -0.16, 0.16, axis="Z",
                    rot=(0, math.radians(sx * -6), 0),
                    mat=m["rumpf_dunkel"], coll="Aussen"))

    # ---------------- 4. Antrieb --------------------------------------
    # Mitteltrieb
    add(H.cyl("Trieb_Mitte", 2.25, 9.0, loc=(0, -30.5, 0),
              rot=(math.radians(90), 0, 0), seg=32, mat=m["panzer"],
              coll="Aussen"))
    add(H.cone("Trieb_Mitte_Verjng", 2.25, 2.75, 2.4, loc=(0, -26.2, 0),
               rot=(math.radians(-90), 0, 0), seg=32, mat=m["rumpf_dunkel"],
               coll="Aussen"))
    add(H.torus("Einlassring", 2.3, 0.22, loc=(0, -34.8, 0),
                rot=(math.radians(90), 0, 0), maj=32, minor=10,
                mat=m["metall_meta"], coll="Aussen"))
    add(H.cyl("Duesenring", 2.05, 0.25, loc=(0, -34.9, 0),
              rot=(math.radians(90), 0, 0), seg=32, mat=m["metall_dunkel"],
              coll="Aussen"))
    add(H.cyl("Duesenlicht", 1.85, 0.12, loc=(0, -34.98, 0),
              rot=(math.radians(90), 0, 0), seg=28, mat=m["glueh_trieb"],
              coll="Aussen"))
    add(H.cone("Plume", 1.75, 0.55, 7.5, loc=(0, -38.8, 0),
               rot=(math.radians(90), 0, 0), seg=24, mat=m["plume"],
               coll="Aussen"))
    for s in (1, -1):
        add(H.box("Triebstrebe", (0.5, 6.0, 1.2), loc=(s * 2.6, -27.5, 0),
                  rot=(0, math.radians(s * 12), 0), mat=m["panzer"],
                  coll="Aussen"))
    # Seiten nacellen
    for s in (1, -1):
        x, z = s * 4.25, -0.55
        add(H.cyl("Trieb_Seite", 1.28, 12.5, loc=(x, -26.0, z),
                  rot=(math.radians(90), 0, 0), seg=26, mat=m["rumpf"],
                  coll="Aussen"))
        add(H.cone("Trieb_Seite_Kappe", 1.28, 0.55, 2.6,
                   loc=(x, -19.6, z), rot=(math.radians(90), 0, 0), seg=26,
                   mat=m["rumpf_dunkel"], coll="Aussen"))
        add(H.torus("Einlassring", 1.3, 0.16, loc=(x, -32.1, z),
                    rot=(math.radians(90), 0, 0), maj=26, minor=8,
                    mat=m["metall_meta"], coll="Aussen"))
        add(H.cyl("Duesenlicht", 1.05, 0.10, loc=(x, -32.25, z),
                  rot=(math.radians(90), 0, 0), seg=22, mat=m["glueh_trieb"],
                  coll="Aussen"))
        add(H.cone("Plume", 1.0, 0.34, 4.6, loc=(x, -34.6, z),
                   rot=(math.radians(90), 0, 0), seg=20, mat=m["plume"],
                   coll="Aussen"))
        add(H.box("Verbindung", (1.6, 5.2, 1.5), loc=(s * 3.4, -21.0, z),
                  rot=(0, 0, math.radians(s * 10)), mat=m["panzer"],
                  coll="Aussen"))
        # Lageregelungsdusen
        for dz in (1, -1):
            add(H.cone("RCS", 0.22, 0.12, 0.5, loc=(x, -21.5, z + dz * 1.25),
                       rot=(0, 0, 0) if dz > 0 else (math.radians(180), 0, 0),
                       seg=10, mat=m["metall_dunkel"], coll="Aussen"))

    # Heckflossen (Ruicken + Bauch)
    fin = [(-25.0, 1.4), (-35.5, 1.4), (-38.6, 5.4), (-30.5, 5.6)]
    for sz_, mat in ((1, m["rumpf_dunkel"]), (-1, m["panzer"])):
        pts = [(u, sz_ * v) for (u, v) in fin]
        add(H.prism("Heckflosse", pts, -0.18, 0.18, axis="X", mat=mat,
                    coll="Aussen"))
    for s in (1, -1):
        add(H.prism("Seitenflosse", [(-24.0, 0.6), (-33.0, 0.6),
                                    (-35.5, 2.6), (-28.0, 2.6)],
                    s * 2.55, s * 2.95, axis="X", mat=m["akzent_blau"],
                    coll="Aussen"))

    # ---------------- 5. Details --------------------------------------
    # Andockstutzen + Dockring am Bug
    add(H.cyl("Dockstutzen", 1.15, 2.4, loc=(0, 24.4, -2.55),
              rot=(math.radians(100), 0, 0), seg=22, mat=m["rumpf_dunkel"],
              coll="Aussen"))
    add(H.torus("Dockring", 1.35, 0.2, loc=(0, 25.5, -2.85),
                rot=(math.radians(100), 0, 0), maj=28, minor=10,
                mat=m["metall_meta"], coll="Aussen"))
    for k in range(4):
        a = math.radians(45 + 90 * k)
        add(H.cyl_between("Dockspeiche",
                          Vector((0, 24.9, -2.7)),
                          Vector((1.3 * math.cos(a), 25.5,
                                  -2.85 + 1.3 * math.sin(a))),
                          0.09, mat=m["metall_dunkel"], coll="Aussen", seg=6))
    add(H.box("Luftschleuse", (2.0, 1.6, 1.8), loc=(0, 22.6, -1.6),
              mat=m["panzer"], coll="Aussen"))
    add(H.box("Lucke", (0.9, 0.1, 1.5), loc=(0, 23.45, -1.5),
              rot=(math.radians(10), 0, 0), mat=m["glas"], coll="Aussen"))

    # Frachtpaletten am Bauch
    for i, y in enumerate((-4.0, -9.5, -15.0)):
        add(H.box("Frachtbox", (3.0, 4.2, 1.5), loc=(0, y, -3.75),
                  mat=m["panzer"], coll="Aussen"))
        add(H.box("Frachtband", (3.06, 0.55, 1.56), loc=(0, y + 1.3, -3.75),
                  mat=m["akzent"], coll="Aussen"))
        add(H.box("Frachtband", (3.06, 0.55, 1.56), loc=(0, y - 1.3, -3.75),
                  mat=m["akzent"], coll="Aussen"))
        for s in (1, -1):
            add(H.box("Spanngurt", (0.24, 0.5, 2.2), loc=(s * 1.2, y, -3.4),
                      mat=m["metall_dunkel"], coll="Aussen"))

    # Kuehlkoerper / Strahler
    for s in (1, -1):
        for y in (-11.5, -15.5):
            add(H.box("Strahler", (0.18, 6.0, 3.2), loc=(s * 4.45, y, 0.4),
                      rot=(math.radians(90), math.radians(s * 8), 0),
                      mat=m["metall_dunkel"], coll="Aussen"))

    # Greebles: Paneele, Luken, Rohrstuecke auf der Haut
    rng = random.Random(20260107)
    for i in range(150):
        y = rng.uniform(-24.0, 26.5)
        r = hull_radius(y)
        if r < 1.6:
            continue
        th = rng.uniform(0, 2 * math.pi)
        p, n = surface(y, th)
        if p.z > 2.0 and abs(p.x) < 2.6:
            continue  # Rueckgrat / Bruecke frei halten
        kind = rng.random()
        off = 0.02
        if kind < 0.62:
            w, h = rng.uniform(0.28, 1.0), rng.uniform(0.28, 0.9)
            rot = H.orient(n, "Y")
            add(H.box("Greeble_Panel", (w, h, 0.09), loc=p + n * off, rot=rot,
                      mat=rng.choice([m["rumpf_dunkel"], m["panzer"],
                                      m["metall_meta"]]), coll="Aussen"))
        elif kind < 0.82:
            w = rng.uniform(0.4, 1.5)
            rot = H.orient(n, "Y")
            add(H.cyl("Greeble_Rohr", rng.uniform(0.05, 0.13), w,
                      loc=p + n * 0.06, rot=rot, seg=8, mat=m["metall_dunkel"],
                      coll="Aussen"))
        else:
            add(H.box("Greeble_Leiste", (rng.uniform(0.9, 2.0), 0.16, 0.07),
                      loc=p + n * off, rot=H.orient(n, "Y"),
                      mat=m["rumpf_dunkel"], coll="Aussen"))

    # beleuchtete Fensterlaenge an beiden Seiten
    for y in (-19.0, -16.0, -13.0, -10.0, -7.0, -4.0, 8.0, 11.0, 14.0):
        for th in (0.0, math.pi):
            p, n = surface(y, th)
            rot = H.orient(n, "Y")
            add(H.box("Fensterlicht", (0.10, 1.6, 0.42), loc=p + n * 0.05,
                      rot=rot, mat=m["lampe_kalt"], coll="Aussen"))
    for y in (16.0, -2.0):
        p, n = surface(y, math.radians(90))
        add(H.box("Brueckenlicht", (1.6, 0.9, 0.10), loc=p + n * 0.05,
                  rot=H.orient(n, "Y"), mat=m["lampe_warm"], coll="Aussen"))

    # Lukenserie an Backbord (sichtbare Luke mit Rahmen)
    for y in (10.0, 6.5, 3.0):
        p, n = surface(y, math.radians(186))
        rot = H.orient(n, "Y")
        add(H.box("Lucke_Rahmen", (1.5, 1.9, 0.14), loc=p + n * 0.04, rot=rot,
                  mat=m["metall_meta"], coll="Aussen"))
        add(H.box("Lucke_Feld", (1.15, 1.55, 0.16), loc=p + n * 0.10, rot=rot,
                  mat=m["akzent"], coll="Aussen"))
        add(H.sphere("Lucke_Licht", 0.09, loc=p + n * 0.22, u=8, v=6,
                     mat=m["lampe_warm"], coll="Aussen"))

    return objs
