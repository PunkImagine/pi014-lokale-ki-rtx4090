# Endrender A3, fuer alle Teilnehmer gleich. Laeuft nach dem Lauf im Container mit GPU
# (docker run --gpus all), Modell auf dem Host entladen.
# blender --background /projekt/schiff.blend --python /werkzeuge/endrender.py -- <ausgabeordner>
import json
import os
import sys

import bpy

aus = sys.argv[sys.argv.index("--") + 1]
os.makedirs(aus, exist_ok=True)
sc = bpy.context.scene
r = sc.render
r.engine = "CYCLES"
r.resolution_x, r.resolution_y, r.resolution_percentage = 1920, 1080, 100
r.image_settings.file_format = "PNG"
sc.cycles.samples = 128
sc.cycles.use_denoising = True
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "CUDA"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "CUDA"
    sc.cycles.device = "GPU"
except Exception as e:  # noqa: BLE001
    print("GPU nicht verfuegbar, CPU:", e)

bericht = {"standbilder": {}, "fahrt": None}
for name in ("Aussen_1", "Aussen_2", "Aussen_3", "Innen_1", "Innen_2"):
    cam = bpy.data.objects.get(name)
    if not cam or cam.type != "CAMERA":
        bericht["standbilder"][name] = "Kamera fehlt"
        continue
    sc.camera = cam
    sc.frame_set(1)
    r.filepath = os.path.join(aus, f"{name}.png")
    bpy.ops.render.render(write_still=True)
    bericht["standbilder"][name] = r.filepath

fahrt = bpy.data.objects.get("Fahrt")
if fahrt and fahrt.type == "CAMERA":
    sc.camera = fahrt
    sc.frame_start, sc.frame_end = 1, 240
    r.fps = 24
    sc.cycles.samples = 48
    r.resolution_x, r.resolution_y = 1920, 1080
    r.filepath = os.path.join(aus, "fahrt", "f_")
    bpy.ops.render.render(animation=True)
    bericht["fahrt"] = os.path.join(aus, "fahrt")
else:
    bericht["fahrt"] = "Kamera Fahrt fehlt"

with open(os.path.join(aus, "endrender.json"), "w") as f:
    json.dump(bericht, f, indent=1)
print("ENDRENDER", json.dumps(bericht))
