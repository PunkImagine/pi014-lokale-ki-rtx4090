"""Szenaufbau, Licht, Kameras und Render-Einstellungen fuer schiff.blend."""
import math
from mathutils import Vector

import os

import bpy

import helpers as H
import layout as L
import mats
import exterior
import interior


def setp(obj, prop, value):
    try:
        setattr(obj, prop, value)
        return True
    except Exception:
        return False


def world():
    w = bpy.data.worlds.get("Weltraum") or bpy.data.worlds.new("Weltraum")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    out.location = (400, 0)
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.location = (200, 0)
    bg.inputs["Color"].default_value = (0.020, 0.028, 0.045, 1.0)
    bg.inputs["Strength"].default_value = 0.45
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    # sanfter Sternenhimmel aus Noise, damit Aussenaufnahmen nicht leer sind
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.location = (-400, 100)
    noise.inputs["Scale"].default_value = 240.0
    noise.inputs["Detail"].default_value = 2.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.location = (-200, 100)
    ramp.color_ramp.elements[0].position = 0.66
    ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
    ramp.color_ramp.elements[1].position = 0.72
    ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
    mult = nt.nodes.new("ShaderNodeMixRGB")
    mult.location = (0, 0)
    mult.blend_type = "ADD"
    mult.inputs["Fac"].default_value = 0.55
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], mult.inputs["Color2"])
    mult.inputs["Color1"].default_value = (0.020, 0.028, 0.045, 1.0)
    nt.links.new(mult.outputs["Color"], bg.inputs["Color"])
    return w


def lights():
    col = H.collection("Licht")
    data = bpy.data.lights.new("Sonne", "SUN")
    data.energy = 4.2
    data.angle = math.radians(2.5)
    data.color = (1.0, 0.94, 0.84)
    sun = bpy.data.objects.new("Sonne", data)
    sun.rotation_euler = (math.radians(62), math.radians(14), math.radians(146))
    col.objects.link(sun)

    for nm, e, c, loc, siz in (
        ("Key_Flaeche", 9000.0, (0.75, 0.85, 1.0), (26, 4, 26), 42.0),
        ("Fill_Flaeche", 4200.0, (0.55, 0.70, 1.0), (-34, -22, 8), 55.0),
        ("Rim_Flaeche", 6000.0, (1.0, 0.72, 0.5), (-6, -46, -12), 40.0),
    ):
        d = bpy.data.lights.new(nm, "AREA")
        d.energy = e
        d.color = c
        d.shape = "SQUARE"
        d.size = siz
        o = bpy.data.objects.new(nm, d)
        o.location = loc
        d.use_shadow = True
        H.aim(o, Vector((0, -2.0, 0.0)))
        col.objects.link(o)

    # Innenraum-Sicherheit: Punktlichter je Raum
    for nm, loc, e, c in (
        ("Innen_Cockpit_1", (0, 16.4, 1.9), 240.0, (0.95, 0.97, 1.0)),
        ("Innen_Cockpit_2", (0, 11.4, 1.9), 170.0, (0.55, 0.80, 1.0)),
        ("Innen_Gang_1", (0, 1.2, 2.0), 130.0, (0.92, 0.95, 1.0)),
        ("Innen_Gang_2", (0, -4.4, 2.0), 120.0, (0.92, 0.95, 1.0)),
        ("Innen_Masch_1", (0, -12.0, 1.9), 260.0, (1.0, 0.72, 0.35)),
        ("Innen_Masch_2", (0, -17.4, 1.9), 220.0, (0.60, 0.85, 1.0)),
    ):
        d = bpy.data.lights.new(nm, "POINT")
        d.energy = e
        d.color = c
        d.shadow_soft_size = 0.5
        o = bpy.data.objects.new(nm, d)
        o.location = loc
        col.objects.link(o)


def look_at(obj, target):
    H.aim(obj, Vector(target))


def cam(name, loc, target, lens=40.0, dof=None, fstop=2.8):
    d = bpy.data.cameras.new(name)
    d.lens = lens
    d.clip_start = 0.05
    d.clip_end = 3000.0
    o = bpy.data.objects.new(name, d)
    o.location = loc
    look_at(o, target)
    H.collection("Kameras").objects.link(o)
    if dof:
        d.dof.use_dof = True
        d.dof.focus_distance = (Vector(target) - Vector(loc)).length
        d.dof.aperture_fstop = fstop
    return o


def fahrt_camera():
    o = cam("Fahrt", L.FAHRT[0][1], L.FAHRT[0][2], lens=L.FAHRT[0][3])
    fps = 24
    frames = [1 + t * (240 - 1) for (t, _p, _l, _f) in L.FAHRT]
    for i, idx in enumerate(frames):
        t, loc, tgt, lens = L.FAHRT[i]
        o.location = loc
        o.keyframe_insert("location", frame=idx)
        look_at(o, tgt)
        o.keyframe_insert("rotation_euler", frame=idx)
        o.data.lens = lens
        o.data.keyframe_insert("lens", frame=idx)
    for fc in o.animation_data.action.fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = "BEZIER"
            kp.handle_left_type = "AUTO_CLAMPED"
            kp.handle_right_type = "AUTO_CLAMPED"
    return o


def scene_setup():
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x = 1920
    sc.render.resolution_y = 1080
    sc.render.resolution_percentage = 100
    sc.render.fps = 24
    sc.frame_start = 1
    sc.frame_end = 240
    sc.render.filepath = ""
    ee = sc.eevee
    for p, v in (("taa_samples", 24), ("use_raytracing", True),
                 ("use_shadows", True), ("use_volumetrics", True),
                 ("light_threshold", 0.02), ("use_bloom", True)):
        setp(ee, p, v)
    setp(ee, "ray_tracing_options", {"TRACING", "REFRACTION"})
    for p, v in (("far_distance", 400.0), ("distance_step", 0.35),
                 ("volume_samples", 64)):
        setp(ee, p, v)
    vs = sc.view_settings
    for cand in ("AgX", "Filmic", "Standard"):
        try:
            vs.view_transform = cand
            break
        except Exception:
            continue
    try:
        vs.look = "Medium High Contrast"
    except Exception:
        pass
    vs.exposure = 0.25
    setp(sc.render, "film_transparent", False)


def main():
    H.purge()
    m = mats.build()
    exterior.build(m)
    interior.build(m)
    world()
    lights()

    cam("Aussen_1", (34.0, 30.0, 13.0), (0.0, 4.0, 0.5), lens=38.0)
    cam("Aussen_2", (-46.0, -30.0, 7.0), (0.0, -10.0, 0.0), lens=45.0)
    cam("Aussen_3", (5.0, -62.0, 12.0), (0.0, -22.0, 0.5), lens=52.0)
    cam("Innen_1", (0.0, 18.4, 0.55), (0.0, 5.2, -0.5), lens=17.0,
        dof=(0.0, 4.6, 0.4), fstop=3.5)
    cam("Innen_2", (0.4, -9.6, 0.35), (-0.4, -18.4, 0.4), lens=16.0)
    fahrt_camera()

    scene_setup()
    here = os.path.dirname(os.path.abspath(__file__))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(here, "schiff.blend"))
    print("gespeichert: schiff.blend")



if __name__ == "__main__":
    main()
