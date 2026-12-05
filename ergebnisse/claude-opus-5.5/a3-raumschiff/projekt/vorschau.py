# vorschau.py - rendert Vorschaubilder (960x540) aus schiff.blend
import bpy
import os
import sys
import time

BASE = "/projekt" if os.path.isdir("/projekt") else os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=os.path.join(BASE, "schiff.blend"))
scene = bpy.context.scene
scene.render.resolution_percentage = 50
scene.cycles.samples = int(os.environ.get("VS_SAMPLES", "24"))
scene.cycles.use_denoising = True
out = os.path.join(BASE, "vorschau")
os.makedirs(out, exist_ok=True)

liste = os.environ.get("VS_KAMERAS", "Aussen_1,Aussen_2,Aussen_3,Innen_1,Innen_2").split(",")
frames = [int(f) for f in os.environ.get("VS_FAHRT", "1,85,130,220").split(",") if f.strip()]
jobs = [(c, 1) for c in liste if c] + [("Fahrt", f) for f in frames]
for cam, f in jobs:
    t = time.time()
    scene.camera = bpy.data.objects[cam]
    scene.frame_set(f)
    name = cam if cam != "Fahrt" else "Fahrt_%03d" % f
    scene.render.filepath = os.path.join(out, name + ".png")
    bpy.ops.render.render(write_still=True)
    print("GERENDERT", name, "%.1fs" % (time.time() - t))
