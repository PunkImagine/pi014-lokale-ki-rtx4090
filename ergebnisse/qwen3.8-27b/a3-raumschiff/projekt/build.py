# build.py – Sci-Fi-Raumschiff „KESSLER-Klasse"
# Blender 5.2, headless, rein Python. Erzeugt Szene, Kameras, Animation,
# rendert 960x540-Vorschauen und speichert /projekt/schiff.blend
import bpy
import math
import os
import random
from mathutils import Vector

ROOT = "/projekt"
PREV = os.path.join(ROOT, "preview")

# ---------------------------------------------------------------- helpers ---
def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    if bpy.context.selected_objects:
        bpy.ops.object.delete(use_global=False)
    for coll in list(bpy.data.collections):
        bpy.data.collections.remove(coll)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.lights,
                  bpy.data.cameras, bpy.data.curves, bpy.data.images):
        for b in list(block):
            if b.users == 0:
                block.remove(b)


def get_coll(name):
    c = bpy.data.collections.get(name)
    if c is None:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
    return c


def to_coll(obj, name):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    get_coll(name).objects.link(obj)


def _get_in(bsdf, *names):
    for n in names:
        if n in bsdf.inputs:
            return bsdf.inputs[n]
    return None


def mat_standard(name, color, metallic=0.0, roughness=0.5,
                 emission=None, emission_strength=0.0, transmission=0.0):
    m = bpy.data.materials.get(name)
    if m is None:
        m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    em = _get_in(bsdf, "Emission Color", "Emission")
    if em is not None and emission is not None:
        em.default_value = (*emission, 1.0)
    es = _get_in(bsdf, "Emission Strength")
    if es is not None:
        es.default_value = emission_strength
    tr = _get_in(bsdf, "Transmission Weight", "Transmission")
    if tr is not None and transmission > 0:
        tr.default_value = transmission
        bsdf.inputs["Roughness"].default_value = min(roughness, 0.08)
    return m


def box(name, size, loc, cname, material, rot=(0, 0, 0)):
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(material)
    to_coll(o, cname)
    return o


def cyl(name, radius, depth, loc, cname, material, rot=(0, 0, 0), verts=32):
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius,
                                        depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(material)
    to_coll(o, cname)
    return o


def sphere(name, radius, loc, cname, material, scale=(1, 1, 1),
           seg=64, ring=32):
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring,
                                         radius=radius, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(material)
    to_coll(o, cname)
    return o


def ico(name, radius, loc, cname, material):
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=radius,
                                          location=loc)
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(material)
    to_coll(o, cname)
    return o


def disc(name, radius, loc, cname, material, rot=(0, -math.pi / 2, 0), verts=48):
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.mesh.primitive_circle_add(vertices=verts, radius=radius,
                                      fill_type="NGON", location=loc,
                                      rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(material)
    to_coll(o, cname)
    return o


def light(name, ltype, loc, cname, energy, color=(1, 1, 1), size=2.0):
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.object.light_add(type=ltype, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.data.energy = energy
    o.data.color = color
    if hasattr(o.data, "size"):
        o.data.size = size
    o.visible_camera = False   # keine Licht-Sprites in der Kamera
    to_coll(o, cname)
    return o


def aim(obj, target):
    d = Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def camera(name, loc, target, lens=40, cname="Kameras"):
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.object.camera_add(location=loc)
    o = bpy.context.active_object
    o.name = name
    o.data.lens = lens
    aim(o, target)
    to_coll(o, cname)
    return o


def smooth(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shade_smooth()


def make_world():
    w = bpy.data.worlds.get("World") or bpy.data.worlds.new("World")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    gr = nt.nodes.new("ShaderNodeTexGradient")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    mp.inputs["Rotation"].default_value = (0.0, math.pi / 2, 0.0)
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.001, 0.002, 0.007, 1)
    ramp.color_ramp.elements[1].position = 1.0
    ramp.color_ramp.elements[1].color = (0.030, 0.085, 0.20, 1)
    e_mid = ramp.color_ramp.elements.new(0.55)
    e_mid.color = (0.005, 0.012, 0.035, 1)
    nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], gr.inputs["Vector"])
    nt.links.new(gr.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 1.0
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])


