# build.py – Sci-Fi-Raumschiff (Blender 5.2, headless)
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy
from build_helpers import make_light, key_loc
from build_materials import *
from build_scene_outer import bau_aussen
from build_scene_interior import bau_innen
from build_lights import bau_lichter
from build_cams import bau_kameras

OUT = "/projekt/render"
RENDERN = True

sc = bpy.context.scene
sc.frame_start = 1
sc.frame_end = 240
sc.render.fps = 24

# leere Szene
for ob in list(bpy.data.objects):
    bpy.data.objects.remove(ob, do_unlink=True)

def mkcol(name):
    c = bpy.data.collections.new(name)
    sc.collection.children.link(c)
    return c

K_Rumpf = mkcol("Gruppen_Rumpf")
K_Antrieb = mkcol("Gruppen_Antrieb")
K_Bruecke = mkcol("Gruppen_Bruecke")
K_Innen = mkcol("Gruppen_Innen")
K_L = mkcol("Gruppen_Licht")
K_Kam = mkcol("Kameras")

# Welt
world = bpy.data.worlds.new("Weltraum")
sc.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.05, 0.08, 0.15, 1.0)
bg.inputs["Strength"].default_value = 0.6

sc.render.engine = "CYCLES"
sc.cycles.samples = 32
sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 960, 540, 100
sc.render.film_transparent = False

bau_aussen(K_Rumpf, K_Antrieb, K_Bruecke)
bau_innen(K_Innen)
bau_lichter(K_L)
bau_kameras(K_Kam)
sc.camera = bpy.data.objects["Aussen_1"]

if RENDERN:
    os.makedirs(OUT, exist_ok=True)
    for frame, cam, name in ((1, "Aussen_1", "aus1"), (1, "Aussen_2", "aus2"),
                              (1, "Aussen_3", "aus3"), (1, "Innen_1", "in1"),
                              (1, "Innen_2", "in2"), (120, "Fahrt", "fahrt_120")):
        sc.frame_set(frame)
        sc.camera = bpy.data.objects[cam]
        sc.render.filepath = os.path.join(OUT, name + ".png")
        bpy.ops.render.render(write_still=True)

bpy.ops.wm.save_as(filepath="/projekt/schiff.blend")
print("FERTIG – schiff.blend gespeichert")
