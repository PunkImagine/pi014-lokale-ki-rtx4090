#!/usr/bin/env python
"""Sci-Fi-Raumschiff (A3) – baut Szene per Python in Blender 5.2 auf.
Erzeugt schiff.blend und Vorschaubilder (previews/)."""
import bpy
import math
import random
import os
import mathutils

SEED = 42
random.seed(SEED)

PROJECT = os.path.dirname(os.path.abspath(__file__))
OUT_BLEND = os.path.join(PROJECT, "schiff.blend")
PREVIEW_DIR = os.path.join(PROJECT, "previews")
os.makedirs(PREVIEW_DIR, exist_ok=True)

# ---------------------------------------------------------------- clean scene
def clean_scene():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.lights,
                 bpy.data.cameras, bpy.data.worlds):
        for b in list(coll):
            coll.remove(b)
    scene = bpy.context.scene
    scene.world = None
    return scene

scene = clean_scene()
scene.render.engine = 'CYCLES'
try:
    scene.cycles.device = 'CPU'
except Exception:
    pass

# render settings (final)
scene.render.resolution_x = 1920
scene.render.resolution_y = 1080
scene.render.resolution_percentage = 100
scene.render.fps = 24
scene.render.image_settings.file_format = 'PNG'
scene.frame_start = 1
scene.frame_end = 240
try:
    scene.render.film_transparent = False
except Exception:
    pass

# ---------------------------------------------------------------- materials
def set_input(node, name, value):
    inp = node.inputs.get(name)
    if inp is None:
        return False
    try:
        inp.default_value = value
        return True
    except Exception:
        return False