# ------------------------------------------------------------------ setup ---
print("=== Build start ===")
clear_scene()
sc = bpy.context.scene

C_RUMPF = "Aussen_Rumpf"
C_ANTR = "Aussen_Antrieb"
C_BRUEC = "Aussen_Bruecke"
C_DET = "Aussen_Details"
C_INNEN = "Innen"
C_LICHT = "Licht"
C_KAM = "Kameras"
C_STARS = "Weltraum"

m_rumpf = mat_standard("M_Rumpf", (0.12, 0.14, 0.18), metallic=0.85, roughness=0.38)
m_dunkel = mat_standard("M_Dunkel", (0.050, 0.055, 0.065), metallic=0.6, roughness=0.5)
m_akzent = mat_standard("M_Akzent", (0.55, 0.08, 0.06), metallic=0.25, roughness=0.45)
m_glas = mat_standard("M_Glas", (0.01, 0.03, 0.06), metallic=0.0, roughness=0.35,
                      emission=(0.02, 0.05, 0.09), emission_strength=0.5)
m_glow_o = mat_standard("M_GlowOrange", (1.0, 0.35, 0.10),
                        emission=(1.0, 0.35, 0.10), emission_strength=15)
m_core = mat_standard("M_Core", (1.0, 0.55, 0.25),
                      emission=(1.0, 0.45, 0.15), emission_strength=4)
m_glow_b = mat_standard("M_GlowBlue", (0.2, 0.6, 1.0),
                        emission=(0.25, 0.55, 1.0), emission_strength=2.5)
m_screen = mat_standard("M_Screen", (0.2, 0.9, 0.75),
                        emission=(0.18, 0.85, 0.70), emission_strength=3.5)
m_boden = mat_standard("M_Boden", (0.20, 0.21, 0.24), metallic=0.25, roughness=0.55)
m_wand = mat_standard("M_Wand", (0.23, 0.24, 0.28), metallic=0.35, roughness=0.5)
m_metall = mat_standard("M_Maschine", (0.35, 0.37, 0.42), metallic=1.0, roughness=0.35)
m_star = mat_standard("M_Star", (1, 1, 1), emission=(1, 1, 1), emission_strength=40)

make_world()

# ---------------------------------------------------------------- rumpf -----
hull = sphere("H_Rumpf", 1.0, (0, 0, 0), C_RUMPF, m_rumpf, scale=(11, 2.5, 2.5))
smooth(hull)
box("H_Kiel", (3.4, 0.18, 0.9), (-1.0, 0, -2.0), C_RUMPF, m_rumpf)
box("H_Flosse", (4.6, 0.22, 1.7), (-5.6, 0, 2.75), C_RUMPF, m_rumpf)
box("H_Flosse_Streifen", (4.6, 0.24, 0.12), (-5.6, 0, 3.35), C_RUMPF, m_akzent)
# Flügel: Mittelflug, Sweepback (Spitze = -X-Ende liegt auswärts)
box("H_Flugel_R", (5.8, 3.0, 0.24), (-1.4, 2.9, 0.0), C_RUMPF, m_rumpf,
    rot=(0, 0, -0.30))
box("H_Flugel_L", (5.8, 3.0, 0.24), (-1.4, -2.9, 0.0), C_RUMPF, m_rumpf,
    rot=(0, 0, 0.30))
box("H_Flugel_R_St", (5.4, 1.4, 0.08), (-1.4, 2.9, 0.16), C_RUMPF, m_akzent,
    rot=(0, 0, -0.30))
