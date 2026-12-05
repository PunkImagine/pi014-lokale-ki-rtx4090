import bpy
# Innenraum: 3 verbundene Raeme, Details, Leuchtbänder (Blender 5.2)
from build_helpers import make_box, make_cyl
from build_materials import M_Innen, M_Deck, M_Leucht, M_Screen, M_Rumpf, M_Emitter, M_Glas


def wane(name, x0, x1, y0, y1, z0, z1, mat, coll):
    dx, dy, dz = x1 - x0, y1 - y0, z1 - z0
    return make_box(name, dx, dy, dz, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), mat, coll)


def bau_innen(K_Innen):
    # Boden + Decke + Seitenauben (durchgehend)
    wane("Innen_Boden", -14.5, 15.4, -1.8, 1.8, -1.0, -0.93, M_Deck, K_Innen)
    wane("Innen_Decke", -14.5, 15.4, -1.8, 1.8, 0.93, 1.0, M_Innen, K_Innen)
    wane("Innen_Aube_R", -14.5, 15.4, 1.7, 1.8, -1.0, 1.0, M_Innen, K_Innen)
    wane("Innen_Aube_L", -14.5, 15.4, -1.8, -1.7, -1.0, 1.0, M_Innen, K_Innen)
    wane("Innen_Vorder", 15.4, 15.52, -1.5, 1.5, -0.9, 0.9, M_Glas, K_Innen)
    wane("Innen_Hueck", -15.62, -15.5, -1.8, 1.8, -1.0, 1.0, M_Innen, K_Innen)

    # Trennwände mit Tueroeffnungen (Cockpit|Gang, Gang|Maschinenraum)
    wane("Trennwand_V_F", 7.92, 8.0, -1.8, -1.2, -1.0, 1.0, M_Innen, K_Innen)
    wane("Trennwand_V_H", 7.92, 8.0, 1.2, 1.8, -1.0, 1.0, M_Innen, K_Innen)
    wane("Trennwand_H_F", -8.0, -7.92, -1.8, -1.2, -1.0, 1.0, M_Innen, K_Innen)
    wane("Trennwand_H_H", -8.0, -7.92, 1.2, 1.8, -1.0, 1.0, M_Innen, K_Innen)

    # Leuchtbänder Gang
    wane("Leucht_Decke", -7.5, 7.5, -0.06, 0.06, 0.93, 0.95, M_Leucht, K_Innen)
    wane("Leucht_Boden", -7.5, 7.5, -0.06, 0.06, -0.97, -0.95, M_Leucht, K_Innen)
    for y in (1.75, -1.75):
        wane(f"Leucht_Aube_O", -7.0, 7.0, y - 0.04, y + 0.04, 0.6, 0.68, M_Leucht, K_Innen)
        wane(f"Leucht_Aube_U", -7.0, 7.0, y - 0.04, y + 0.04, -0.75, -0.67, M_Leucht, K_Innen)

    # Cockpit: Konsolen, Lenksatz, Sitze
    wane("Konsol_L", 14.0, 15.3, -1.55, -0.95, -0.75, 0.25, M_Innen, K_Innen)
    wane("Konsol_R", 14.0, 15.3, 0.95, 1.55, -0.75, 0.25, M_Innen, K_Innen)
    wane("Screen_L", 14.0, 14.05, -1.5, -1.0, -0.55, 0.1, M_Screen, K_Innen)
    wane("Screen_R", 14.0, 14.05, 1.0, 1.5, -0.55, 0.1, M_Screen, K_Innen)
    make_box("Lenksatz", 0.7, 0.4, 0.7, (13.5, 0.0, -0.2), M_Innen, K_Innen)
    make_box("Sessel_L", 1.2, 1.1, 1.1, (11.5, -1.0, 0.05), M_Deck, K_Innen)
    make_box("Sessel_R", 1.2, 1.1, 1.1, (11.5, 1.0, 0.05), M_Deck, K_Innen)

    # Maschinenraum: Blocks, Reaktor
    for y in (1.2, -1.2):
        wane("Maschine_Block", -14.0, -11.0, y - 0.8, y + 0.8, -0.8, 0.8, M_Rumpf, K_Innen)
        wane("Maschine_Fenster", -14.0, -13.9, y - 0.5, y + 0.5, -0.4, 0.4,
             M_Emitter, K_Innen)
    make_cyl(0.9, 0.9, 3.0, (-9.7, 0.0, 0.0), "Reaktor", M_Rumpf, K_Innen, axis="x")
    for x in (-9.3, -9.7, -10.1):
        make_cyl(0.95, 0.95, 0.12, (x, 0.0, 0.0), f"Reaktor_Ring", M_Leucht,
                 K_Innen, axis="x")
    wane("Maschinen_Boden", -13.5, -9.5, -1.4, 1.4, -1.0, -0.98, M_Deck, K_Innen)
    wane("Leucht_Kran", -12.5, -12.4, 0.0, 0.0, -0.98, -0.9, M_Leucht, K_Innen)
