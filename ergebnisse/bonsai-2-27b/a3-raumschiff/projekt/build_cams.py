import bpy
# Kameras (Blender 5.2): 5 Standkameras + animierte Fahrt
import math
from build_helpers import aim


def mk_cam(name, loc, target, lens=50.0, coll=None):
    cam_d = bpy.data.cameras.new(name)
    cam_d.lens = lens
    ob = bpy.data.objects.new(name, cam_d)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    aim(ob, target)
    return ob


def bau_kameras(K_Kam):
    # Außen
    mk_cam("Aussen_1", (32.0, -22.0, 9.0), (1.5, 0.0, 0.0), lens=50.0, coll=K_Kam)
    mk_cam("Aussen_2", (-32.0, 24.0, 7.0), (0.5, 0.0, 0.0), lens=50.0, coll=K_Kam)
    mk_cam("Aussen_3", (18.0, 32.0, 3.0), (0.0, 0.0, 0.5), lens=75.0, coll=K_Kam)
    # Innen
    mk_cam("Innen_1", (13.5, -1.0, 0.42), (0.5, 0.0, 0.2), lens=35.0, coll=K_Kam)
    mk_cam("Innen_2", (-12.2, 0.9, 0.45), (4.5, 0.0, 0.3), lens=35.0, coll=K_Kam)

    # Fahrt: f1..f240, Cockpit -> Gang -> Maschinenraum
    f = mk_cam("Fahrt", (13.0, 0.0, 0.4), (12.0, 0.0, 0.4), lens=400.0, coll=K_Kam)
    f.rotation_euler = (0.0, math.radians(90.0), 0.0)

    frames = [1, 60, 120, 180, 240]
    for i, fr in enumerate(frames):
        t = i / (len(frames) - 1)
        x = 13.0 - 26.0 * t
        z = 0.4 + 0.05 * math.sin(math.pi * t)
        f.location = (x, 0.0, z)
        f.rotation_euler = (0.0, math.radians(90.0), 0.0)
        f.keyframe_insert("location", frame=fr)
        f.keyframe_insert("rotation_euler", frame=fr)

    return f