box("H_Flugel_L_St", (5.4, 1.4, 0.08), (-1.4, -2.9, 0.16), C_RUMPF, m_akzent,
    rot=(0, 0, 0.30))
print("Rumpf fertig")

# ---------------------------------------------------------------- bruecke ---
box("B_Gefaessel", (3.4, 2.3, 1.1), (5.3, 0, 2.15), C_BRUEC, m_rumpf)
box("B_Streifen", (3.44, 2.34, 0.10), (5.3, 0, 1.80), C_BRUEC, m_akzent)
box("B_Fensterband", (3.44, 2.34, 0.10), (5.3, 0, 2.32), C_BRUEC, m_glow_b)
box("B_Kanzel", (2.6, 1.8, 0.55), (6.3, 0, 2.62), C_BRUEC, m_glas,
    rot=(0, -0.18, 0))
cyl("B_Antenne", 0.04, 1.6, (6.8, 0, 3.3), C_DET, m_metall)
print("Brücke fertig")

# ---------------------------------------------------------------- antrieb ---
for sgn, tag in ((1, "R"), (-1, "L")):
    nac = cyl("A_Nacelle_" + tag, 1.15, 5.6, (-7.6, sgn * 1.9, -0.6), C_ANTR,
              m_dunkel, rot=(0, math.pi / 2, 0))
    smooth(nac)
    ring = cyl("A_Ring_" + tag, 1.28, 0.5, (-5.0, sgn * 1.9, -0.6), C_ANTR,
               m_rumpf, rot=(0, math.pi / 2, 0))
    smooth(ring)
    ringst = cyl("A_RingSt_" + tag, 1.16, 0.22, (-5.45, sgn * 1.9, -0.6),
                 C_ANTR, m_akzent, rot=(0, math.pi / 2, 0))
    smooth(ringst)
    disc("A_Schub_" + tag, 0.95, (-10.42, sgn * 1.9, -0.6), C_ANTR, m_glow_o)
    pod = cyl("A_Pod_" + tag, 0.32, 1.6, (-4.17, sgn * 3.75, 0.0), C_ANTR,
              m_dunkel, rot=(0, math.pi / 2, 0))
    smooth(pod)
    podg = cyl("A_PodGlow_" + tag, 0.18, 0.1, (-5.0, sgn * 3.75, 0.0), C_ANTR,
               m_glow_b, rot=(0, math.pi / 2, 0))
    smooth(podg)
hekring = cyl("A_HeckRing", 1.35, 0.5, (-10.55, 0, 0), C_ANTR, m_dunkel,
              rot=(0, math.pi / 2, 0))
smooth(hekring)
disc("A_SchubZ", 1.20, (-10.85, 0, 0), C_ANTR, m_glow_o)
print("Antrieb fertig")

# ---------------------------------------------------------------- details ---
for sgn in (1, -1):
    luke = cyl("D_Luke_%d" % sgn, 0.40, 0.2, (3.2, sgn * 2.30, -0.2), C_DET,
               m_dunkel, rot=(0, math.pi / 2, 0))
    smooth(luke)
    box("D_LukeRand_%d" % sgn, (0.16, 0.16, 0.16), (3.2, sgn * 2.42, -0.2),
        C_DET, m_akzent, rot=(0, math.pi / 2, 0))
    box("D_Paneele_%d" % sgn, (1.6, 0.10, 0.7), (-1.0, sgn * 2.30, 0.7),
        C_DET, m_akzent)
box("D_Nase_Streifen", (0.14, 2.0, 1.2), (9.3, 0, 0), C_DET, m_akzent)
print("Details fertig")