def make_mat(name, base=(0.6, 0.62, 0.66, 1.0), rough=0.5, metal=0.6,
             emission=None, emit_strength=0.0, double=True, alpha=1.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = None
    for node in nodes:
        if node.bl_idname == 'ShaderNodeBsdfPrincipled':
            bsdf = node
            break
    if bsdf is None:
        bsdf = nodes.new('ShaderNodeBsdfPrincipled')
        out = nodes.new('ShaderNodeOutputMaterial')
        mat.node_tree.links.new(out.inputs['Surface'], bsdf.outputs['BSDF'])
    set_input(bsdf, 'Base Color', base)
    set_input(bsdf, 'Roughness', rough)
    set_input(bsdf, 'Metallic', metal)
    set_input(bsdf, 'Alpha', alpha)
    if emission is not None:
        set_input(bsdf, 'Emission Color', (emission[0], emission[1], emission[2], 1.0))
        set_input(bsdf, 'Emission', (emission[0], emission[1], emission[2], 1.0))
        set_input(bsdf, 'Emission Strength', emit_strength)
    try:
        mat.use_backface_culling = False
    except Exception:
        pass
    try:
        mat.surface_render_method = 'DITHERED'
    except Exception:
        pass
    if double:
        try:
            mat.double_sided = True
        except Exception:
            pass
    return mat

# Materials -------------------------------------------------------------------
hull_mat      = make_mat('Hull',    base=(0.62, 0.67, 0.72, 1.0), rough=0.42, metal=0.55)
dark_mat      = make_mat('DarkMetal', base=(0.20, 0.22, 0.26, 1.0), rough=0.55, metal=0.75)
panel_mat     = make_mat('Panel',   base=(0.35, 0.40, 0.46, 1.0), rough=0.48, metal=0.65)
stripe_mat    = make_mat('Stripe',  base=(0.30, 0.33, 0.38, 1.0), rough=0.35, metal=0.75)
engine_mat    = make_mat('Engine',  base=(0.16, 0.17, 0.19, 1.0), rough=0.50, metal=0.85)
wing_mat      = make_mat('Wing',    base=(0.58, 0.62, 0.68, 1.0), rough=0.45, metal=0.55)
accent_mat    = make_mat('Accent',  base=(0.60, 0.28, 0.10, 1.0), rough=0.45, metal=0.55,
                         emission=(1.0, 0.35, 0.08), emit_strength=0.35)
window_mat    = make_mat('Window',  base=(0.02, 0.05, 0.08, 1.0), rough=0.15, metal=0.30,
                         emission=(0.30, 0.75, 0.95), emit_strength=3.2)
glass_mat     = make_mat('Glass',   base=(0.10, 0.18, 0.24, 1.0), rough=0.10, metal=0.20,
                         emission=(0.20, 0.55, 0.80), emit_strength=0.8)
star_mat      = make_mat('Stars',   base=(1.0, 1.0, 1.0, 1.0), rough=0.30, metal=0.0,
                         emission=(1.0, 1.0, 1.0), emit_strength=6.0, double=False)

floor_mat    = make_mat('Floor',    base=(0.13, 0.15, 0.19, 1.0), rough=0.85, metal=0.35)
wall_mat     = make_mat('Wall',     base=(0.22, 0.25, 0.31, 1.0), rough=0.72, metal=0.45)
wall2_mat    = make_mat('WallInterior', base=(0.30, 0.33, 0.39, 1.0), rough=0.68, metal=0.40)
door_mat     = make_mat('Door',     base=(0.34, 0.37, 0.44, 1.0), rough=0.55, metal=0.60)
pipe_mat     = make_mat('Pipe',     base=(0.42, 0.45, 0.50, 1.0), rough=0.40, metal=0.80)
screen_mat   = make_mat('Screen',   base=(0.01, 0.03, 0.04, 1.0), rough=0.25, metal=0.10,
                         emission=(0.25, 0.80, 0.95), emit_strength=2.6)
screen2_mat  = make_mat('Screen2',  base=(0.02, 0.02, 0.02, 1.0), rough=0.25, metal=0.10,
                         emission=(1.0, 0.60, 0.25), emit_strength=2.2)
lightstrip_mat = make_mat('LightStrip', base=(0.02, 0.02, 0.02, 1.0), rough=0.30, metal=0.05,
                         emission=(1.0, 0.92, 0.78), emit_strength=3.4)
core_mat     = make_mat('EngineCore', base=(0.01, 0.02, 0.03, 1.0), rough=0.30, metal=0.20,
                         emission=(0.45, 0.90, 1.00), emit_strength=5.5)
noz_mat      = make_mat('NozzleGlow', base=(0.02, 0.02, 0.02, 1.0), rough=0.30, metal=0.10,
                         emission=(1.0, 0.55, 0.25), emit_strength=4.5)
pilot_mat    = make_mat('Suit',     base=(0.28, 0.32, 0.40, 1.0), rough=0.75, metal=0.15)
helmet_mat   = make_mat('Helmet',   base=(0.85, 0.87, 0.90, 1.0), rough=0.18, metal=0.40)
tank_mat     = make_mat('Tank',     base=(0.20, 0.30, 0.28, 1.0), rough=0.50, metal=0.70)
warn_mat     = make_mat('Warn',     base=(0.02, 0.02, 0.02, 1.0), rough=0.40, metal=0.10,
                         emission=(1.0, 0.45, 0.10), emit_strength=3.0)
seat_mat     = make_mat('Seat',     base=(0.13, 0.14, 0.17, 1.0), rough=0.80, metal=0.25)

# object-side double-sided helper (mat.double_sided is not always reliable)
def make_double_sided(obj):
    for slot in obj.data.materials:
        try:
            slot.use_backface_culling = False
        except Exception:
            pass

# ---------------------------------------------------------------- helpers
def new_mesh(name):
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj

def add_primitive_cyl(name, radius=1.0, depth=2.0, location=(0, 0, 0), rotation=(0, 0, 0),
                      vertices=32, mat=None, radius2=None):
    if radius2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth,
                                            location=location, rotation=rotation)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=radius, radius2=radius2,
                                        depth=depth, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    if mat is not None:
        obj.data.materials.append(mat)
    return obj

