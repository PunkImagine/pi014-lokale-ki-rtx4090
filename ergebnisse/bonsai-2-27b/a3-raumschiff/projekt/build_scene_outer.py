import bpy
# Außenform: Rumpf, Flügel, Bruecke, Antrieb (Blender 5.2)
from build_helpers import new_obj, make_box, make_cyl, make_hull, aim
from build_materials import M_Rumpf, M_Akzent, M_Emitter, M_Glas

RINGS = [
    (16.0, 1.7, 1.3, 0.0),
    (14.0, 2.2, 1.9, 0.0),
    (10.0, 2.6, 2.3, 0.0),
    (5.0, 2.7, 2.4, 0.0),
    (0.0, 2.8, 2.5, 0.0),
    (-5.0, 2.8, 2.4, 0.0),
    (-12.0, 2.6, 2.2, 0.0),
    (-16.0, 2.4, 1.9, 0.0),
]


def bau_aussen(K_Rumpf, K_Antrieb, K_Bruecke):
    # Rumpf
    me = make_hull(RINGS, "RumpfMesh")
    hull = new_obj("Rumpf", me, M_Rumpf, K_Rumpf)

    # Flügel (Rechte, dann spiegelbild)
    make_box("Fluegel_R", 13.0, 1.7, 0.35, (3.5, 3.7, -1.6), M_Akzent, K_Rumpf)
    make_box("Fluegel_L", 13.0, 1.7, 0.35, (3.5, -3.7, -1.6), M_Akzent, K_Rumpf)
    make_box("Fluegelspitze_R", 2.5, 0.5, 1.1, (9.5, 4.3, -1.1), M_Akzent, K_Rumpf)
    make_box("Fluegelspitze_L", 2.5, 0.5, 1.1, (9.5, -4.3, -1.1), M_Akzent, K_Rumpf)
    make_box("Rueckenfinne", 6.0, 0.4, 1.4, (0.0, 0.0, 3.2), M_Rumpf, K_Rumpf)
    make_box("Schiene_Vorder", 8.0, 0.2, 0.25, (7.0, 0.0, -2.2), M_Akzent, K_Rumpf)
    make_box("Schiene_Mitte", 12.0, 0.2, 0.25, (-1.0, 0.0, -2.35), M_Akzent, K_Rumpf)

    # Bruecke (Superstruktur vorn oben)
    make_box("Bruecke_Main", 3.0, 2.8, 0.9, (11.5, 0.0, 2.45), M_Akzent, K_Bruecke)
    make_box("Bruecke_Front", 1.5, 2.4, 0.65, (13.5, 0.0, 2.65), M_Akzent, K_Bruecke)
    make_box("Bruecke_Fenster", 0.12, 2.5, 0.95, (13.25, 0.0, 2.65), M_Glas, K_Bruecke)
    make_cyl(0.18, 0.18, 0.9, (11.8, 0.0, 3.65), "Antenne", M_Akzent, K_Bruecke)
    make_box("Antenne_Spitze", 0.35, 0.35, 0.2, (11.8, 0.0, 4.2), M_Akzent, K_Bruecke)
    make_box("Radar_Kuppel", 1.4, 1.4, 0.45, (6.5, 0.0, 2.75), M_Akzent, K_Rumpf)

    # Antrieb: zwei Pods + Heckring + Zentrale
    make_cyl(1.25, 1.25, 2.2, (-17.3, 1.6, 0.0), "Antrieb_Pod_R", M_Rumpf, K_Antrieb, axis="x")
    make_cyl(1.25, 1.25, 2.2, (-17.3, -1.6, 0.0), "Antrieb_Pod_L", M_Rumpf, K_Antrieb, axis="x")
    for y in (1.6, -1.6):
        make_cyl(0.5, 0.5, 2.0, (-17.3, y, 0.0), f"Antrieb_Fenster_{y:+.0f}", M_Emitter,
                 K_Antrieb, axis="x")
        make_cyl(1.4, 1.4, 0.10, (-18.45, y, 0.0), f"Antrieb_Ausstoß_Ring_{y:+.0f}", M_Emitter,
                 K_Antrieb, axis="x")
    make_box("Antrieb_Heckplatte", 0.4, 3.6, 1.2, (-15.9, 0.0, 0.0), M_Rumpf, K_Antrieb)
    make_cyl(0.8, 0.8, 0.3, (-15.6, 0.0, 0.0), "Antrieb_Zentralkern", M_Emitter,
             K_Antrieb, axis="x")
    return hull