# ---------------------------------------------------------------- innen -----
box("I_Boden", (13.6, 2.5, 0.2), (-0.2, 0, 0.1), C_INNEN, m_boden)
box("I_Decke", (12.9, 2.5, 0.15), (-0.2, 0, 1.62), C_INNEN, m_wand)
box("I_Wand_L", (12.5, 0.16, 1.35), (-0.1, -1.12, 0.875), C_INNEN, m_wand)
box("I_Wand_R", (12.5, 0.16, 1.35), (-0.1, 1.12, 0.875), C_INNEN, m_wand)
# Bulkhead Cockpit/Gang (x=2.8) mit Türtor y ±0.42
box("I_Bh_L_1", (0.18, 0.64, 1.35), (2.8, -0.74, 0.875), C_INNEN, m_wand)
box("I_Bh_R_1", (0.18, 0.64, 1.35), (2.8, 0.74, 0.875), C_INNEN, m_wand)
box("I_Bh_T_1", (0.18, 0.84, 0.22), (2.8, 0, 1.45), C_INNEN, m_wand)
# Bulkhead Gang/Maschinenraum (x=-3.2)
box("I_Bh_L_2", (0.18, 0.64, 1.35), (-3.2, -0.74, 0.875), C_INNEN, m_wand)
box("I_Bh_R_2", (0.18, 0.64, 1.35), (-3.2, 0.74, 0.875), C_INNEN, m_wand)
box("I_Bh_T_2", (0.18, 0.84, 0.22), (-3.2, 0, 1.45), C_INNEN, m_wand)
# hintere Schottwand
box("I_Bh_Hinten", (0.18, 2.4, 1.4), (-7.0, 0, 0.8), C_INNEN, m_wand)
# Windschutzscheibe (Cockpit-Front)
box("I_Scheibe", (0.12, 2.1, 1.5), (6.45, 0, 0.83), C_INNEN, m_glas)
box("I_Sch_L", (0.16, 0.1, 1.5), (6.45, -1.06, 0.83), C_INNEN, m_metall)
box("I_Sch_R", (0.16, 0.1, 1.5), (6.45, 1.06, 0.83), C_INNEN, m_metall)
box("I_Sch_O", (0.16, 2.2, 0.1), (6.45, 0, 1.56), C_INNEN, m_metall)

# Cockpit-Innenausbau
box("I_Pult", (1.9, 1.8, 0.5), (5.35, 0, 0.47), C_INNEN, m_dunkel)
box("I_Screen_L", (0.08, 0.65, 0.4), (5.6, -0.45, 0.95), C_INNEN, m_screen,
    rot=(0, 0.35, 0))
box("I_Screen_R", (0.08, 0.65, 0.4), (5.6, 0.45, 0.95), C_INNEN, m_screen,
    rot=(0, -0.35, 0))
box("I_Sitz", (0.65, 0.65, 0.16), (4.35, 0, 0.6), C_INNEN, m_dunkel)
box("I_Ruecken", (0.14, 0.65, 0.75), (3.98, 0, 0.98), C_INNEN, m_dunkel)

# Gang-Ausstattung
box("I_Leiste_L", (5.0, 0.14, 0.05), (-0.2, -0.5, 1.51), C_INNEN, m_glow_b)
box("I_Leiste_R", (5.0, 0.14, 0.05), (-0.2, 0.5, 1.51), C_INNEN, m_glow_b)
box("I_Panel_L", (1.5, 0.08, 0.9), (-0.6, -1.02, 0.85), C_INNEN, m_akzent)
box("I_Panel_R", (1.5, 0.08, 0.9), (-0.6, 1.02, 0.85), C_INNEN, m_akzent)
for x in (2.8, -3.2):
    box("I_TuerL_%s" % x, (0.08, 0.1, 1.3), (x, -0.47, 0.85), C_INNEN, m_glow_b)
    box("I_TuerR_%s" % x, (0.08, 0.1, 1.3), (x, 0.47, 0.85), C_INNEN, m_glow_b)
    box("I_TuerO_%s" % x, (0.08, 1.0, 0.08), (x, 0, 1.37), C_INNEN, m_glow_b)