def add_primitive_box(name, size=(1, 1, 1), location=(0, 0, 0), rotation=(0, 0, 0),
                      mat=None, bevel=None, bevel_segments=2):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    if mat is not None:
        obj.data.materials.append(mat)
    if bevel is not None:
        mod = obj.modifiers.new('Bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = bevel_segments
    return obj

def add_primitive_sphere(name, radius=1.0, location=(0, 0, 0), mat=None, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=location,
                                         segments=32, ring_count=16)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    if mat is not None:
        obj.data.materials.append(mat)
    return obj

def lathe(name, profile, segments=64, mat=None):
    """profile: list of (x, radius). Axis along X. Returns object."""
    verts = []
    for (x, r) in profile:
        for i in range(segments):
            t = 2.0 * math.pi * i / segments
            verts.append((x, r * math.cos(t), r * math.sin(t)))
    faces = []
    n = len(profile)
    for i in range(n - 1):
        for j in range(segments):
            j2 = (j + 1) % segments
            a = i * segments + j
            b = i * segments + j2
            c = (i + 1) * segments + j2
            d = (i + 1) * segments + j
            faces.append((a, b, c, d))
    # caps (nose ring 0 and tail ring n-1) as ngon faces
    nose_ring = tuple(range(0, segments))
    tail_ring = tuple(range((n - 1) * segments, n * segments))
    faces.append(nose_ring)
    faces.append(tail_ring)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = new_mesh(name)
    obj.data = mesh
    if mat is not None:
        obj.data.materials.append(mat)
    return obj

def hull_radius(x):
    profile = HULL_PROFILE
    if x >= profile[0][0]:
        return profile[0][1]
    if x <= profile[-1][0]:
        return profile[-1][1]
    for i in range(len(profile) - 1):
        x0, r0 = profile[i]
        x1, r1 = profile[i + 1]
        if x0 >= x >= x1 or x0 <= x <= x1:
            t = (x - x1) / (x0 - x1) if x0 != x1 else 0.0
            return r1 + (r0 - r1) * t
    return 2.2

def look_rotation(pos, target):
    d = mathutils.Vector(target) - mathutils.Vector(pos)
    d.normalize()
    q = d.to_track_quat('-Z', 'Y')
    return q.to_euler()

def add_light(name, ltype, energy, location, color=(1.0, 1.0, 1.0), radius=None,
              cast_shadows=False):
    ldata = bpy.data.lights.new(name, ltype)
    ldata.energy = energy
    ldata.color = color
    ldata.use_shadow = cast_shadows
    if radius is not None:
        try:
            ldata.shadow_soft_size = radius
        except Exception:
            pass
    obj = bpy.data.objects.new(name, ldata)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    return obj

def add_camera(name, location, target=None, fov=50.0):
    cdata = bpy.data.cameras.new(name)
    cdata.type = 'PERSP'
    cdata.sensor_width = 36.0  # ~full-frame
    cdata.lens = cdata.sensor_width / (2.0 * math.tan(math.radians(fov / 2.0)))
    obj = bpy.data.objects.new(name, cdata)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    if target is not None:
        obj.rotation_euler = look_rotation(location, target)
    return obj

# ---------------------------------------------------------------- world/light
world_color = (0.010, 0.016, 0.030, 1.0)
world = bpy.data.worlds.new('Space')
scene.world = world
world.use_nodes = True
wnodes = world.node_tree.nodes
bg = wnodes.get('Background')
if bg is not None:
    bg.inputs['Color'].default_value = world_color
    bg.inputs['Strength'].default_value = 1.6

sun = add_light('Sun', 'SUN', 4.2, (28.0, -24.0, 22.0), color=(1.0, 0.96, 0.88),
               cast_shadows=True)
sun.rotation_euler = look_rotation(sun.location, (0, 0, 0))

rim = add_light('Rim', 'SUN', 1.6, (-26.0, 18.0, 8.0), color=(0.55, 0.75, 1.0),
                cast_shadows=False)
rim.rotation_euler = look_rotation(rim.location, (0, 0, 0))

fill_light = add_light('AmbientFill', 'AREA', 1.1, (0.0, 0.0, 6.0), color=(0.9, 0.95, 1.0))
engine_light = add_light('EngineGlow', 'POINT', 26.0, (-13.6, 0.0, 0.0),
                         color=(1.0, 0.55, 0.25))

# ---------------------------------------------------------------- hull
HULL_PROFILE = [
    (11.0, 0.03),
    (10.3, 0.50),
    (9.3, 0.98),
    (8.1, 1.42),
    (6.6, 1.88),
    (5.2, 2.12),
    (2.5, 2.28),
    (0.0, 2.30),
    (-3.5, 2.30),
    (-6.5, 2.18),
    (-8.6, 1.88),
    (-9.9, 1.50),
    (-10.9, 1.18),
]

hull = lathe('Rumpf', HULL_PROFILE, segments=72, mat=hull_mat)

# backbone rings (panel banding)
for (x, r) in [(5.0, None), (0.0, None), (-4.8, None)]:
    rr = hull_radius(x) + 0.045
    add_primitive_cyl(f'Ring_{x}', radius=rr, depth=0.22, location=(x, 0, 0),
                      rotation=(0, math.pi / 2, 0), mat=stripe_mat, vertices=48)

# dorsal keel (vertical fin)
fin = add_primitive_box('Dorsal_Keel', size=(6.0, 0.16, 1.5), location=(-1.5, 0.0, 2.72),
                        rotation=(0.0, 0.10, 0.0), mat=wing_mat, bevel=0.07)
fin_tip = add_primitive_box('Keel_Tip', size=(1.5, 0.12, 0.8), location=(-4.15, 0.0, 3.08),
                            rotation=(0.0, 0.10, 0.0), mat=stripe_mat, bevel=0.05)
# keel stripe under
keel = add_primitive_box('Ventral_Keel', size=(7.5, 0.18, 0.75), location=(-2.0, 0.0, -2.45),
                         rotation=(0.0, -0.05, 0.0), mat=wing_mat, bevel=0.07)

# ---------------------------------------------------------------- wings
for side in (1, -1):
    wing = add_primitive_box(f'Wing_{side}', size=(4.8, 5.4, 0.20),
                             location=(-1.2, side * 3.35, -0.25),
                             rotation=(side * 0.12, 0.0, 0.0), mat=wing_mat, bevel=0.06)
    tip = add_primitive_box(f'WingTip_{side}', size=(1.7, 0.9, 0.16),
                            location=(-2.15, side * 6.15, -0.55),
                            rotation=(side * 0.12, 0.0, 0.0), mat=stripe_mat, bevel=0.05)
    nav = add_primitive_sphere(f'NavLight_{side}', radius=0.14,
                               location=(-2.15, side * 6.15, -0.62), mat=None)
    nav.data.materials.append(window_mat if side > 0 else accent_mat)
    # wing root detail
    root = add_primitive_box(f'WingRoot_{side}', size=(2.6, 1.1, 0.55),
                             location=(-1.6, side * 1.55, -0.30), mat=panel_mat, bevel=0.08)

# ---------------------------------------------------------------- BRUKE (dome)
dome = add_primitive_sphere('Brücke', radius=1.0, location=(7.0, 0.0, 2.02),
                             scale=(2.0, 1.28, 0.95), mat=glass_mat)
visor = add_primitive_box('Visor', size=(1.55, 1.30, 0.34), location=(7.95, 0.0, 2.30),
                          rotation=(0.0, -0.30, 0.0), mat=window_mat, bevel=0.06)
sensor = add_primitive_cyl('SensorMast', radius=0.05, depth=1.35,
                           location=(10.9, 0.0, 0.16), rotation=(0, math.pi / 2, 0),
                           mat=dark_mat, vertices=12)
tip_spike = add_primitive_sphere('SensorTip', radius=0.14, location=(11.6, 0.0, 0.16),
                                 mat=window_mat)

# window band (emissive strip on forward hull)
band_emi = add_primitive_box('FensterBand', size=(2.1, 0.16, 0.16), location=(7.55, 1.05, 1.05),
                             rotation=(math.radians(-33), 0.0, 0.0), mat=window_mat)
band_emi2 = add_primitive_box('FensterBand2', size=(2.1, 0.16, 0.16), location=(7.55, -1.05, 1.05),
                              rotation=(math.radians(33), 0.0, 0.0), mat=window_mat)
# tail window ring
tail_band = add_primitive_cyl('TailBand', radius=1.32, depth=0.12, location=(-9.55, 0, 0),
                              rotation=(0, math.pi / 2, 0), mat=window_mat, vertices=48)

# ---------------------------------------------------------------- ANTRIEB
engine_block = add_primitive_cyl('Antriebsblock', radius=1.52, depth=1.7,
                                 location=(-10.6, 0, 0), rotation=(0, math.pi / 2, 0),
                                 mat=dark_mat, vertices=48)
engine_ring = add_primitive_cyl('AntriebRing', radius=1.62, depth=0.35,
                                 location=(-10.9, 0, 0), rotation=(0, math.pi / 2, 0),
                                 mat=engine_mat, vertices=48)
for j, yy in enumerate((-0.78, 0.0, 0.78)):
    nozzle = add_primitive_cyl(f'Nozzle_{j}', radius=0.56, depth=1.45,
                               location=(-11.95, yy, 0.0), rotation=(0, math.pi / 2, 0),
                               mat=engine_mat, vertices=32, radius2=0.34)
    glow = add_primitive_cyl(f'NozzleGlow_{j}', radius=0.30, depth=0.14,
                             location=(-12.62, yy, 0.0), rotation=(0, math.pi / 2, 0),
                             mat=noz_mat, vertices=32)

# greebles (exterior detail)
def place_on_hull(name, x, phi, size, mat, seed):
    r = hull_radius(x) + 0.02
    pos = (x, r * math.cos(phi), r * math.sin(phi))
    rot = (phi - math.pi / 2, 0.0, 0.0)
    return add_primitive_box(name, size=size, location=pos, rotation=rot, mat=mat, bevel=0.02)

r0 = random.Random(SEED)
for i in range(22):
    x = r0.uniform(-7.5, 7.5)
    phi = r0.uniform(0, 2 * math.pi)
    sx = r0.uniform(0.25, 0.75)
    sy = r0.uniform(0.12, 0.30)
    sz = r0.uniform(0.10, 0.24)
    m = (dark_mat if i % 3 else panel_mat)
    place_on_hull(f'Greeble_{i}', x, phi, (sx, sy, sz), m, SEED)
# dorsal vent grille
for i in range(3):
    vent = add_primitive_box(f'DorsalVent_{i}', size=(0.22, 0.55, 0.12),
                             location=(2.0 - i * 0.75, 0.0, hull_radius(2.0 - i * 0.75) + 0.03),
                             rotation=(0.0, 0.0, 0.0), mat=dark_mat, bevel=0.02)

# ---------------------------------------------------------------- stars
def star_mesh():
    verts, faces = [], []
    rng = random.Random(SEED + 7)
    for i in range(420):
        # random point on shell
        u = rng.uniform(0, 1)
        v = rng.uniform(0, 1)
        theta = 2 * math.pi * u
        phi = math.acos(2 * v - 1)
        rad = rng.uniform(70, 120)
        px = rad * math.sin(phi) * math.cos(theta)
        py = rad * math.sin(phi) * math.sin(theta)
        pz = rad * math.cos(phi)
        r = rng.uniform(0.10, 0.34)
        # small octahedron
        base = len(verts)
        verts.append((px, py, pz + r))
        verts.append((px, py, pz - r))
        verts.append((px + r * 0.7, py, pz))
        verts.append((px - r * 0.7, py, pz))
        verts.append((px, py + r * 0.7, pz))
        verts.append((px, py - r * 0.7, pz))
        faces.append((base + 0, base + 2, base + 4))
        faces.append((base + 0, base + 4, base + 5))
        faces.append((base + 0, base + 5, base + 3))
        faces.append((base + 0, base + 3, base + 2))
        faces.append((base + 1, base + 2, base + 4))
        faces.append((base + 1, base + 4, base + 5))
        faces.append((base + 1, base + 5, base + 3))
        faces.append((base + 1, base + 3, base + 2))
    mesh = bpy.data.meshes.new('Stars')
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    return mesh

stars = new_mesh('Stars')
stars.data = star_mesh()
stars.data.materials.append(star_mat)

# ---------------------------------------------------------------- INTERIOR
# floor
floor = add_primitive_box('Innerrundenvloer', size=(19.0, 2.36, 0.08), location=(-0.6, 0, -0.86),
                          mat=floor_mat)
strip_l = add_primitive_box('FloorStripL', size=(19.0, 0.09, 0.03), location=(-0.6, -1.05, -0.80),
                            mat=lightstrip_mat)
strip_r = add_primitive_box('FloorStripR', size=(19.0, 0.09, 0.03), location=(-0.6, 1.05, -0.80),
                            mat=lightstrip_mat)

# side walls
wall_l = add_primitive_box('WallL', size=(19.0, 0.14, 2.15), location=(-0.6, -1.34, 0.26),
                           mat=wall_mat)
wall_r = add_primitive_box('WallR', size=(19.0, 0.14, 2.15), location=(-0.6, 1.34, 0.26),
                           mat=wall_mat)

# ceiling light strips
for x in (-7.5, -5.0, -2.5, 0.0, 2.5, 4.7):
    strip = add_primitive_box(f'CeilStrip_{x}', size=(1.3, 0.2, 0.07), location=(x, 0, 1.52),
                              mat=lightstrip_mat)

# pipes along ceiling
pipe1 = add_primitive_cyl('Pipe1', radius=0.08, depth=12.5, location=(-2.2, -0.62, 1.34),
                          rotation=(0, math.pi / 2, 0), mat=pipe_mat, vertices=16)
pipe2 = add_primitive_cyl('Pipe2', radius=0.08, depth=12.5, location=(-2.2, 0.62, 1.34),
                          rotation=(0, math.pi / 2, 0), mat=pipe_mat, vertices=16)
pipe_wire = add_primitive_cyl('PipeWire', radius=0.05, depth=12.5, location=(-2.2, 0.0, 1.43),
                              rotation=(0, math.pi / 2, 0), mat=warn_mat, vertices=12)

# doors in gang (side walls)
for x in (2.1, 0.2, -1.7):
    for side in (1, -1):
        door = add_primitive_box(f'Door_{x}_{side}', size=(0.95, 0.05, 1.45),
                                 location=(x, side * 1.30, -0.02), mat=door_mat, bevel=0.02)
        gasket = add_primitive_box(f'DoorLine_{x}_{side}', size=(0.95, 0.03, 0.05),
                                   location=(x, side * 1.285, 0.72), mat=lightstrip_mat)
        small = add_primitive_box(f'DoorDot_{x}_{side}', size=(0.10, 0.04, 0.10),
                                  location=(x + 0.32, side * 1.29, 0.05), mat=warn_mat)

# partition frames with doorway
for (fx, fname) in ((3.8, 'PartitionBe_Cockpit'), (-4.6, 'PartitionBe_Maschinen')):
    f_left = add_primitive_box(f'{fname}_L', size=(0.18, 0.16, 2.1),
                               location=(fx, -1.26, 0.30), mat=wall2_mat, bevel=0.03)
    f_right = add_primitive_box(f'{fname}_R', size=(0.18, 0.16, 2.1),
                                location=(fx, 1.26, 0.30), mat=wall2_mat, bevel=0.03)
    f_top = add_primitive_box(f'{fname}_T', size=(0.18, 2.66, 0.28),
                              location=(fx, 0.0, 0.68), mat=wall2_mat, bevel=0.03)
    f_glow = add_primitive_box(f'{fname}_Glow', size=(0.20, 1.55, 0.05),
                               location=(fx, 0.0, 0.545), mat=lightstrip_mat)

# ---- cockpit console
deck_pos = mathutils.Vector((7.0, 0.0, 0.02))
deck_rot_z_rad = math.radians(-70.0)
deck_euler = (0.0, deck_rot_z_rad, 0.0)
deck_normal = deck_pos.copy() + mathutils.Vector((math.sin(deck_rot_z_rad),
                                                  0.0, math.cos(deck_rot_z_rad))) * 0.0
deck = add_primitive_box('CockpitDeck', size=(1.15, 2.05, 0.95), location=deck_pos,
                         rotation=deck_euler, mat=wall_mat, bevel=0.05)
# screen faces: big center + two side indicators
normal = mathutils.Vector((math.sin(deck_rot_z_rad), 0.0, math.cos(deck_rot_z_rad)))
xdir = mathutils.Vector((math.cos(deck_rot_z_rad), 0.0, -math.sin(deck_rot_z_rad)))
big_scr = add_primitive_box('BigScreen', size=(0.62, 1.48, 0.045),
                             location=deck_pos + normal * 0.08, rotation=deck_euler,
                             mat=screen_mat)
scr_l = add_primitive_box('ScreenLeft', size=(0.38, 0.42, 0.045),
                          location=deck_pos + xdir * 0.62 + mathutils.Vector((0, -0.68, 0)) + normal * 0.08,
                          rotation=deck_euler, mat=screen2_mat)
scr_r = add_primitive_box('ScreenRight', size=(0.38, 0.42, 0.045),
                          location=deck_pos + xdir * 0.62 + mathutils.Vector((0, 0.68, 0)) + normal * 0.08,
                          rotation=deck_euler, mat=screen_mat)
# caution strip on floor
strip_console = add_primitive_box('ConsoleStrip', size=(0.7, 0.10, 0.03),
                                  location=(6.45, 0.0, -0.79), mat=warn_mat)

# pilot (stylized)
seat = add_primitive_box('Seat', size=(0.75, 0.85, 0.16), location=(5.6, 0.0, -0.55),
                         mat=seat_mat, bevel=0.05)
back = add_primitive_box('SeatBack', size=(0.55, 0.72, 0.85), location=(5.15, 0.0, -0.10),
                         rotation=(0.0, math.radians(-12), 0.0), mat=seat_mat, bevel=0.05)
torso = add_primitive_cyl('Torso', radius=0.27, depth=0.72, location=(5.62, 0.0, -0.18),
                          rotation=(0.0, math.radians(-8), 0.0), mat=pilot_mat, vertices=20)
head = add_primitive_sphere('PilotHelmet', radius=0.23, location=(5.52, 0.0, 0.46), mat=helmet_mat)
arm_l = add_primitive_cyl('ArmL', radius=0.09, depth=0.55, location=(5.95, -0.42, -0.10),
                          rotation=(math.radians(55), math.radians(-30), 0.0), mat=pilot_mat, vertices=12)
arm_r = add_primitive_cyl('ArmR', radius=0.09, depth=0.55, location=(5.95, 0.42, -0.10),
                          rotation=(math.radians(-55), math.radians(-30), 0.0), mat=pilot_mat, vertices=12)

# ---- maschinenraum
back_panel = add_primitive_box('MaschinenBackPanel', size=(0.16, 2.5, 2.2),
                               location=(-9.72, 0.0, 0.18), mat=dark_mat, bevel=0.04)
warn_strip = add_primitive_box('WarnStrip', size=(0.05, 1.8, 0.10), location=(-9.62, 0.0, 0.98),
                               mat=warn_mat)
core_outer = add_primitive_cyl('CoreOuter', radius=0.55, depth=1.95, location=(-9.1, 0.0, 0.20),
                                rotation=(0.0, 0.0, 0.0), mat=engine_mat, vertices=32)
core_glow = add_primitive_cyl('CoreGlow', radius=0.36, depth=2.10, location=(-9.1, 0.0, 0.20),
                               rotation=(0.0, 0.0, 0.0), mat=core_mat, vertices=24)
ring_top = add_primitive_cyl('CoreRingTop', radius=0.68, depth=0.15, location=(-9.1, 0.0, 0.85),
                             rotation=(0.0, 0.0, 0.0), mat=pipe_mat, vertices=32)
ring_bot = add_primitive_cyl('CoreRingBot', radius=0.68, depth=0.15, location=(-9.1, 0.0, -0.45),
                             rotation=(0.0, 0.0, 0.0), mat=pipe_mat, vertices=32)
for yy in (-0.55, 0.55):
    pipe = add_primitive_cyl(f'EnginePipe_{yy}', radius=0.075, depth=3.6,
                             location=(-7.25, yy, 0.72), rotation=(0, math.pi / 2, 0),
                             mat=pipe_mat, vertices=12)
    bracket = add_primitive_box(f'EngineBracket_{yy}', size=(0.9, 0.10, 0.10),
                                location=(-6.1, yy, 0.62), mat=engine_mat)

for yy in (-1.02, 1.02):
    tank = add_primitive_cyl(f'Tank_{yy}', radius=0.33, depth=1.30, location=(-6.6, yy, 0.0),
                              mat=tank_mat, vertices=24)
    cap_t = add_primitive_sphere(f'TankCapT_{yy}', radius=0.33, location=(-6.6, yy, 0.65), mat=tank_mat)
    cap_b = add_primitive_sphere(f'TankCapB_{yy}', radius=0.33, location=(-6.6, yy, -0.65), mat=tank_mat)
    stripe = add_primitive_cyl(f'TankStripe_{yy}', radius=0.345, depth=0.12,
                               location=(-6.6, yy, 0.0), mat=warn_mat, vertices=24)

# ---------------------------------------------------------------- interior lights
in_cockpit = add_light('CockpitLight', 'POINT', 120.0, (5.9, 0.0, 1.05), color=(1.0, 0.94, 0.84))
in_gang1 = add_light('GangLight1', 'POINT', 150.0, (2.0, 0.0, 1.05), color=(1.0, 0.92, 0.80))
in_gang2 = add_light('GangLight2', 'POINT', 150.0, (-2.5, 0.0, 1.05), color=(1.0, 0.92, 0.80))
in_engine = add_light('EngineLight', 'POINT', 150.0, (-8.2, 0.0, 0.7), color=(0.62, 0.90, 1.0))

# store objects list of everything for reference
ALL_OBJECTS = [o for o in bpy.data.objects]

# ---------------------------------------------------------------- cameras
cam_aussen1 = add_camera('Aussen_1', (21.0, -13.5, 7.0), target=(2.0, 0.0, 0.2), fov=48.0)
cam_aussen2 = add_camera('Aussen_2', (17.0, 15.5, -6.5), target=(0.0, 0.0, 0.4), fov=55.0)
cam_aussen3 = add_camera('Aussen_3', (-20.5, 11.5, 5.5), target=(-1.5, 0.0, 0.3), fov=58.0)
cam_innen1 = add_camera('Innen_1', (2.6, 0.0, 0.30), target=(9.6, 0.0, -0.10), fov=62.0)
cam_innen2 = add_camera('Innen_2', (0.5, 0.0, 0.40), target=(-9.5, 0.0, 0.05), fov=60.0)
cat = cam_innen2  # alias

flight_path = [
    (1,   (-6.7, 0.00, 0.12), (-9.4, 0.00, 0.25)),
    (45,  (-5.4, 0.20, 0.12), (-1.0, 0.15, 0.00)),
    (85,  (-2.4, -0.20, 0.10), (6.0, 0.10, 0.05)),
    (125, (0.9, 0.20, 0.12), (8.6, 0.05, 0.05)),
    (165, (3.3, 0.10, 0.12), (9.4, 0.00, 0.10)),
    (205, (5.6, -0.15, 0.14), (10.4, 0.10, 0.30)),
    (240, (7.1, 0.00, 0.14), (11.6, 0.00, 0.10)),
]
flight = add_camera('Fahrt', flight_path[0][1], target=None, fov=70.0)
for frame, pos, look in flight_path:
    flight.location = pos
    flight.rotation_euler = look_rotation(pos, look)
    flight.keyframe_insert(data_path='location', frame=frame)
    flight.keyframe_insert(data_path='rotation_euler', frame=frame)
    # linear interpolation
    for layer in flight.animation_data.action.layers:
        for strip in layer.strips:
            for cb in strip.channelbags:
                for fc in cb.fcurves:
                    for kp in fc.keyframe_points:
                        kp.interpolation = 'LINEAR'

scene.camera = cam_aussen1

# ---------------------------------------------------------------- settings
scene.cycles.samples = 64
try:
    scene.cycles.use_denoising = True
except Exception:
    pass

cams = {
    'Aussen_1': cam_aussen1,
    'Aussen_2': cam_aussen2,
    'Aussen_3': cam_aussen3,
    'Innen_1': cam_innen1,
    'Innen_2': cam_innen2,
}

# ---------------------------------------------------------------- previews
previews = [
    ('Aussen_1', 1), ('Aussen_2', 1), ('Aussen_3', 1),
    ('Innen_1', 1), ('Innen_2', 1),
    ('Fahrt', 1), ('Fahrt', 120),
]
# hold low res + low samples for previews only
old_res = (scene.render.resolution_x, scene.render.resolution_y)
old_samples = scene.cycles.samples
scene.render.resolution_x = 960
scene.render.resolution_y = 540
scene.cycles.samples = 24

for name, frame in previews:
    cam = cams.get(name, flight)
    scene.camera = cam
    scene.frame_set(frame)
    scene.render.film_transparent = False
    out = os.path.join(PREVIEW_DIR, f'{name}_f{frame}.png')
    scene.render.filepath = out
    bpy.ops.render.render(write_still=True)
    print('rendered', out)

# restore final settings
scene.render.resolution_x, scene.render.resolution_y = old_res
scene.cycles.samples = old_samples
scene.frame_set(1)
scene.camera = cam_aussen1

# ---------------------------------------------------------------- save
bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
print('Saved', OUT_BLEND)
print('OBJECTS:', len(bpy.data.objects), 'MESHES:', len(bpy.data.meshes),
      'CAMERAS:', [c.name for c in bpy.data.cameras])
