"""Innenraum: Schalen, Schotten mit Tueren, Lampen, Einrichtung."""
import math
import random

from mathutils import Vector

import helpers as H
import layout as L

F, C = L.FLOOR, L.CEIL


# ------------------------------------------------------------------ Raumgeruest
def wall_grid(name, axis, at, u0, u1, v0, v1, holes, mat, thick=0.22,
              coll="Innen"):
    """Wand als Rechteckgitter mit rechteckigen Oeffnungen, anschl. Solidify."""
    us = {u0, u1}
    vs = {v0, v1}
    for (a0, a1, b0, b1) in holes:
        for v in (a0, a1):
            if u0 < v < u1:
                us.add(v)
        for v in (b0, b1):
            if v0 < v < v1:
                vs.add(v)
    us, vs = sorted(us), sorted(vs)
    bm = H.bm()
    for i in range(len(us) - 1):
        for j in range(len(vs) - 1):
            cu, cv = (us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2
            if any(a0 < cu < a1 and b0 < cv < b1
                   for (a0, a1, b0, b1) in holes):
                continue
            cs = []
            for (uu, vv) in ((us[i], vs[j]), (us[i + 1], vs[j]),
                             (us[i + 1], vs[j + 1]), (us[i], vs[j + 1])):
                if axis == "X":
                    cs.append(bm.verts.new((at, uu, vv)))
                elif axis == "Y":
                    cs.append(bm.verts.new((uu, at, vv)))
                else:
                    cs.append(bm.verts.new((uu, vv, at)))
            try:
                bm.faces.new(cs)
            except ValueError:
                pass
    return H.finish(bm, name, mat=mat, coll=coll, solid=thick)


def room_shell(name, y0, y1, hw, mat_wall, mat_floor, mat_ceil, mat_end,
               holes_side=None):
    """Seitenwaende, Boden, Decke und Endschott eines Abschnitts."""
    out = []
    yh, yl = max(y0, y1), min(y0, y1)
    for s in (1, -1):
        out.append(wall_grid("Wand_" + name, "X", s * hw, yl, yh, F, C,
                             holes_side or [], mat_wall, L.WALL_T))
    out.append(wall_grid("Boden_" + name, "Z", F, -hw, hw, yl, yh, [],
                         mat_floor, 0.14))
    out.append(wall_grid("Decke_" + name, "Z", C, -hw, hw, yl, yh, [],
                         mat_ceil, 0.14))
    return out


def end_wall(name, y, hw, mat, holes=()):
    return wall_grid("Schott_" + name, "Y", y, -hw, hw, F, C, list(holes),
                     mat, L.WALL_T)


def door_frame(name, y, cx, h, w, mat_frame, mat_stripe, mat_panel,
               open_amt=0.35):
    """Tuerrahmen, Warnstreifen, zurueckgeschobene Fluegel, Schwelle."""
    out = []
    z0 = F
    out.append(H.box(name + "_Sturz", (w + 0.7, 0.30, 0.34),
                     loc=(cx, y, z0 + h + 0.17), mat=mat_frame, coll="Innen"))
    for s in (1, -1):
        out.append(H.box(name + "_Pfosten", (0.34, 0.30, h + 0.5),
                         loc=(cx + s * (w / 2 + 0.17), y, z0 + h / 2),
                         mat=mat_frame, coll="Innen"))
        out.append(H.box(name + "_Fluegel", (w * 0.55, 0.14, h),
                         loc=(cx + s * (w * (0.5 + open_amt * 0.55)), y,
                              z0 + h / 2), mat=mat_panel, coll="Innen"))
        out.append(H.box(name + "_Warnung", (0.30, 0.32, 0.10),
                         loc=(cx + s * (w / 2 + 0.17), y, z0 + h + 0.36),
                         mat=mat_stripe, coll="Innen"))
    out.append(H.box(name + "_Schwelle", (w + 0.7, 0.6, 0.06),
                     loc=(cx, y, F + 0.03), mat=mat_frame, coll="Innen"))
    return out


# ------------------------------------------------------------------- Leuchten
def strip(name, loc, length, mat, axis="Y", w=0.30, h=0.09):
    if axis == "Y":
        return H.box(name, (w, length, h), loc=loc, mat=mat, coll="Inneneinr")
    return H.box(name, (length, w, h), loc=loc, mat=mat, coll="Inneneinr")


def lights(m, rng):
    out = []
    # Cockpit
    for y in (17.2, 12.4, 7.6):
        out.append(strip("Lampe", (-3.4, y, C - 0.12), 3.0, m["lampe_kalt"]))
        out.append(strip("Lampe", (3.4, y, C - 0.12), 3.0, m["lampe_kalt"]))
    out.append(strip("Lampe", (0.0, 16.4, C - 0.12), 1.4, m["lampe_warm"],
                     axis="X"))
    # Gang
    for y in (2.6, -0.4, -3.4, -6.4):
        out.append(strip("Lampe", (0.0, y, C - 0.11), 2.1, m["lampe_warm"]))
    for y in (1.1, -4.9):
        out.append(strip("Akzentlampe", (-4.72, y, 0.9), 1.6, m["glueh_blau"],
                         axis="Y", w=0.10, h=0.16))
        out.append(strip("Akzentlampe", (4.72, y, 0.9), 1.6, m["glueh_blau"],
                         axis="Y", w=0.10, h=0.16))
    # Maschinenraum
    for y in (-9.6, -13.0, -16.4, -19.0):
        out.append(strip("Lampe", (-3.6, y, C - 0.12), 2.4, m["lampe_warm"]))
        out.append(strip("Lampe", (3.6, y, C - 0.12), 2.4, m["lampe_warm"]))
    out.append(H.cyl("Lampenring", 0.22, 0.10, loc=(0, -13.0, 1.9), seg=24,
                     mat=m["lampe_kalt"], coll="Inneneinr"))
    return out


def spot_lights(m):
    """Echte Lampen (Area) fuer weiches Innenlicht."""
    out = []
    pts = [(0, 14.5, C - 0.3, 220, 3.2), (0, 6.5, C - 0.3, 160, 2.6),
           (0, 0.5, C - 0.3, 240, 3.4), (0, -6.0, C - 0.3, 200, 3.0),
           (0, -12.5, C - 0.3, 320, 4.0), (0, -18.0, C - 0.3, 260, 3.6),
           (2.6, -13.0, 1.6, 180, 2.2), (-2.6, -13.0, 1.6, 180, 2.2)]
    for i, (x, y, z, e, sz) in enumerate(pts):
        out.append(H.area("Licht_Innen", (sz, sz), e, loc=(x, y, z),
                          rot=(0, 0, 0), color=(1.0, 0.93, 0.82)))
    return out


# ------------------------------------------------------------------- Inventar
def seat(name, loc, rotz, m):
    o = []
    o.append(H.box(name + "_Sitz", (0.78, 0.80, 0.16), loc=(0, 0, -1.24),
                   mat=m["polster"], coll="Inneneinr", rot=(0, 0, rotz)))
    o.append(H.box(name + "_Lehne", (0.78, 0.16, 1.05),
                   loc=(0, 0.44, -0.66), mat=m["polster"], coll="Inneneinr",
                   rot=(math.radians(-9), 0, rotz)))
    o.append(H.box(name + "_Kopf", (0.44, 0.14, 0.30),
                   loc=(0, 0.52, 0.02), mat=m["polster"], coll="Inneneinr",
                   rot=(math.radians(-9), 0, rotz)))
    for s in (1, -1):
        o.append(H.box(name + "_Arm", (0.14, 0.66, 0.14),
                       loc=(s * 0.44, 0.06, -1.02), mat=m["metall_dunkel"],
                       coll="Inneneinr", rot=(0, 0, rotz)))
    o.append(H.cyl(name + "_Fuss", 0.20, 0.66, loc=(0, 0.06, -1.60),
                   mat=m["metall_dunkel"], coll="Inneneinr"))
    # lokale Verschiebung nach Welt: Objekt in Gruppe, dann Gruppentransform
    for ob in o:
        for k in "xyz":
            pass
    return o, loc


def console(name, loc, w, m, tilt=-24, screens=2):
    """Pult mit Geneigter Flaeche, Bildschirmen und Knopfreihe."""
    out = []
    x, y, z = loc
    out.append(H.box(name + "_Korpus", (w, 1.1, 0.9), loc=(x, y, F + 0.45),
                     mat=m["innen_wand_dunkel"], coll="Inneneinr"))
    out.append(H.box(name + "_Flaeche", (w, 1.3, 0.12),
                     loc=(x, y - 0.1, F + 0.98),
                     rot=(math.radians(tilt), 0, 0), mat=m["metall_meta"],
                     coll="Inneneinr"))
    for i in range(screens):
        sx = x + (i - (screens - 1) / 2) * (w / max(1, screens)) * 0.72
        mm = m["schirm"] if i % 2 == 0 else m["schirm_gruen"]
        out.append(H.box(name + "_schirm", (w / max(1, screens) * 0.62, 0.06,
                                            0.42),
                         loc=(sx, y - 0.34, F + 1.42),
                         rot=(math.radians(tilt - 8), 0, 0), mat=mm,
                         coll="Inneneinr"))
    for k in range(7):
        out.append(H.box(name + "_knopf", (0.09, 0.09, 0.05),
                         loc=(x - w / 2 + 0.25 + k * (w - 0.5) / 6,
                              y - 0.42, F + 1.10),
                         rot=(math.radians(tilt), 0, 0),
                         mat=m["warn"], coll="Inneneinr"))
    out.append(H.box(name + "_blende", (w, 0.10, 0.12),
                     loc=(x, y + 0.56, F + 0.86), mat=m["akzent"],
                     coll="Inneneinr"))
    return out


def wall_panels(name, x, y0, y1, m, z0=None, z1=None, step=2.4,
                mat=None, mat_edge=None):
    """Wandverkleidung mit Paneelen und Leisten langs des Ganges."""
    out = []
    z0 = F + 0.35 if z0 is None else z0
    z1 = C - 0.55 if z1 is None else z1
    y = y0
    k = 0
    while (y > y1) if y0 > y1 else (y < y1):
        y2 = y + (-step if y0 > y1 else step)
        yc = (y + y2) / 2
        out.append(H.box(name + "_Feld", (0.10, step * 0.82, z1 - z0),
                         loc=(x, yc, (z0 + z1) / 2),
                         mat=mat or m["innen_wand_dunkel"], coll="Innen"))
        out.append(H.box(name + "_Leiste", (0.14, step * 0.86, 0.10),
                         loc=(x, yc, z1 + 0.06),
                         mat=mat_edge or m["metall_meta"], coll="Innen"))
        out.append(H.box(name + "_Sockel", (0.12, step * 0.82, 0.22),
                         loc=(x, yc, F + 0.12), mat=m["metall_dunkel"],
                         coll="Innen"))
        y = y2
        k += 1
    return out


def pipe_run(name, x, y0, y1, z, r, m, rings=True):
    out = [H.cyl(name, r, abs(y1 - y0) + 0.2, loc=(x, (y0 + y1) / 2, z),
                 rot=(math.radians(90), 0, 0), seg=14, mat=m["rohr"],
                 coll="Inneneinr")]
    if rings:
        n = int(abs(y1 - y0) / 2.6)
        for i in range(n + 1):
            y = y0 + (y1 - y0) * (i / max(1, n))
            out.append(H.torus(name + "_Ring", r + 0.07, 0.05,
                               loc=(x, y, z), rot=(math.radians(90), 0, 0),
                               maj=16, minor=6, mat=m["metall_meta"],
                               coll="Inneneinr"))
    return out


def screen_wall(name, x, y, z, w, h, m, rotz=0.0, mat=None):
    return [H.box(name + "_Rahmen", (w + 0.24, 0.12, h + 0.24), loc=(x, y, z),
                  rot=(0, 0, rotz), mat=m["metall_dunkel"], coll="Inneneinr"),
            H.box(name + "_Flaeche", (w, 0.10, h), loc=(x, y, z),
                  rot=(0, 0, rotz), mat=mat or m["schirm"], coll="Inneneinr")]


def locker(name, x, y, m, w=1.1, h=2.0, d=0.55):
    out = [H.box(name, (d, w, h), loc=(x, y, F + h / 2),
                 mat=m["innen_wand_dunkel"], coll="Inneneinr")]
    for s in (0,):
        out.append(H.box(name + "_Griff", (0.08, 0.10, 0.30),
                         loc=(x - d / 2 - 0.04, y + w * 0.32, F + h * 0.62),
                         mat=m["metall_meta"], coll="Inneneinr"))
        out.append(H.box(name + "_Linie", (0.06, 0.04, h * 0.94),
                         loc=(x - d / 2 - 0.03, y, F + h / 2),
                         mat=m["metall_dunkel"], coll="Inneneinr"))
    return out


def crate(name, loc, size, m, stripe=True):
    x, y, z = loc
    out = [H.box(name, size, loc=(x, y, F + size[2] / 2), mat=m["panzer"],
                 coll="Inneneinr")]
    if stripe:
        out.append(H.box(name + "_Band", (size[0] + 0.04, size[1] + 0.04, 0.14),
                         loc=(x, y, F + size[2] * 0.72), mat=m["akzent"],
                         coll="Inneneinr"))
    return out


def floor_grate(name, x0, x1, y0, y1, m, step=1.2):
    """Rostoptik: Rahmen plus Querlatten."""
    out = [H.box(name + "_Rahmen", (x1 - x0, y1 - y0, 0.07),
                 loc=((x0 + x1) / 2, (y0 + y1) / 2, F + 0.05),
                 mat=m["rost"], coll="Innen")]
    n = max(2, int(abs(y1 - y0) / step))
    for i in range(n + 1):
        y = y0 + (y1 - y0) * i / n
        out.append(H.box(name + "_Latte", (x1 - x0 - 0.2, 0.10, 0.09),
                         loc=((x0 + x1) / 2, y, F + 0.10), mat=m["rost"],
                         coll="Innen"))
    return out


def ladder(name, x, y, m, z0=None, z1=None, rungs=8):
    z0 = F if z0 is None else z0
    z1 = C - 0.2 if z1 is None else z1
    out = []
    for s in (1, -1):
        out.append(H.cyl(name + "_holm", 0.06, z1 - z0,
                         loc=(x + s * 0.30, y, (z0 + z1) / 2), seg=8,
                         mat=m["metall_meta"], coll="Inneneinr"))
    for i in range(rungs):
        z = z0 + (z1 - z0) * (i + 0.5) / rungs
        out.append(H.cyl(name + "_sprosse", 0.035, 0.60, loc=(x, y, z),
                         rot=(0, math.radians(90), 0), seg=6,
                         mat=m["metall_meta"], coll="Inneneinr"))
    return out


def space_window(name, x, y, z, w, h, m, rotz=0.0, tilt=0.0):
    return [H.box(name + "_Rahmen", (w + 0.30, 0.18, h + 0.30),
                  loc=(x, y, z), rot=(tilt, 0, rotz), mat=m["metall_dunkel"],
                  coll="Inneneinr"),
            H.box(name + "_Scheibe", (w, 0.08, h), loc=(x, y, z),
                  rot=(tilt, 0, rotz), mat=m["allblick"], coll="Inneneinr"),
            H.box(name + "_Steber", (0.10, 0.20, h), loc=(x, y, z),
                  rot=(tilt, 0, rotz), mat=m["metall_dunkel"],
                  coll="Inneneinr")]


# --------------------------------------------------------------------- Aufbau
def build(m):
    rng = random.Random(4711)
    out = []

    # ------- Schalen der drei Abschnitte
    fenster_cockpit = [(12.3, 15.7, 0.05, 1.65), (7.7, 10.7, 0.05, 1.65)]
    for (nm, y0, y1, hw) in L.SECTIONS:
        out += room_shell(nm, y1, y0, hw, m["innen_wand"], m["boden"],
                          m["innen_wand_dunkel"], m["metall_dunkel"],
                          holes_side=fenster_cockpit if nm == "cockpit" else None)

    # ------- Endschotts
    out += end_wall("cockpit_vorn", 19.5, 4.60, m["innen_wand"],
                    holes=[(-3.0, 3.0, 0.2, 1.9)])
    out += end_wall("technik_hinten", -20.0, 5.00, m["innen_wand"])
    out.append(wall_grid("Boden_tuer", "Z", F, -5.0, 5.0, 4.0, 5.8, [],
                         m["boden"], 0.14))
    out.append(wall_grid("Decke_tuer", "Z", C, -5.0, 5.0, 4.0, 5.8, [],
                         m["innen_wand_dunkel"], 0.14))

    # ------- Schotte mit Tueren (verbinden die Raeume)
    out += wall_grid("Schott_cockpit_gang", "Y", 4.90, -5.0, 5.0, F, C,
                     [(-1.6, 1.6, F, F + 1.5)], m["innen_wand"], L.WALL_T)
    out += wall_grid("Schott_gang_technik", "Y", -8.00, -5.0, 5.0, F, C,
                     [(-1.7, 1.7, F, F + 1.7)], m["innen_wand"], L.WALL_T)
    for (nm, y, cx, h, w) in L.DOORS:
        out += door_frame(nm, y, cx, h, w, m["metall_meta"], m["warn"],
                          m["innen_wand_dunkel"])

    # ------- Leuchten
    out += lights(m, rng)
    out += spot_lights(m)

    # ================================================== COCKPIT
    # Sichtfenster: Front und seitlich (Frontschott-Oeffnung = Fensterband)
    out += space_window("Fenster_front", 0.0, 19.36, 1.05, 6.2, 1.70, m,
                        rotz=0.0)
    for s in (1, -1):
        out += space_window("Fenster_seit", s * 4.55, 14.0, 0.85, 3.4, 1.5, m,
                            rotz=math.radians(90))
        out += space_window("Fenster_seit", s * 4.55, 9.2, 0.85, 3.0, 1.5, m,
                            rotz=math.radians(90))

    # Steuerstaende
    for s in (1, -1):
        out += console("Pult_flug", (s * 2.05, 15.4, 0), 2.4, m, screens=2)
        # Sitz
        for k in (0,):
            out.append(H.box("Sitz_Panzer" + str(s), (0.78, 0.80, 0.16),
                             loc=(s * 2.05, 13.9, F + 0.66),
                             mat=m["polster"], coll="Inneneinr"))
            out.append(H.box("Sitz_Lehne" + str(s), (0.78, 0.16, 1.10),
                             loc=(s * 2.05, 13.4, F + 1.25),
                             rot=(math.radians(-10), 0, 0), mat=m["polster"],
                             coll="Inneneinr"))
            out.append(H.box("Sitz_Kopf" + str(s), (0.46, 0.14, 0.30),
                             loc=(s * 2.05, 13.32, F + 1.92),
                             rot=(math.radians(-10), 0, 0), mat=m["polster"],
                             coll="Inneneinr"))
            out.append(H.cyl("Sitz_Fuss" + str(s), 0.22, 0.66,
                             loc=(s * 2.05, 13.9, F + 0.33), seg=12,
                             mat=m["metall_dunkel"], coll="Inneneinr"))
            for t in (1, -1):
                out.append(H.box("Sitz_Arm" + str(s) + str(t),
                                 (0.14, 0.70, 0.14),
                                 loc=(s * 2.05 + t * 0.46, 13.96, F + 0.92),
                                 mat=m["metall_dunkel"], coll="Inneneinr"))
    # Mittelkonsole
    out += console("Pult_mid", (0.0, 13.2, 0), 1.7, m, tilt=-14, screens=1)
    out.append(H.cyl("Steuerknueppel", 0.07, 0.55, loc=(0.0, 12.6, F + 1.25),
                     rot=(math.radians(12), 0, 0), seg=10,
                     mat=m["metall_meta"], coll="Inneneinr"))
    out.append(H.sphere("Knüppelknopf", 0.11, loc=(0.05, 12.5, F + 1.52),
                        u=12, v=8, mat=m["akzent"], coll="Inneneinr"))
    # Stehsaeulen mit Armaturen an den Schottwaenden
    out += wall_panels("Cockpit Paneele", 4.45, 18.6, 6.4, m, step=3.0)
    out += wall_panels("Cockpit Paneele", -4.45, 18.6, 6.4, m, step=3.0)
    out += screen_wall("Cockpit_Schirm", -4.30, 17.2, 0.8, 1.9, 1.1, m,
                       rotz=0.0, mat=m["schirm_gruen"])
    out += screen_wall("Cockpit_Schirm", 4.30, 7.6, 0.7, 1.6, 1.0, m,
                       rotz=0.0)
    # Deckenbalken, Leitungen, Boeden
    for y in (16.8, 11.6, 7.0):
        out.append(H.box("Cockpit_Spant", (9.0, 0.30, 0.34), loc=(0, y, C - 0.22),
                         mat=m["metall_dunkel"], coll="Innen"))
    out += pipe_run("Cockpit_Leitung", 4.15, 18.6, 6.2, 1.95, 0.13, m)
    out += pipe_run("Cockpit_Leitung", -4.15, 18.6, 6.2, 1.95, 0.10, m)
    out += floor_grate("Cockpit_Rost", -3.6, 3.6, 6.4, 18.4, m, step=1.5)
    out += crate("Cockpit_Kiste", (-3.6, 8.0, 0), (1.1, 1.4, 0.9), m)
    out += crate("Cockpit_Kiste", (3.7, 7.0, 0), (0.9, 1.0, 0.7), m)

    # ================================================== GANG
    out += wall_panels("Gang Paneele", 4.86, 3.4, -7.4, m, step=2.0)
    out += wall_panels("Gang Paneele", -4.86, 3.4, -7.4, m, step=2.0)
    # Leitungen an einer Seite, Kabelkanal an der anderen
    out += pipe_run("Gang_Rohr", 4.55, 3.2, -7.2, 1.62, 0.16, m)
    out += pipe_run("Gang_Rohr", 4.55, 3.2, -7.2, 1.16, 0.10, m)
    out += pipe_run("Gang_Rohr", 4.55, 3.2, -7.2, 0.72, 0.07, m)
    for y in (2.2, -1.0, -4.2, -7.0):
        out.append(H.box("Gang_Kabelkanal", (0.30, 1.7, 0.20),
                         loc=(-4.7, y, C - 0.24), mat=m["metall_dunkel"],
                         coll="Innen"))
        out.append(H.cyl("Gang_Kabel", 0.045, 1.6, loc=(-4.7, y, C - 0.42),
                         rot=(math.radians(90), 0, 0), seg=6,
                         mat=m["gummi"], coll="Inneneinr"))
    # Handlaeufe
    for s in (1, -1):
        out.append(H.cyl("Handlauf", 0.045, 11.4, loc=(s * 4.45, -2.0, -0.75),
                         rot=(math.radians(90), 0, 0), seg=10,
                         mat=m["metall_meta"], coll="Inneneinr"))
        for y in (3.0, 0.0, -3.0, -6.0):
            out.append(H.cyl("Handlauf_Stuetze", 0.04, 1.1,
                             loc=(s * 4.6, y, F + 0.55), seg=6,
                             mat=m["metall_meta"], coll="Inneneinr"))
    # Schirme, Schraenke, Luken
    out += screen_wall("Gang_Schirm", 4.70, 1.9, 0.55, 1.3, 0.85, m)
    out += screen_wall("Gang_Schirm", -4.70, -2.6, 0.55, 1.5, 0.95, m,
                       mat=m["schirm_gruen"])
    out += screen_wall("Gang_Schirm", 4.70, -5.6, 0.45, 1.0, 0.7, m)
    for y in (0.9, -0.4, -5.2):
        out += locker("Gang_Schrank", -4.55, y, m, w=1.15, h=2.05, d=0.5)
    out += locker("Gang_Schrank", 4.55, -1.8, m, w=1.3, h=2.05, d=0.5)
    # Unterflur-Luke
    out.append(H.cyl("Luke_Unterflur", 1.05, 0.10, loc=(2.6, -3.0, F + 0.06),
                     seg=24, mat=m["metall_meta"], coll="Inneneinr"))
    out.append(H.torus("Luke_Ring", 1.10, 0.08, loc=(2.6, -3.0, F + 0.08),
                       maj=26, minor=8, mat=m["akzent"], coll="Inneneinr"))
    for k in range(4):
        a = math.radians(45 + 90 * k)
        out.append(H.box("Luke_Schraube", (0.1, 0.1, 0.09),
                         loc=(2.6 + 0.95 * math.cos(a), -3.0
                              + 0.95 * math.sin(a), F + 0.13),
                         mat=m["metall_dunkel"], coll="Inneneinr"))
    # Boeden
    out += floor_grate("Gang_Rost", -4.3, 1.4, 3.2, -7.2, m, step=1.1)
    for y in (2.8, -0.2, -3.2, -6.2):
        out.append(H.box("Gang_Schwelle", (9.4, 0.16, 0.05), loc=(0, y, F + 0.03),
                         mat=m["metall_dunkel"], coll="Innen"))
    out += crate("Gang_Kiste", (3.4, -6.6, 0), (0.9, 1.2, 0.8), m)
    out.append(H.cyl("Gang_Rohrbogen", 0.16, 1.5, loc=(4.55, -7.4, 1.0),
                     seg=12, mat=m["rohr"], coll="Inneneinr"))

    # ================================================== MASCHINENRAUM
    # Reaktorkern: Saule + containment-Ring + Streben
    out.append(H.cyl("Kern_Saeule", 0.85, 4.2, loc=(0, -13.0, F + 2.1), seg=28,
                     mat=m["reaktor"], coll="Inneneinr"))
    out.append(H.cyl("Kern_Mantel", 1.15, 2.4, loc=(0, -13.0, F + 1.9), seg=28,
                     mat=m["metall_dunkel"], coll="Inneneinr",
                     scale=(1, 1, 1)))
    out.append(H.torus("Kern_Ring", 1.85, 0.32, loc=(0, -13.0, F + 1.6),
                       maj=32, minor=12, mat=m["panzer"], coll="Inneneinr"))
    out.append(H.torus("Kern_Ring", 1.85, 0.32, loc=(0, -13.0, F + 3.0),
                       maj=32, minor=12, mat=m["panzer"], coll="Inneneinr"))
    for k in range(6):
        a = math.radians(60 * k)
        out.append(H.cyl_between("Kern_Strebe",
                                 Vector((1.15 * math.cos(a), -13.0,
                                         F + 1.9 + 1.15 * math.sin(a))),
                                 Vector((1.85 * math.cos(a), -13.0,
                                         F + 1.9 + 1.85 * math.sin(a))),
                                 0.11, mat=m["metall_meta"],
                                 coll="Inneneinr", seg=8))
    out.append(H.cyl("Kern_Saeule_Sockel", 1.5, 0.4, loc=(0, -13.0, F + 0.2),
                     seg=24, mat=m["panzer"], coll="Inneneinr"))
    out.append(H.cyl("Kern_Kappe", 1.2, 0.5, loc=(0, -13.0, C - 0.35), seg=24,
                     mat=m["panzer"], coll="Inneneinr"))
    # Kuehlkreis: Rohre zum Hintergrund
    for s in (1, -1):
        out += pipe_run("Kern_Rohr", s * 2.4, -10.2, -18.6, 1.85, 0.24, m)
        out += pipe_run("Kern_Rohr", s * 3.9, -9.6, -19.2, 0.55, 0.20, m)
        for y in (-11.0, -15.0, -18.0):
            out.append(H.cyl("Kern_Ventil", 0.34, 0.24, loc=(s * 2.4, y, 1.85),
                             rot=(0, math.radians(90), 0), seg=16,
                             mat=m["metall_meta"], coll="Inneneinr"))
            out.append(H.torus("Kern_Flansch", 0.30, 0.07,
                               loc=(s * 2.4, y + 0.3, 1.85),
                               rot=(math.radians(90), 0, 0), maj=18, minor=6,
                               mat=m["akzent_blau"], coll="Inneneinr"))
    # Generatorsaetze hinten
    for i, y in enumerate((-17.6, -18.9)):
        for s in (1, -1):
            out.append(H.cyl("Generator", 1.05, 2.3, loc=(s * 2.5, y, F + 1.1),
                             rot=(math.radians(90), 0, 0), seg=22,
                             mat=m["panzer"], coll="Inneneinr"))
            out.append(H.cyl("Generator_Kappe", 1.10, 0.2,
                             loc=(s * 2.5, y + 1.2, F + 1.1),
                             rot=(math.radians(90), 0, 0), seg=22,
                             mat=m["metall_meta"], coll="Inneneinr"))
            out.append(H.torus("Generator_Ring", 1.12, 0.09,
                               loc=(s * 2.5, y - 0.6, F + 1.1),
                               rot=(math.radians(90), 0, 0), maj=24, minor=8,
                               mat=m["glueh_blau"], coll="Inneneinr"))
    # Werkbank + Pult
    out += console("Pult_tech", (0.0, -10.0, 0), 3.2, m, tilt=-18, screens=3)
    out.append(H.box("Werkbank", (3.4, 1.0, 0.10), loc=(-2.9, -15.6, F + 0.95),
                     mat=m["metall_meta"], coll="Inneneinr"))
    for s in (1, -1):
        out.append(H.box("Werkbank_Bock", (0.14, 0.9, 0.95),
                         loc=(-2.9 + s * 1.5, -15.6, F + 0.48),
                         mat=m["metall_dunkel"], coll="Inneneinr"))
    for k in range(4):
        out.append(H.box("Werkzeugkiste", (0.5, 0.34, 0.22),
                         loc=(-3.9 + k * 0.62, -15.4, F + 1.11),
                         mat=m["akzent"] if k % 2 else m["metall_dunkel"],
                         coll="Inneneinr"))
    out += wall_panels("Tech Paneele", 4.86, -9.2, -19.6, m, step=2.6)
    out += wall_panels("Tech Paneele", -4.86, -9.2, -19.6, m, step=2.6)
    out += screen_wall("Tech_Schirm", 4.70, -16.2, 0.75, 1.7, 1.15, m,
                       mat=m["schirm_gruen"])
    out += screen_wall("Tech_Schirm", -4.70, -11.4, 0.7, 1.4, 1.0, m)
    # Leitern, Luken, Kisten, Warntafeln
    out += ladder("Leiter_a", 1.9, -19.5, m)
    out += ladder("Leiter_b", -4.3, -9.4, m, z0=F, z1=C - 0.4, rungs=7)
    out += crate("Tech_Kiste", (3.6, -11.4, 0), (1.4, 1.6, 1.1), m)
    out += crate("Tech_Kiste", (-3.7, -17.4, 0), (1.2, 1.2, 1.4), m)
    out += crate("Tech_Kiste", (3.9, -18.6, 0), (1.0, 1.4, 0.9), m)
    for y in (-11.2, -14.8, -18.4):
        out.append(H.box("Boden_Warnstreifen", (1.0, 0.16, 0.04),
                         loc=(0, y, F + 0.04), mat=m["warn"], coll="Innen"))
    out += floor_grate("Tech_Rost", -4.4, 4.4, -9.4, -19.4, m, step=1.4)
    # Inspektionsluke an der Wand
    for y in (-10.4, -17.0):
        out.append(H.cyl("Wand_Luke", 0.62, 0.12, loc=(4.84, y, F + 1.05),
                         rot=(0, math.radians(90), 0), seg=22,
                         mat=m["metall_meta"], coll="Inneneinr"))
        out.append(H.torus("Wand_Luke_Ring", 0.66, 0.07, loc=(4.80, y, F + 1.05),
                           rot=(0, math.radians(90), 0), maj=22, minor=8,
                           mat=m["warn"], coll="Inneneinr"))
    # Spanten
    for y in (-9.6, -12.4, -15.2, -18.0):
        out.append(H.box("Tech_Spant", (9.6, 0.34, 0.36), loc=(0, y, C - 0.22),
                         mat=m["metall_dunkel"], coll="Innen"))
        for s in (1, -1):
            out.append(H.box("Tech_Spant_Seite", (0.28, 0.30, 4.2),
                             loc=(s * 4.72, y, F + 2.2), mat=m["metall_dunkel"],
                             coll="Innen"))
    return out