# Maschinenraum-Ausstattung
core = box("I_Kern", (1.8, 1.3, 1.1), (-6.1, 0, 0.80), C_INNEN, m_metall)
kd = cyl("I_KernGlow", 0.42, 0.12, (-5.22, 0, 0.82), C_INNEN, m_core,
         rot=(0, math.pi / 2, 0))
smooth(kd)
for i, y in enumerate((-0.55, 0.55)):
    p = cyl("I_Pipe_%d" % i, 0.11, 1.5, (-6.3, y, 1.1), C_INNEN, m_metall)
    smooth(p)
p3 = cyl("I_Pipe_3", 0.09, 3.0, (-5.0, -0.9, 1.35), C_INNEN, m_metall,
         rot=(0, math.pi / 2, 0))
smooth(p3)
box("I_Kuehler_1", (0.12, 1.4, 0.9), (-6.85, -0.5, 0.7), C_INNEN, m_dunkel)
box("I_Kuehler_2", (0.12, 1.4, 0.9), (-6.85, 0.0, 0.7), C_INNEN, m_dunkel)
box("I_Kuehler_3", (0.12, 1.4, 0.9), (-6.85, 0.5, 0.7), C_INNEN, m_dunkel)
box("I_Konsole", (0.7, 0.7, 0.6), (-4.75, 0.75, 0.55), C_INNEN, m_dunkel)
box("I_Konsole_S", (0.06, 0.5, 0.3), (-4.72, 0.75, 0.9), C_INNEN, m_screen)
print("Innenraum fertig")

# ---------------------------------------------------------------- licht -----
sun = light("L_Sonne", "SUN", (0, 0, 0), C_LICHT, energy=4.0,
            color=(1.0, 0.95, 0.88))
sun.rotation_euler = (math.radians(52), 0, math.radians(55))
key = light("L_Key", "AREA", (10, -9, 9), C_LICHT, energy=800,
            color=(0.85, 0.9, 1.0), size=6)
aim(key, (0, 0, 0))
rim = light("L_Rim", "AREA", (-13, 10, 7), C_LICHT, energy=500,
            color=(0.6, 0.75, 1.0), size=8)
aim(rim, (0, 0, 0))
# Innenraum: AREA-Lichter an der Decke (kein Sprite-Punkt wie bei POINT)
light("L_Innen_1", "AREA", (5.0, 0, 1.50), C_LICHT, energy=35,
      color=(1.0, 0.83, 0.65), size=1.6)
light("L_Innen_3", "AREA", (-5.8, 0, 1.50), C_LICHT, energy=40,
      color=(1.0, 0.75, 0.55), size=2.2)
fuelle = light("L_Fuelle", "AREA", (-0.2, 0, 1.55), C_LICHT, energy=40,
               color=(1.0, 0.85, 0.7), size=5)
for sgn in (1, -1):
    o = light("L_Schub_%d" % sgn, "AREA", (-10.6, sgn * 1.9, -0.6), C_LICHT,
              energy=80, color=(1.0, 0.5, 0.2), size=1.4)
    o.rotation_euler = (0, math.pi / 2, 0)   # Richtung +X (Rumpf beleuchten)
o = light("L_SchubZ", "AREA", (-11.0, 0, 0), C_LICHT, energy=70,
          color=(1.0, 0.5, 0.2), size=1.8)
o.rotation_euler = (0, math.pi / 2, 0)

# ------------------------------------------------------------- sterne -------
random.seed(7)
for i in range(110):
    u = random.uniform(-1, 1)
    t = random.uniform(0, 2 * math.pi)
    r = math.sqrt(max(0.0, 1 - u * u))
    d = Vector((r * math.cos(t), r * math.sin(t), u))
    dist = random.uniform(70, 110)
    s = ico("S_Star_%d" % i, random.uniform(0.25, 0.7), d * dist, C_STARS, m_star)
    smooth(s)
