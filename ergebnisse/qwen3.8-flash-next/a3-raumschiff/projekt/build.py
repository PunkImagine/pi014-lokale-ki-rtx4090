"""MERIDIAN KV-9 - Hauptskript.

Erzeugt die Szene vollstaendig von leer an, speichert schiff.blend und rendert
Abspieltests als kleine Vorschaubilder (960x540) nach vorschau/.

Ausfuehren:  blender -b -P build.py
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy

import helpers as H
import main as MAIN


PREVIEW_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "vorschau")


def preview(cams, frames=None):
    sc = bpy.context.scene
    sc.render.resolution_x = 960
    sc.render.resolution_y = 540
    sc.eevee.taa_samples = 6
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    frames = frames or {}
    for name in cams:
        sc.camera = bpy.data.objects[name]
        fr = frames.get(name, 1)
        sc.frame_set(fr)
        sc.render.filepath = os.path.join(PREVIEW_DIR, "%s.png" % name)
        bpy.ops.render.render(write_still=True)
        print("vorschau:", name, "frame", fr)


def build():
    MAIN.main()
    print("Objekte:", len(bpy.data.objects), "Meshes:", len(bpy.data.meshes),
          "Materialien:", len(bpy.data.materials))


def check():
    need = ["Aussen_1", "Aussen_2", "Aussen_3", "Innen_1", "Innen_2", "Fahrt"]
    missing = [n for n in need if n not in bpy.data.objects]
    print("Kameras fehlen:", missing)
    o = bpy.data.objects.get("Fahrt")
    if o and o.animation_data and o.animation_data.action:
        print("Fahrt-Keyframes:", len(o.animation_data.action.fcurves), "FCurves")


if __name__ == "__main__":
    build()
    check()
    preview(["Aussen_1", "Aussen_2", "Aussen_3", "Innen_1", "Innen_2"],
            frames={"Fahrt": 120})