print("Sterne fertig")

# -------------------------------------------------------------- kameras -----
camera("Aussen_1", (17, -15, 6), (0, 0, 0.3), lens=35)
camera("Aussen_2", (-18, 12, 6), (-0.5, 0, 0.2), lens=35)
camera("Aussen_3", (-3, -21, 8), (0, 0, 0.3), lens=35)
camera("Innen_1", (4.3, 0, 1.12), (7.0, 0, 0.85), lens=28)
camera("Innen_2", (-2.3, 0.35, 1.15), (-6.4, 0, 0.9), lens=26)
fahrt = camera("Fahrt", (5.5, 0, 1.15), (8.5, 0, 0.9), lens=30)

# ---------------------------------------------------------------- Fahrt -----
keys = [
    (1,   (5.5, 0.62, 1.22),  (-4.0, 0, 1.0)),
    (50,  (4.3, 0.50, 1.15),  (-4.0, 0, 1.0)),
    (90,  (2.6, 0.30, 1.20),  (-4.0, 0, 1.0)),
    (120, (1.5, 0.00, 1.20),  (-4.0, 0, 1.0)),
    (155, (-2.6, 0.00, 1.20), (-4.0, 0, 1.0)),
    (190, (-3.6, 0.10, 1.20), (-6.0, 0, 0.9)),
    (220, (-3.75, 0.25, 1.18), (-6.0, 0, 0.85)),
    (240, (-3.95, 0.30, 1.15), (-6.2, 0, 0.82)),
]
sc.frame_start = 1
sc.frame_end = 240
sc.render.fps = 24
for f, loc, tgt in keys:
    sc.frame_set(f)
    fahrt.location = loc
    fahrt.keyframe_insert("location")
    aim(fahrt, tgt)
    fahrt.keyframe_insert("rotation_euler")
sc.frame_set(1)
print("Kameras + Fahrt fertig")

# --------------------------------------------------------- render-setup -----
sc.render.resolution_x = 1920
sc.render.resolution_y = 1080
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = "PNG"
sc.camera = fahrt
try:
    sc.render.engine = "BLENDER_EEVEE"
except Exception as e:
    print("Engine-Default erhalten:", e)
try:
    ee = sc.eevee
    if hasattr(ee, "taa_render_samples"):
        ee.taa_render_samples = 32
    if hasattr(ee, "use_raytracing"):
        ee.use_raytracing = True
    if hasattr(ee, "use_shadows"):
        ee.use_shadows = True
except Exception as e:
    print("EEVEE-Optionen:", e)
try:
    sc.view_settings.view_transform = "AgX"
except Exception:
    pass

# --------------------------------------------------------- vorschauen -------
os.makedirs(PREV, exist_ok=True)
try:
    sc.eevee.taa_render_samples = 16
except Exception:
    pass
sc.render.resolution_x, sc.render.resolution_y = 960, 540

for cname in ("Aussen_1", "Aussen_2", "Aussen_3", "Innen_1", "Innen_2"):
    sc.camera = bpy.data.objects[cname]
    sc.frame_set(1)
    sc.render.filepath = os.path.join(PREV, cname + ".png")
    bpy.ops.render.render(write_still=True)
    print("Vorschau", cname, "gerendert")

sc.camera = fahrt
for f in (1, 30, 60, 90, 120, 150, 180, 210, 240):
    sc.frame_set(f)
    sc.render.filepath = os.path.join(PREV, "fahrt_%03d.png" % f)
    bpy.ops.render.render(write_still=True)
    print("Vorschau fahrt", f, "gerendert")

# finale Einstellungen wiederherstellen
sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
try:
    sc.eevee.taa_render_samples = 32
except Exception:
    pass
sc.frame_set(1)
sc.camera = fahrt

# --------------------------------------------------------------- speichern --
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "schiff.blend"))
print("=== Build fertig, schiff.blend gespeichert ===")
