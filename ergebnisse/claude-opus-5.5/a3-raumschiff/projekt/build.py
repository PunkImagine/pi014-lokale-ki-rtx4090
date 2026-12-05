# build.py - Vermessungskreuzer "KR-4 Kranich" (eigener Entwurf)
# Baut die komplette Szene von leer an und speichert schiff.blend.
# Koordinaten: Bug zeigt nach +X, oben ist +Z, Einheiten in Metern.
import bpy
import bmesh
import math
import os
from mathutils import Vector, Matrix, Euler

R = math.radians
PI = math.pi

# ------------------------------------------------------------------ Reset
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = "Kranich"

if os.path.isdir("/projekt"):
    OUT_DIR = "/projekt"
else:
    OUT_DIR = os.path.dirname(os.path.abspath(__file__))


def new_coll(name, parent=None):
    c = bpy.data.collections.new(name)
    (parent or scene.collection).children.link(c)
    return c


C_RUMPF = new_coll("Aussen_Rumpf")
C_ANTRIEB = new_coll("Aussen_Antrieb")
C_BRUECKE = new_coll("Aussen_Bruecke")
C_DETAIL = new_coll("Aussen_Details")
C_INNEN = new_coll("Innenraum")
C_LICHT_A = new_coll("Licht_Aussen")
C_LICHT_I = new_coll("Licht_Innen")
C_KAM = new_coll("Kameras")
C_UMG = new_coll("Umgebung")

# ------------------------------------------------------------------ Materialien


def sv(node, key, val):
    if key in node.inputs:
        node.inputs[key].default_value = val


def mat_base(name):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    return m, nt, out


def math_node(N, op, a=None, b=None, c=None):
    n = N.new("ShaderNodeMath")
    n.operation = op
    for i, v in enumerate((a, b, c)):
        if v is not None:
            n.inputs[i].default_value = v
    return n


def mat_principled(name, col, metal=0.0, rough=0.5, emis=None, es=0.0, coat=0.0):
    m, nt, out = mat_base(name)
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    sv(b, "Base Color", (*col, 1.0))
    sv(b, "Metallic", metal)
    sv(b, "Roughness", rough)
    if coat:
        sv(b, "Coat Weight", coat)
    if emis:
        sv(b, "Emission Color", (*emis, 1.0))
        sv(b, "Emission Strength", es)
    nt.links.new(b.outputs[0], out.inputs["Surface"])
    m.diffuse_color = (*col, 1.0)
    return m


def mat_emit(name, col, strength):
    m, nt, out = mat_base(name)
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*col, 1.0)
    e.inputs["Strength"].default_value = strength
    nt.links.new(e.outputs[0], out.inputs["Surface"])
    m.diffuse_color = (*col, 1.0)
    return m


def mat_panel(name, col_a, col_b, size=(2.4, 1.6, 1.1), line_w=0.03, metal=0.25, rough=0.42,
              line_dark=0.3, bump=0.35, col_c=None, dark_share=0.2):
    """Paneel-Material: versetztes Plattenraster (Fugen nur quer zur FlÃ¤chennormalen)."""
    m, nt, out = mat_base(name)
    N, L = nt.nodes, nt.links
    tc = N.new("ShaderNodeTexCoord")
    inv = N.new("ShaderNodeVectorMath")
    inv.operation = "MULTIPLY"
    inv.inputs[1].default_value = (1.0 / size[0], 1.0 / size[1], 1.0 / size[2])
    L.new(tc.outputs["Object"], inv.inputs[0])
    sp = N.new("ShaderNodeSeparateXYZ")
    L.new(inv.outputs[0], sp.inputs[0])
    fz = math_node(N, "FLOOR")
    L.new(sp.outputs["Z"], fz.inputs[0])
    stx = math_node(N, "MULTIPLY_ADD", None, 0.5)
    L.new(fz.outputs[0], stx.inputs[0])
    L.new(sp.outputs["X"], stx.inputs[2])
    cb = N.new("ShaderNodeCombineXYZ")
    L.new(stx.outputs[0], cb.inputs["X"])
    L.new(sp.outputs["Y"], cb.inputs["Y"])
    L.new(sp.outputs["Z"], cb.inputs["Z"])
    fr = N.new("ShaderNodeVectorMath")
    fr.operation = "FRACTION"
    L.new(cb.outputs[0], fr.inputs[0])
    fl = N.new("ShaderNodeVectorMath")
    fl.operation = "FLOOR"
    L.new(cb.outputs[0], fl.inputs[0])
    sx = N.new("ShaderNodeSeparateXYZ")
    L.new(fr.outputs[0], sx.inputs[0])
    nabs = N.new("ShaderNodeVectorMath")
    nabs.operation = "ABSOLUTE"
    L.new(tc.outputs["Normal"], nabs.inputs[0])
    sn = N.new("ShaderNodeSeparateXYZ")
    L.new(nabs.outputs[0], sn.inputs[0])
    acc = None
    for i, ax in enumerate("XYZ"):
        lt = math_node(N, "LESS_THAN", None, line_w / size[i])
        L.new(sx.outputs[ax], lt.inputs[0])
        nw = math_node(N, "LESS_THAN", None, 0.8)
        L.new(sn.outputs[ax], nw.inputs[0])
        mm = math_node(N, "MULTIPLY")
        L.new(lt.outputs[0], mm.inputs[0])
        L.new(nw.outputs[0], mm.inputs[1])
        if acc is None:
            acc = mm
        else:
            mx = math_node(N, "MAXIMUM")
            L.new(acc.outputs[0], mx.inputs[0])
            L.new(mm.outputs[0], mx.inputs[1])
            acc = mx
    line = acc
    wn = N.new("ShaderNodeTexWhiteNoise")
    L.new(fl.outputs[0], wn.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.interpolation = "CONSTANT"
    cr.elements[0].color = (*col_a, 1.0)
    cr.elements[1].position = dark_share
    cr.elements[1].color = (*col_b, 1.0)
    if col_c:
        e = cr.elements.new(0.75)
        e.color = (*col_c, 1.0)
    L.new(wn.outputs["Value"], ramp.inputs["Fac"])
    fac = math_node(N, "MULTIPLY_ADD", None, line_dark - 1.0, 1.0)
    L.new(line.outputs[0], fac.inputs[0])
    sc = N.new("ShaderNodeVectorMath")
    sc.operation = "SCALE"
    L.new(ramp.outputs["Color"], sc.inputs[0])
    L.new(fac.outputs[0], sc.inputs["Scale"])
    b = N.new("ShaderNodeBsdfPrincipled")
    L.new(sc.outputs["Vector"], b.inputs["Base Color"])
    sv(b, "Metallic", metal)
    rr = math_node(N, "MULTIPLY_ADD", None, 0.3, rough)
    L.new(line.outputs[0], rr.inputs[0])
    L.new(rr.outputs[0], b.inputs["Roughness"])
    bp = N.new("ShaderNodeBump")
    sv(bp, "Strength", bump)
    sv(bp, "Distance", 0.02)
    L.new(fac.outputs[0], bp.inputs["Height"])
    L.new(bp.outputs["Normal"], b.inputs["Normal"])
    L.new(b.outputs[0], out.inputs["Surface"])
    m.diffuse_color = (*col_b, 1.0)
    return m


def mat_warn(name):
    """Gelb-schwarze Warnstreifen (Schleusen, Gefahrenbereiche)."""
    m, nt, out = mat_base(name)
    N, L = nt.nodes, nt.links
    tc = N.new("ShaderNodeTexCoord")
    w = N.new("ShaderNodeTexWave")
    w.wave_type = "BANDS"
    w.bands_direction = "DIAGONAL"
    sv(w, "Scale", 2.2)
    sv(w, "Distortion", 0.0)
    L.new(tc.outputs["Object"], w.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    el = ramp.color_ramp.elements
    el[0].color = (0.02, 0.02, 0.02, 1)
    el[1].position = 0.5
    el[1].color = (0.95, 0.62, 0.02, 1)
    L.new(w.outputs["Fac"], ramp.inputs["Fac"])
    b = N.new("ShaderNodeBsdfPrincipled")
    L.new(ramp.outputs["Color"], b.inputs["Base Color"])
    sv(b, "Roughness", 0.5)
    L.new(b.outputs[0], out.inputs["Surface"])
    m.diffuse_color = (0.9, 0.6, 0.05, 1)
    return m


def mat_screen(name, c_dark, c_bright, strength=3.0, scale=28.0):
    """Leuchtender Bildschirm: DatenblÃ¶cke (regelmÃ¤ÃŸiges Voronoi-Raster) + Zeilen."""
    m, nt, out = mat_base(name)
    N, L = nt.nodes, nt.links
    tc = N.new("ShaderNodeTexCoord")
    v = N.new("ShaderNodeTexVoronoi")
    v.distance = "CHEBYCHEV"
    v.feature = "F1"
    sv(v, "Scale", scale * 0.3)
    sv(v, "Randomness", 0.0)
    L.new(tc.outputs["Object"], v.inputs["Vector"])
    sep = N.new("ShaderNodeSeparateColor")
    L.new(v.outputs["Color"], sep.inputs["Color"])
    cell = math_node(N, "MULTIPLY_ADD", None, 0.8, 0.2)
    L.new(sep.outputs[0], cell.inputs[0])
    gap = math_node(N, "LESS_THAN", None, 0.42)
    L.new(v.outputs["Distance"], gap.inputs[0])
    w = N.new("ShaderNodeTexWave")
    w.wave_type = "BANDS"
    w.bands_direction = "Z"
    sv(w, "Scale", scale)
    sv(w, "Distortion", 0.0)
    L.new(tc.outputs["Object"], w.inputs["Vector"])
    ln = math_node(N, "GREATER_THAN", None, 0.45)
    L.new(w.outputs["Fac"], ln.inputs[0])
    lf = math_node(N, "MULTIPLY_ADD", None, 0.45, 0.55)
    L.new(ln.outputs[0], lf.inputs[0])
    m1 = math_node(N, "MULTIPLY")
    L.new(cell.outputs[0], m1.inputs[0])
    L.new(gap.outputs[0], m1.inputs[1])
    m2 = math_node(N, "MULTIPLY")
    L.new(m1.outputs[0], m2.inputs[0])
    L.new(lf.outputs[0], m2.inputs[1])
    ramp = N.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*c_dark, 1)
    ramp.color_ramp.elements[1].color = (*c_bright, 1)
    L.new(m2.outputs[0], ramp.inputs["Fac"])
    e = N.new("ShaderNodeEmission")
    L.new(ramp.outputs["Color"], e.inputs["Color"])
    e.inputs["Strength"].default_value = strength
    L.new(e.outputs[0], out.inputs["Surface"])
    m.diffuse_color = (*c_bright, 1)
    return m


def mat_spaceview(name):
    """Panorama-Sichtschirm im Cockpit: Planetenhorizont + Sterne (leuchtend)."""
    m, nt, out = mat_base(name)
    N, L = nt.nodes, nt.links
    tc = N.new("ShaderNodeTexCoord")
    sep = N.new("ShaderNodeSeparateXYZ")
    L.new(tc.outputs["Generated"], sep.inputs[0])
    ramp = N.new("ShaderNodeValToRGB")
    el = ramp.color_ramp.elements
    el[0].position = 0.0
    el[0].color = (0.25, 0.09, 0.03, 1)
    el[1].position = 0.30
    el[1].color = (0.55, 0.25, 0.08, 1)
    e2 = el.new(0.36)
    e2.color = (1.0, 0.7, 0.35, 1)
    e3 = el.new(0.42)
    e3.color = (0.05, 0.12, 0.3, 1)
    e4 = el.new(1.0)
    e4.color = (0.003, 0.006, 0.02, 1)
    L.new(sep.outputs["Z"], ramp.inputs["Fac"])
    vor = N.new("ShaderNodeTexVoronoi")
    sv(vor, "Scale", 45.0)
    L.new(tc.outputs["Generated"], vor.inputs["Vector"])
    mr = N.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.0
    mr.inputs["From Max"].default_value = 0.06
    mr.inputs["To Min"].default_value = 1.0
    mr.inputs["To Max"].default_value = 0.0
    L.new(vor.outputs["Distance"], mr.inputs["Value"])
    above = math_node(N, "GREATER_THAN", None, 0.45)
    L.new(sep.outputs["Z"], above.inputs[0])
    st = math_node(N, "MULTIPLY")
    L.new(mr.outputs["Result"], st.inputs[0])
    L.new(above.outputs[0], st.inputs[1])
    add = N.new("ShaderNodeVectorMath")
    add.operation = "ADD"
    L.new(ramp.outputs["Color"], add.inputs[0])
    L.new(st.outputs[0], add.inputs[1])
    e = N.new("ShaderNodeEmission")
    L.new(add.outputs["Vector"], e.inputs["Color"])
    e.inputs["Strength"].default_value = 2.0
    L.new(e.outputs[0], out.inputs["Surface"])
    m.diffuse_color = (0.1, 0.1, 0.2, 1)
    return m


def mat_planet(name):
    m, nt, out = mat_base(name)
    N, L = nt.nodes, nt.links
    tc = N.new("ShaderNodeTexCoord")
    w = N.new("ShaderNodeTexWave")
    w.wave_type = "BANDS"
    w.bands_direction = "Z"
    sv(w, "Scale", 0.006)
    sv(w, "Distortion", 7.0)
    sv(w, "Detail", 4.0)
    sv(w, "Detail Scale", 1.5)
    L.new(tc.outputs["Object"], w.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB")
    el = ramp.color_ramp.elements
    el[0].color = (0.35, 0.18, 0.09, 1)
    el[1].color = (0.85, 0.72, 0.55, 1)
    e2 = el.new(0.35)
    e2.color = (0.75, 0.42, 0.18, 1)
    e3 = el.new(0.6)
    e3.color = (0.55, 0.5, 0.45, 1)
    L.new(w.outputs["Fac"], ramp.inputs["Fac"])
    b = N.new("ShaderNodeBsdfPrincipled")
    L.new(ramp.outputs["Color"], b.inputs["Base Color"])
    sv(b, "Roughness", 0.9)
    L.new(b.outputs[0], out.inputs["Surface"])
    m.diffuse_color = (0.7, 0.5, 0.3, 1)
    return m


def mat_plume(name, col, strength):
    """Abgasfahne: Kante und Ende transparent, Kern leuchtend."""
    m, nt, out = mat_base(name)
    N, L = nt.nodes, nt.links
    tc = N.new("ShaderNodeTexCoord")
    sp = N.new("ShaderNodeSeparateXYZ")
    L.new(tc.outputs["Object"], sp.inputs[0])
    fade = N.new("ShaderNodeMapRange")
    fade.inputs["From Min"].default_value = -22.0
    fade.inputs["From Max"].default_value = -31.5
    fade.inputs["To Min"].default_value = 1.0
    fade.inputs["To Max"].default_value = 0.0
    L.new(sp.outputs["X"], fade.inputs["Value"])
    lw = N.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.35
    inv = math_node(N, "SUBTRACT", 1.0)
    L.new(lw.outputs["Facing"], inv.inputs[1])
    pw = math_node(N, "POWER", None, 3.0)
    L.new(inv.outputs[0], pw.inputs[0])
    f = math_node(N, "MULTIPLY")
    L.new(pw.outputs[0], f.inputs[0])
    L.new(fade.outputs["Result"], f.inputs[1])
    f2 = math_node(N, "MULTIPLY", None, 0.25)
    L.new(f.outputs[0], f2.inputs[0])
    tr = N.new("ShaderNodeBsdfTransparent")
    em = N.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*col, 1.0)
    em.inputs["Strength"].default_value = strength
    mix = N.new("ShaderNodeMixShader")
    L.new(f2.outputs[0], mix.inputs[0])
    L.new(tr.outputs[0], mix.inputs[1])
    L.new(em.outputs[0], mix.inputs[2])
    L.new(mix.outputs[0], out.inputs["Surface"])
    m.diffuse_color = (*col, 0.3)
    return m


def mat_core(name):
    """Reaktorkern: wandernde EnergiebÃ¤nder in Cyan."""
    m, nt, out = mat_base(name)
    N, L = nt.nodes, nt.links
    tc = N.new("ShaderNodeTexCoord")
    nz = N.new("ShaderNodeTexNoise")
    sv(nz, "Scale", 1.8)
    sv(nz, "Detail", 3.0)
    L.new(tc.outputs["Object"], nz.inputs["Vector"])
    w = N.new("ShaderNodeTexWave")
    w.wave_type = "BANDS"
    w.bands_direction = "Z"
    sv(w, "Scale", 1.2)
    sv(w, "Distortion", 4.0)
    L.new(tc.outputs["Object"], w.inputs["Vector"])
    mx = math_node(N, "MULTIPLY")
    L.new(nz.outputs["Fac"], mx.inputs[0])
    L.new(w.outputs["Fac"], mx.inputs[1])
    ramp = N.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.0, 0.25, 0.6, 1)
    ramp.color_ramp.elements[1].position = 0.55
    ramp.color_ramp.elements[1].color = (0.55, 0.95, 1.0, 1)
    L.new(mx.outputs[0], ramp.inputs["Fac"])
    e = N.new("ShaderNodeEmission")
    L.new(ramp.outputs["Color"], e.inputs["Color"])
    e.inputs["Strength"].default_value = 6.0
    L.new(e.outputs[0], out.inputs["Surface"])
    m.diffuse_color = (0.3, 0.8, 1.0, 1)
    return m


M = {}
M["huelle"] = mat_panel("Huelle_Paneele", (0.42, 0.44, 0.47), (0.70, 0.71, 0.72), (2.4, 1.6, 1.1),
                        col_c=(0.62, 0.63, 0.645), dark_share=0.18)
M["huelle_dunkel"] = mat_panel("Huelle_Dunkel", (0.12, 0.13, 0.15), (0.2, 0.21, 0.23), (1.2, 0.8, 0.6),
                               metal=0.5, rough=0.38, line_dark=0.5, dark_share=0.3)
M["huelle_mittel"] = mat_panel("Huelle_Mittel", (0.36, 0.37, 0.39), (0.5, 0.51, 0.53), (1.3, 0.9, 0.5),
                               metal=0.35, rough=0.4, line_dark=0.45, dark_share=0.25)
M["akzent"] = mat_principled("Akzent_Orange", (0.85, 0.28, 0.04), 0.1, 0.45, coat=0.3)
M["metall"] = mat_principled("Metall_Dunkel", (0.10, 0.105, 0.115), 0.85, 0.32)
M["metall_hell"] = mat_principled("Metall_Hell", (0.6, 0.6, 0.62), 0.9, 0.25)
M["kupfer"] = mat_principled("Leitung_Kupfer", (0.75, 0.38, 0.2), 1.0, 0.3)
M["leitung_blau"] = mat_principled("Leitung_Kuehlmittel", (0.08, 0.2, 0.45), 0.3, 0.35)
M["warn"] = mat_warn("Warnstreifen")
M["glas"] = mat_principled("Brueckenglas", (0.01, 0.02, 0.035), 0.0, 0.05,
                           emis=(0.35, 0.65, 1.0), es=0.8, coat=1.0)
M["glut"] = mat_emit("Triebwerk_Glut", (0.1, 0.45, 1.0), 3.5)
M["glut_kern"] = mat_emit("Triebwerk_Kern", (0.45, 0.85, 1.0), 7.0)
M["glut_ring"] = mat_emit("Triebwerk_Ring", (0.3, 0.75, 1.0), 4.0)
M["radiator"] = mat_emit("Radiator_Glut", (1.0, 0.25, 0.05), 2.5)
M["fenster"] = mat_emit("Bullauge_Licht", (1.0, 0.75, 0.45), 6.0)
M["pos_rot"] = mat_emit("Positionslicht_Rot", (1.0, 0.05, 0.02), 40.0)
M["pos_gruen"] = mat_emit("Positionslicht_Gruen", (0.05, 1.0, 0.2), 40.0)
M["pos_weiss"] = mat_emit("Positionslicht_Weiss", (1.0, 1.0, 1.0), 40.0)
M["scheinwerfer"] = mat_emit("Scheinwerfer", (1.0, 0.95, 0.85), 30.0)
# innen
M["wand"] = mat_panel("Innen_Wand", (0.30, 0.32, 0.35), (0.46, 0.48, 0.5), (1.2, 1.0, 0.8),
                      line_w=0.025, metal=0.15, rough=0.5, line_dark=0.3, bump=0.5,
                      col_c=(0.4, 0.42, 0.45), dark_share=0.15)
M["boden"] = mat_panel("Innen_Boden", (0.07, 0.075, 0.08), (0.12, 0.125, 0.13), (0.6, 0.6, 1.0),
                       line_w=0.02, metal=0.6, rough=0.45, line_dark=0.35, bump=0.6)
M["decke"] = mat_principled("Innen_Decke", (0.25, 0.26, 0.28), 0.2, 0.6)
M["rahmen"] = mat_principled("Innen_Rahmen", (0.16, 0.17, 0.19), 0.7, 0.35)
M["sitz"] = mat_principled("Sitzpolster", (0.12, 0.05, 0.03), 0.0, 0.7)
M["lichtleiste"] = mat_emit("Lichtleiste", (0.85, 0.93, 1.0), 12.0)
M["leitlicht"] = mat_emit("Leitlicht_Cyan", (0.1, 0.8, 1.0), 10.0)
M["leitlicht_orange"] = mat_emit("Leitlicht_Orange", (1.0, 0.45, 0.05), 10.0)
M["schirm_cyan"] = mat_screen("Bildschirm_Cyan", (0.0, 0.03, 0.05), (0.1, 0.75, 1.0), 2.0)
M["schirm_amber"] = mat_screen("Bildschirm_Amber", (0.03, 0.008, 0.0), (1.0, 0.4, 0.03), 1.6, 18.0)
M["kern"] = mat_core("Reaktorkern")
M["fahne"] = mat_plume("Abgasfahne", (0.15, 0.5, 1.0), 2.0)
try:
    M["fahne"].surface_render_method = "BLENDED"
except Exception:
    pass
M["duese"] = mat_principled("Duesenglocke", (0.045, 0.045, 0.05), 0.5, 0.6)
M["sicht"] = mat_spaceview("Panorama_Sicht")
M["planet"] = mat_planet("Planet_Gasriese")

# ------------------------------------------------------------------ Geometrie-Baukasten


class Bau:
    """Sammelt viele Bauteile in einem bmesh -> ein Objekt mit Material-Slots."""

    def __init__(self, name, col):
        self.name, self.col = name, col
        self.bm = bmesh.new()
        self.mats = []

    def mi(self, mat):
        if mat not in self.mats:
            self.mats.append(mat)
        return self.mats.index(mat)

    def geo(self, verts, faces, mat, matrix=None, smooth=None):
        idx = self.mi(mat)
        vs = []
        for v in verts:
            co = Vector(v)
            if matrix is not None:
                co = matrix @ co
            vs.append(self.bm.verts.new(co))
        for k, f in enumerate(faces):
            face = self.bm.faces.new([vs[i] for i in f])
            face.material_index = idx
            if smooth is True or (smooth and k in smooth):
                face.smooth = True

    def box(self, center, size, mat, rot=(0, 0, 0)):
        sx, sy, sz = size[0] / 2, size[1] / 2, size[2] / 2
        v = [(-sx, -sy, -sz), (sx, -sy, -sz), (sx, sy, -sz), (-sx, sy, -sz),
             (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz)]
        f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        M_ = Matrix.Translation(Vector(center)) @ Euler(rot).to_matrix().to_4x4()
        self.geo(v, f, mat, M_)

    def cyl(self, p1, p2, r1, r2, mat, seg=16, cap1=True, cap2=True, smooth=True):
        p1, p2 = Vector(p1), Vector(p2)
        ax = (p2 - p1).normalized()
        u = ax.orthogonal().normalized()
        w = ax.cross(u)
        verts = []
        for p, r in ((p1, r1), (p2, r2)):
            for i in range(seg):
                a = 2 * PI * i / seg
                verts.append(p + (u * math.cos(a) + w * math.sin(a)) * r)
        faces = []
        for i in range(seg):
            j = (i + 1) % seg
            faces.append((i, j, seg + j, seg + i))
        sm = set(range(seg)) if smooth else None
        if cap1:
            faces.append(tuple(reversed(range(seg))))
        if cap2:
            faces.append(tuple(range(seg, 2 * seg)))
        self.geo(verts, faces, mat, smooth=sm)

    def torus(self, center, R_, r, mat, seg=32, seg2=8, rot=(0, 0, 0)):
        verts, faces = [], []
        for i in range(seg):
            a = 2 * PI * i / seg
            for j in range(seg2):
                b = 2 * PI * j / seg2
                verts.append(((R_ + r * math.cos(b)) * math.cos(a),
                              (R_ + r * math.cos(b)) * math.sin(a), r * math.sin(b)))
        for i in range(seg):
            for j in range(seg2):
                i2, j2 = (i + 1) % seg, (j + 1) % seg2
                faces.append((i * seg2 + j, i2 * seg2 + j, i2 * seg2 + j2, i * seg2 + j2))
        M_ = Matrix.Translation(Vector(center)) @ Euler(rot).to_matrix().to_4x4()
        self.geo(verts, faces, mat, M_, smooth=True)

    def loft(self, sections, mat, cap=True, smooth=None):
        n = len(sections[0])
        verts = [v for s in sections for v in s]
        faces = []
        for i in range(len(sections) - 1):
            for j in range(n):
                j2 = (j + 1) % n
                faces.append((i * n + j, i * n + j2, (i + 1) * n + j2, (i + 1) * n + j))
        if cap:
            faces.append(tuple(reversed(range(n))))
            last = (len(sections) - 1) * n
            faces.append(tuple(range(last, last + n)))
        self.geo(verts, faces, mat, smooth=smooth)

    def slab(self, corners, th, mat):
        c = [Vector(p) for p in corners]
        nrm = (c[1] - c[0]).cross(c[2] - c[0]).normalized()
        verts = c + [p + nrm * th for p in c]
        faces = [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        self.geo(verts, faces, mat)

    def sphere(self, center, r, mat, us=48, vs=24):
        verts = [(0, 0, r)]
        for i in range(1, vs):
            th = PI * i / vs
            for j in range(us):
                ph = 2 * PI * j / us
                verts.append((r * math.sin(th) * math.cos(ph), r * math.sin(th) * math.sin(ph), r * math.cos(th)))
        verts.append((0, 0, -r))
        faces = []
        for j in range(us):
            faces.append((0, 1 + j, 1 + (j + 1) % us))
        for i in range(vs - 2):
            for j in range(us):
                a = 1 + i * us + j
                b = 1 + i * us + (j + 1) % us
                faces.append((a, a + us, b + us, b))
        last = len(verts) - 1
        base = 1 + (vs - 2) * us
        for j in range(us):
            faces.append((base + j, last, base + (j + 1) % us))
        self.geo(verts, faces, mat, Matrix.Translation(Vector(center)), smooth=True)

    def finish(self, bevel=0.0, shadow=True):
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces[:])
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        self.bm.free()
        for m in self.mats:
            me.materials.append(m)
        ob = bpy.data.objects.new(self.name, me)
        self.col.objects.link(ob)
        if bevel > 0:
            md = ob.modifiers.new("Fase", "BEVEL")
            md.width = bevel
            md.segments = 2
            md.limit_method = "ANGLE"
            md.angle_limit = R(30)
        if not shadow:
            try:
                ob.visible_shadow = False
            except Exception:
                pass
        return ob


# ------------------------------------------------------------------ Rumpf
# Stationen: (x, halbe Breite, Oberkante, Unterkante)
ST = [(24.0, 0.35, 0.35, -0.5), (20.5, 2.2, 1.2, -1.3), (16.0, 3.6, 2.0, -1.9),
      (11.0, 4.5, 2.4, -2.2), (4.0, 5.0, 2.6, -2.4), (-4.0, 5.6, 3.0, -2.6),
      (-12.0, 6.0, 3.3, -2.7), (-17.5, 6.0, 3.3, -2.7), (-20.0, 5.2, 2.8, -2.3)]


def hull_at(x):
    for i in range(len(ST) - 1):
        x0, w0, t0, b0 = ST[i]
        x1, w1, t1, b1 = ST[i + 1]
        if x1 <= x <= x0:
            f = (x0 - x) / (x0 - x1)
            return w0 + (w1 - w0) * f, t0 + (t1 - t0) * f, b0 + (b1 - b0) * f
    return ST[-1][1:] if x < ST[-1][0] else ST[0][1:]


def chamf(w, t, b):
    return min(1.2, 0.35 * (t - b)), min(1.2, 0.33 * (t - b))


def hull_section(x, w, t, b):
    ct, cb = chamf(w, t, b)
    ridge = 0.06 * (t - b)
    keel = 0.04 * (t - b)
    pts = [(0, t + ridge), (0.55 * w, t), (w, t - ct), (w, b + cb), (0.6 * w, b), (0, b - keel),
           (-0.6 * w, b), (-w, b + cb), (-w, t - ct), (-0.55 * w, t)]
    return [(x, y, z) for (y, z) in pts]


def side_ang(x):
    """Winkel der Seitenwand (Draufsicht) an Position x, fÃ¼r Anbauteile."""
    w1 = hull_at(x + 0.5)[0]
    w0 = hull_at(x - 0.5)[0]
    return math.atan2(w1 - w0, 1.0)


def top_z(x, y):
    w, t, b = hull_at(x)
    ridge = 0.06 * (t - b)
    return t + ridge * max(0.0, 1 - abs(y) / (0.55 * w))


def bottom_z(x, y):
    w, t, b = hull_at(x)
    keel = 0.04 * (t - b)
    return b - keel * max(0.0, 1 - abs(y) / (0.6 * w))


rumpf = Bau("Rumpf_Huelle", C_RUMPF)
rumpf.loft([hull_section(x, w, t, b) for (x, w, t, b) in ST], M["huelle"])
rumpf_ob = rumpf.finish(bevel=0.08)

# Anbauteile am Rumpf (Panzerplatten, Streifen, Luken, Leitungen ...)
rd = Bau("Rumpf_Anbauten", C_DETAIL)


def side_box(x0, x1, zc, h, depth, mat, s, out=0.0):
    """Quader flach an der senkrechten Seitenwand (s=+1 Backbord/+Y, s=-1 Steuerbord/-Y)."""
    xc = (x0 + x1) / 2
    w = hull_at(xc)[0]
    ang = side_ang(xc)
    L = (x1 - x0) / math.cos(ang)
    yc = s * (w + depth / 2 - 0.01 + out)
    rd.box((xc, yc, zc), (L, depth, h), mat, rot=(0, 0, -s * ang))


for s in (1, -1):
    # Panzerplatten im Triebwerksbereich (oberhalb FlÃ¼gelwurzel)
    for x0 in (-19.0, -16.2, -13.4, -10.6, -7.8, -5.0):
        side_box(x0, x0 + 2.6, 1.05, 1.0, 0.1, M["huelle_mittel"], s)
    # Orangefarbener Kennstreifen vorn
    side_box(11.2, 15.8, 0.55, 0.22, 0.06, M["akzent"], s)
    side_box(6.0, 10.8, 0.55, 0.22, 0.06, M["akzent"], s)
    # Bullaugen am Gang (zeigen bewohnten Innenraum)
    for x in (-3.5, -2.0, -0.5, 4.5, 6.0, 7.5):
        side_box(x - 0.2, x + 0.2, 0.15, 0.3, 0.05, M["fenster"], s)
        side_box(x - 0.3, x + 0.3, 0.15, 0.42, 0.035, M["metall"], s)
    # Luftschleuse (auÃŸen) mit Warnrahmen bei x=2 (passt zur InnentÃ¼r)
    side_box(0.9, 3.1, 0.0, 2.5, 0.06, M["warn"], s)
    side_box(1.2, 2.8, 0.0, 2.0, 0.12, M["huelle_dunkel"], s)
    side_box(1.85, 2.15, 0.45, 0.35, 0.15, M["fenster"], s)
    side_box(2.95, 3.05, 0.0, 0.5, 0.2, M["leitlicht_orange"], s)
    # Treibstoff-/KÃ¼hlleitungen entlang der Unterseite der Flanke
    for zc, r, mat in ((-1.05, 0.12, M["kupfer"]), (-1.32, 0.09, M["leitung_blau"])):
        pts = [-19.5, -17.5, -12.0, -4.0, 2.0]
        for a, b_ in zip(pts[:-1], pts[1:]):
            wa, wb = hull_at(a)[0], hull_at(b_)[0]
            ext = 0.0 if b_ < 2.0 else 0.0
            rd.cyl((a, s * (wa + 0.16), zc), (b_ + ext, s * (wb + 0.16), zc), r, r, mat, seg=10)
        for xc in (-18.0, -15.0, -12.0, -9.0, -6.0, -3.0, 0.0):
            side_box(xc - 0.12, xc + 0.12, zc, 0.32, 0.3, M["metall"], s)
    # RCS-SteuerdÃ¼senblÃ¶cke
    for (xc, zc) in ((17.0, 0.3), (-18.4, 1.7)):
        side_box(xc - 0.5, xc + 0.5, zc, 0.8, 0.35, M["huelle_dunkel"], s)
        w = hull_at(xc)[0]
        for dz in (-0.2, 0.2):
            rd.cyl((xc, s * (w + 0.3), zc + dz), (xc, s * (w + 0.55), zc + dz), 0.08, 0.13, M["metall"], seg=10, cap2=False)
    # Positionslichter am Bug (Backbord rot / Steuerbord grÃ¼n)
    side_box(19.3, 19.6, 0.0, 0.18, 0.12, M["pos_rot"] if s > 0 else M["pos_gruen"], s)

# Kennung als Text an Steuerbord (Kamera-Seite)
for s in (-1, 1):
    tcu = bpy.data.curves.new("Kennung_%s" % ("BB" if s > 0 else "SB"), type="FONT")
    tcu.body = "KR-4  KRANICH"
    tcu.size = 0.42
    tcu.extrude = 0.01
    tcu.align_x = "CENTER"
    tcu.materials.append(M["metall"])
    tob = bpy.data.objects.new(tcu.name, tcu)
    C_RUMPF.objects.link(tob)
    xc = 8.2
    w = hull_at(xc)[0]
    ang = side_ang(xc)
    tob.location = (xc, s * (w + 0.03), -0.75)
    tob.rotation_euler = (R(90), 0, (-s * ang) + (PI if s > 0 else 0.0))

# Oberseite: Wartungsluke, LÃ¼ftungsgitter, Sensorbuckel
for i, xc in enumerate((-18.0, -16.8, -15.6, -14.4)):
    for yc in (-2.6, 2.6):
        rd.box((xc, yc, top_z(xc, yc) + 0.08), (0.9, 1.8, 0.2), M["huelle_dunkel"])
        for k in range(5):
            rd.box((xc - 0.32 + k * 0.16, yc, top_z(xc, yc) + 0.2), (0.06, 1.6, 0.06), M["metall"])
rd.box((0.0, 0.0, top_z(0, 0) + 0.02), (2.2, 2.2, 0.12), M["warn"])
rd.box((0.0, 0.0, top_z(0, 0) + 0.06), (1.8, 1.8, 0.14), M["huelle_dunkel"])
for xc in (-6.0, -8.5):
    rd.cyl((xc, 0, top_z(xc, 0) - 0.1), (xc, 0, top_z(xc, 0) + 0.45), 0.7, 0.45, M["huelle_dunkel"], seg=20)
# Unterseite: Fahrwerksklappen, Frachtrampe, Scheinwerfer
for (xc, yc, lx, ly) in ((-14.0, 3.0, 2.6, 1.4), (-14.0, -3.0, 2.6, 1.4), (13.0, 0.0, 2.2, 1.2)):
    z = bottom_z(xc, yc)
    rd.box((xc, yc, z - 0.02), (lx + 0.25, ly + 0.25, 0.06), M["warn"])
    rd.box((xc, yc, z - 0.05), (lx, ly, 0.08), M["huelle_dunkel"])
z = bottom_z(1.0, 0)
rd.box((1.0, 0.0, z - 0.04), (6.0, 3.4, 0.1), M["huelle_dunkel"])
for yc in (-1.2, 1.2):
    rd.box((19.5, yc, bottom_z(19.5, yc) - 0.03), (0.5, 0.35, 0.1), M["scheinwerfer"])
# Bugsensor
rd.cyl((23.6, 0, -0.05), (25.8, 0, -0.05), 0.22, 0.05, M["metall_hell"], seg=12)
rd_ob = rd.finish(bevel=0.02)

# ------------------------------------------------------------------ BrÃ¼cke
br = Bau("Bruecke", C_BRUECKE)
BR = [(14.2, 1.0, 2.75, 1.8), (12.6, 2.3, 3.65, 1.8), (8.0, 2.5, 3.85, 1.9),
      (5.2, 2.0, 3.45, 2.1), (4.4, 1.2, 3.0, 2.2)]


def br_section(x, w, top, bot):
    pts = [(0.65 * w, top), (w, top - 0.35), (w, bot), (-w, bot), (-w, top - 0.35), (-0.65 * w, top)]
    return [(x, y, z) for (y, z) in pts]


br.loft([br_section(*s) for s in BR], M["huelle"])
br_ob = br.finish(bevel=0.05)

bd = Bau("Bruecke_Details", C_BRUECKE)
# Frontscheibe auf der schrÃ¤gen StirnflÃ¤che
xa, wa, ta, _ = BR[0]
xb, wb, tb, _ = BR[1]


def lerp(a, b, t):
    return a + (b - a) * t


def front_pt(s_, u):
    """s_: 0..1 entlang der SchrÃ¤ge, u: -1..1 quer."""
    x = lerp(xa, xb, s_)
    z = lerp(ta, tb, s_)
    hw = lerp(0.65 * wa, 0.65 * wb, s_)
    return Vector((x, u * hw, z))


nrm = Vector((tb - ta, 0, -(xb - xa))).normalized()
if nrm.z < 0:
    nrm = -nrm
off = nrm * 0.015
bd.slab([front_pt(0.12, -0.88) + off, front_pt(0.12, 0.88) + off,
         front_pt(0.9, 0.88) + off, front_pt(0.9, -0.88) + off], 0.04, M["glas"])
for u in (-0.33, 0.33):
    bd.slab([front_pt(0.08, u - 0.03) + off, front_pt(0.08, u + 0.03) + off,
             front_pt(0.94, u + 0.03) + off, front_pt(0.94, u - 0.03) + off], 0.08, M["metall"])
# Seitenfenster-Band
for s in (1, -1):
    for k in range(5):
        xc = 11.8 - k * 0.85
        w = lerp(2.3, 2.5, (12.6 - xc) / 4.6)
        bd.box((xc, s * (w + 0.01), 3.05), (0.62, 0.06, 0.42), M["glas"], rot=(0, 0, -s * math.atan2(0.2, 4.6)))
    bd.box((7.0, s * 2.52, 2.55), (2.6, 0.05, 0.12), M["akzent"])
# Sensorkuppel, Mast, AntennenschÃ¼ssel
bd.cyl((7.0, 0, 3.8), (7.0, 0, 4.25), 1.0, 0.6, M["huelle_dunkel"], seg=24)
bd.cyl((7.0, 0, 4.25), (7.0, 0, 4.4), 0.6, 0.3, M["metall_hell"], seg=24)
bd.cyl((5.6, 0.9, 3.5), (5.6, 0.9, 5.6), 0.06, 0.04, M["metall"], seg=8)
bd.box((5.6, 0.9, 5.65), (0.12, 0.12, 0.12), M["pos_weiss"])
bd.cyl((5.6, -1.0, 3.4), (5.6, -1.0, 4.0), 0.08, 0.08, M["metall"], seg=8)
bd.cyl((5.75, -1.0, 4.45), (5.35, -1.0, 4.15), 0.05, 0.7, M["metall_hell"], seg=20, cap2=False)
bd.cyl((10.0, 0, 3.85), (10.0, 0, 4.1), 0.25, 0.25, M["pos_rot"], seg=12)
bd_ob = bd.finish(bevel=0.01)

# ------------------------------------------------------------------ Antrieb
an = Bau("Antrieb", C_ANTRIEB)
glow = Bau("Antrieb_Glut", C_ANTRIEB)
# Haupttriebwerk am Heck
an.cyl((-19.9, 0, 0.3), (-20.8, 0, 0.3), 2.25, 2.25, M["huelle_dunkel"], seg=32)
an.cyl((-20.8, 0, 0.3), (-23.4, 0, 0.3), 1.6, 2.1, M["duese"], seg=32, cap2=False)
an.torus((-23.4, 0, 0.3), 2.1, 0.09, M["glut_ring"], seg=32, seg2=6, rot=(0, R(90), 0))
glow.cyl((-22.4, 0, 0.3), (-22.45, 0, 0.3), 1.9, 1.9, M["glut"], seg=32)
glow.cyl((-22.45, 0, 0.3), (-22.5, 0, 0.3), 0.9, 0.9, M["glut_kern"], seg=32)
for s in (1, -1):
    an.cyl((-19.9, s * 3.3, -1.0), (-20.6, s * 3.3, -1.0), 1.15, 1.15, M["huelle_dunkel"], seg=24)
    an.cyl((-20.6, s * 3.3, -1.0), (-22.3, s * 3.3, -1.0), 0.85, 1.1, M["duese"], seg=24, cap2=False)
    glow.cyl((-21.8, s * 3.3, -1.0), (-21.85, s * 3.3, -1.0), 1.0, 1.0, M["glut"], seg=24)
    glow.cyl((-21.85, s * 3.3, -1.0), (-21.9, s * 3.3, -1.0), 0.45, 0.45, M["glut_kern"], seg=24)
# Triebwerksgondeln
NY, NZ = 10.6, -0.4
for s in (1, -1):
    y = s * NY
    an.cyl((-7.0, y, NZ), (-21.0, y, NZ), 1.65, 1.65, M["huelle"], seg=24)
    an.cyl((-4.6, y, NZ), (-7.0, y, NZ), 1.15, 1.65, M["huelle"], seg=24, cap1=False, cap2=False)
    an.cyl((-4.55, y, NZ), (-4.6, y, NZ), 1.12, 1.12, M["metall"], seg=24)
    an.cyl((-3.6, y, NZ), (-4.55, y, NZ), 0.06, 0.5, M["metall_hell"], seg=16)
    for xr in (-8.0, -19.5):
        an.cyl((xr + 0.35, y, NZ), (xr - 0.35, y, NZ), 1.72, 1.72, M["akzent"], seg=24)
    for xr in (-11.0, -13.5, -16.0):
        an.cyl((xr + 0.08, y, NZ), (xr - 0.08, y, NZ), 1.7, 1.7, M["metall"], seg=24)
    an.cyl((-21.0, y, NZ), (-21.6, y, NZ), 1.65, 1.4, M["huelle_dunkel"], seg=24)
    an.cyl((-21.6, y, NZ), (-24.0, y, NZ), 1.25, 1.6, M["duese"], seg=24, cap2=False)
    an.torus((-24.0, y, NZ), 1.6, 0.07, M["glut_ring"], seg=24, seg2=6, rot=(0, R(90), 0))
    glow.cyl((-23.1, y, NZ), (-23.15, y, NZ), 1.45, 1.45, M["glut"], seg=24)
    glow.cyl((-23.15, y, NZ), (-23.2, y, NZ), 0.65, 0.65, M["glut_kern"], seg=24)
    # FlÃ¼gel (Pylon) vom Rumpf zur Gondel
    def wsec(yy, le, te, z0, th):
        xm = le + (te - le) * 0.35
        return [(le, yy, z0), (xm, yy, z0 + th / 2), (te, yy, z0 + 0.04), (te, yy, z0 - 0.04), (xm, yy, z0 - th / 2)]
    an.loft([wsec(s * 5.0, -3.0, -18.0, -0.4, 0.6), wsec(s * 10.0, -9.5, -18.5, -0.4, 0.42)], M["huelle"])
    # AuÃŸenflÃ¼gel jenseits der Gondel
    an.loft([wsec(s * 11.2, -12.0, -19.5, -0.4, 0.36), wsec(s * 15.0, -16.5, -19.8, -0.4, 0.16)], M["huelle"])
    an.box((-18.0, s * 15.0, -0.4), (0.4, 0.15, 0.15), M["pos_rot"] if s > 0 else M["pos_gruen"])
    # Seitenleitwerk auf der Gondel
    def fsec(zz, le, te, th):
        xm = le + (te - le) * 0.35
        return [(le, y, zz), (xm, y + th / 2, zz), (te, y + 0.03, zz), (te, y - 0.03, zz), (xm, y - th / 2, zz)]
    an.loft([fsec(NZ + 1.2, -13.0, -20.5, 0.32), fsec(4.6, -18.4, -21.4, 0.14)], M["huelle"])
    an.box((-19.9, y, 4.62), (1.0, 0.16, 0.08), M["akzent"])
    an.box((-20.8, y, 4.7), (0.2, 0.12, 0.12), M["pos_weiss"])
    # KÃ¼hlradiatoren auf dem FlÃ¼gel
    for k in range(7):
        yy = s * (6.3 + k * 0.42)
        an.box((-13.0, yy, -0.02), (6.0, 0.07, 0.38), M["metall"])
    an.box((-13.0, s * 7.56, -0.18), (6.2, 2.9, 0.04), M["radiator"])
    # Treibstoffleitungen Rumpf -> Gondel
    for xx in (-16.9, -17.4):
        an.cyl((xx, s * 5.6, -0.05), (xx, s * 9.2, -0.05), 0.11, 0.11, M["kupfer"], seg=10)
an_ob = an.finish(bevel=0.02)
fa = Bau("Antrieb_Abgasfahnen", C_ANTRIEB)
fa.cyl((-22.9, 0, 0.3), (-31.0, 0, 0.3), 1.85, 0.25, M["fahne"], seg=32, cap1=False, cap2=False)
for s in (1, -1):
    fa.cyl((-22.0, s * 3.3, -1.0), (-27.0, s * 3.3, -1.0), 0.95, 0.15, M["fahne"], seg=24, cap1=False, cap2=False)
    fa.cyl((-23.6, s * NY, NZ), (-30.5, s * NY, NZ), 1.4, 0.2, M["fahne"], seg=24, cap1=False, cap2=False)
fa_ob = fa.finish(shadow=False)
glow_ob = glow.finish(shadow=False)

# RÃ¼ckenfinne mit Sensorleiste
fin = Bau("Rueckenfinne", C_ANTRIEB)


def dsec(zz, le, te, th):
    xm = le + (te - le) * 0.3
    return [(le, 0, zz), (xm, th / 2, zz), (te, 0.03, zz), (te, -0.03, zz), (xm, -th / 2, zz)]


fin.loft([dsec(3.0, -9.0, -19.5, 0.5), dsec(6.4, -16.5, -20.6, 0.2)], M["huelle"])
fin.box((-18.4, 0, 6.42), (3.6, 0.24, 0.1), M["akzent"])
fin.box((-20.4, 0, 6.5), (0.25, 0.14, 0.14), M["pos_weiss"])
fin_ob = fin.finish(bevel=0.02)

# ------------------------------------------------------------------ Innenraum
FL = -1.2   # Bodenoberkante
TH = 0.1


def wall(B, axis, fixed, a0, a1, z0, z1, mat, doors=()):
    """axis 'x': Wand lÃ¤uft entlang X bei y=fixed; axis 'y': entlang Y bei x=fixed.
    doors: (von, bis, oberkante)."""
    pos = a0
    segs = []
    for (d0, d1, dtop) in sorted(doors):
        if d0 > pos:
            segs.append((pos, d0, z0, z1))
        segs.append((d0, d1, dtop, z1))
        pos = d1
    if pos < a1:
        segs.append((pos, a1, z0, z1))
    for (s0, s1, zz0, zz1) in segs:
        if zz1 - zz0 < 1e-3:
            continue
        c, L, zc, H = (s0 + s1) / 2, s1 - s0, (zz0 + zz1) / 2, zz1 - zz0
        if axis == "x":
            B.box((c, fixed, zc), (L, TH, H), mat)
        else:
            B.box((fixed, c, zc), (TH, L, H), mat)


def shell(B, x0, x1, y0, y1, z1, walls):
    """Boden, Decke und WÃ¤nde eines Raums. walls: dict seite -> tÃ¼rliste oder None (keine Wand)."""
    B.box(((x0 + x1) / 2, (y0 + y1) / 2, FL - TH / 2), (x1 - x0 + 2 * TH, y1 - y0 + 2 * TH, TH), M["boden"])
    B.box(((x0 + x1) / 2, (y0 + y1) / 2, z1 + TH / 2), (x1 - x0 + 2 * TH, y1 - y0 + 2 * TH, TH), M["decke"])
    zb, zt = FL - TH, z1 + TH
    if walls.get("y0") is not None:
        wall(B, "x", y0 - TH / 2, x0 - TH, x1 + TH, zb, zt, M["wand"], walls["y0"])
    if walls.get("y1") is not None:
        wall(B, "x", y1 + TH / 2, x0 - TH, x1 + TH, zb, zt, M["wand"], walls["y1"])
    if walls.get("x0") is not None:
        wall(B, "y", x0 - TH / 2, y0 - TH, y1 + TH, zb, zt, M["wand"], walls["x0"])
    if walls.get("x1") is not None:
        wall(B, "y", x1 + TH / 2, y0 - TH, y1 + TH, zb, zt, M["wand"], walls["x1"])


def door_frame(B, axis, fixed, d0, d1, top):
    """TÃ¼rrahmen mit Warnkante und halb geÃ¶ffnetem Schiebeblatt."""
    if axis == "y":
        for d in (d0, d1):
            B.box((fixed, d, (FL + top) / 2), (0.3, 0.14, top - FL), M["rahmen"])
        B.box((fixed, (d0 + d1) / 2, top + 0.07), (0.3, d1 - d0 + 0.28, 0.14), M["rahmen"])
        B.box((fixed, (d0 + d1) / 2, top - 0.02), (0.32, d1 - d0, 0.04), M["warn"])
        B.box((fixed, (d0 + d1) / 2, FL + 0.01), (0.3, d1 - d0, 0.02), M["warn"])
        B.box((fixed, d1 - 0.02, (FL + top) / 2), (0.32, 0.03, top - FL - 0.1), M["leitlicht"])
        B.box((fixed, d0 + 0.02, (FL + top) / 2), (0.32, 0.03, top - FL - 0.1), M["leitlicht"])


# --- Raum 1: Cockpit  x 8.0..14.5, y Â±2.6, Decke 1.5
CK = (8.0, 14.5, -2.6, 2.6, 1.5)
DOOR = (-0.65, 0.65, FL + 2.1)
ck = Bau("Innen_Cockpit", C_INNEN)
shell(ck, CK[0], CK[1], CK[2], CK[3], CK[4], {"y0": [], "y1": [], "x0": [DOOR], "x1": []})
door_frame(ck, "y", CK[0], DOOR[0], DOOR[1], DOOR[2])
# Hauptkonsole vor dem Panoramaschirm
ck.box((13.85, 0, -0.75), (1.0, 4.8, 0.9), M["rahmen"])
for yc in (-1.5, -0.5, 0.5, 1.5):
    ck.box((13.45, yc, -0.18), (0.04, 0.8, 0.45), M["schirm_cyan"] if abs(yc) > 1 else M["schirm_amber"], rot=(0, R(35), 0))
ck.box((13.5, 0, -0.29), (0.25, 4.6, 0.04), M["leitlicht"])
# Panoramaschirm-Rahmen (Streben)
for yc in (-2.5, -0.8, 0.8, 2.5):
    ck.box((14.42, yc, 0.45), (0.12, 0.14, 2.1), M["rahmen"])
ck.box((14.42, 0, 1.45), (0.12, 5.2, 0.12), M["rahmen"])
ck.box((14.42, 0, -0.55), (0.12, 5.2, 0.12), M["rahmen"])
# Pilotensitze
for yc in (-1.0, 1.0):
    ck.cyl((12.1, yc, FL), (12.1, yc, -0.8), 0.12, 0.12, M["metall"], seg=12)
    ck.box((12.15, yc, -0.72), (0.65, 0.62, 0.16), M["sitz"])
    ck.box((11.78, yc, -0.15), (0.16, 0.62, 1.0), M["sitz"], rot=(0, R(-12), 0))
    ck.box((11.68, yc, 0.48), (0.14, 0.4, 0.25), M["sitz"], rot=(0, R(-12), 0))
    for sy in (-0.36, 0.36):
        ck.box((12.15, yc + sy, -0.55), (0.55, 0.08, 0.06), M["metall"])
# Seitenkonsolen mit Schirmen
for s in (1, -1):
    ck.box((10.6, s * 2.3, -0.75), (3.6, 0.6, 0.9), M["rahmen"])
    for xc in (9.5, 10.6, 11.7):
        ck.box((xc, s * 2.05, -0.2), (0.9, 0.04, 0.4), M["schirm_cyan"], rot=(R(-30) * s, 0, 0))
    ck.box((10.6, s * 2.0, -0.31), (3.4, 0.04, 0.03), M["leitlicht_orange"])
    for xc in (9.0, 12.0):
        ck.box((xc, s * 2.55, 0.9), (1.4, 0.06, 0.6), M["schirm_amber"] if s > 0 else M["schirm_cyan"])
# Deckenpaneel mit Lichtfeld
ck.box((11.0, 0, 1.47), (3.0, 1.2, 0.05), M["lichtleiste"])
ck.box((11.0, 0, 1.43), (3.3, 1.5, 0.05), M["rahmen"])
ck.box((13.6, 0, 1.4), (0.9, 2.4, 0.15), M["rahmen"])
for k in range(8):
    ck.box((13.2, -1.05 + k * 0.3, 1.32), (0.06, 0.12, 0.02), M["leitlicht_orange"] if k % 3 else M["leitlicht"])
# Sockelband mit Lichtkante + Mittelkonsole mit Schubhebeln
for s in (1, -1):
    ck.box((11.25, s * 2.57, -0.75), (6.4, 0.06, 0.9), M["rahmen"])
    ck.box((11.25, s * 2.55, -0.29), (6.4, 0.04, 0.03), M["leitlicht_orange"])
    ck.box((8.08, s * 1.68, -0.75), (0.06, 1.75, 0.9), M["rahmen"])
ck.box((12.6, 0, -0.85), (1.1, 0.46, 0.7), M["rahmen"])
ck.box((12.75, 0, -0.495), (0.5, 0.34, 0.02), M["schirm_cyan"])
for yy in (-0.1, 0.1):
    ck.cyl((12.35, yy, -0.5), (12.42, yy, -0.22), 0.022, 0.022, M["metall_hell"], seg=8)
    ck.box((12.42, yy, -0.2), (0.08, 0.07, 0.06), M["akzent"])
ck_ob = ck.finish()

sicht = Bau("Innen_Panoramaschirm", C_INNEN)
sicht.box((14.47, 0, 0.45), (0.04, 5.1, 2.0), M["sicht"])
sicht_ob = sicht.finish()

# --- Raum 2: Gang  x -5..8, y Â±1.2, Decke 1.2
GX0, GX1, GY, GZ = -5.0, 8.0, 1.2, 1.2
gg = Bau("Innen_Gang", C_INNEN)
gg.box(((GX0 + GX1) / 2, 0, FL - TH / 2), (GX1 - GX0, 2 * GY + 2 * TH, TH), M["boden"])
gg.box(((GX0 + GX1) / 2, 0, GZ + TH / 2), (GX1 - GX0, 2 * GY + 2 * TH, TH), M["decke"])
for s in (1, -1):
    wall(gg, "x", s * (GY + TH / 2), GX0 + 0.05, GX1 - 0.05, FL - TH, GZ + TH, M["wand"])
    # Leitungen in den oberen Ecken
    gg.cyl((GX0 + 0.04, s * 0.98, 0.98), (GX1 - 0.04, s * 0.98, 0.98), 0.07, 0.07, M["kupfer"], seg=10)
    gg.cyl((GX0 + 0.04, s * 1.06, 0.78), (GX1 - 0.04, s * 1.06, 0.78), 0.05, 0.05, M["leitung_blau"], seg=10)
    # Bodenleitlichter
    gg.box(((GX0 + GX1) / 2, s * 0.95, FL + 0.01), (GX1 - GX0 - 0.1, 0.04, 0.02), M["leitlicht"])
    # Wandkonsolen / SchaltkÃ¤sten
    for xc in (-3.0, 0.4, 5.2):
        gg.box((xc, s * 1.12, 0.0), (0.7, 0.16, 0.9), M["rahmen"])
        gg.box((xc, s * 1.03, 0.12), (0.5, 0.02, 0.35), M["schirm_cyan"] if s > 0 else M["schirm_amber"])
        for k in range(3):
            gg.box((xc - 0.15 + k * 0.15, s * 1.03, -0.25), (0.06, 0.02, 0.06), M["leitlicht_orange"])
# Spanten mit Deckenlichtern
xr = GX0 + 0.6
while xr < GX1 - 0.3:
    if abs(xr - 2.0) > 1.0:
        for s in (1, -1):
            gg.box((xr, s * 1.13, 0.0), (0.22, 0.14, 2.4), M["rahmen"])
        gg.box((xr, 0, 1.12), (0.22, 2.4, 0.16), M["rahmen"])
    xr += 1.6
for xc in (-3.4, -0.2, 3.4, 6.6):
    gg.box((xc, 0, 1.19), (1.0, 0.3, 0.03), M["lichtleiste"])
# Innenseite der Luftschleuse (Steuerbord, x=2)
gg.box((2.0, -1.13, -0.15), (1.8, 0.1, 2.3), M["warn"])
gg.box((2.0, -1.08, -0.15), (1.4, 0.1, 2.0), M["huelle_dunkel"])
gg.box((2.0, -1.02, 0.3), (0.3, 0.04, 0.3), M["fenster"])
gg.box((2.95, -1.05, 0.2), (0.18, 0.06, 0.3), M["leitlicht_orange"])
# GegenÃ¼ber: Spind/AusrÃ¼stungsnische
gg.box((2.0, 1.1, -0.2), (1.6, 0.2, 2.0), M["rahmen"])
for k in range(3):
    gg.box((1.5 + k * 0.5, 1.0, -0.2), (0.44, 0.04, 1.8), M["huelle_dunkel"])
gg_ob = gg.finish()

# --- Raum 3: Maschinenraum  x -15..-5, y Â±4, Decke 2.2
MR = (-15.0, -5.0, -4.0, 4.0, 2.2)
mr = Bau("Innen_Maschinenraum", C_INNEN)
shell(mr, MR[0], MR[1], MR[2], MR[3], MR[4], {"y0": [], "y1": [], "x0": [], "x1": [DOOR]})
door_frame(mr, "y", MR[1], DOOR[0], DOOR[1], DOOR[2])
RX, RY = -10.5, 0.0
# Reaktorsockel, KÃ¤fig, Deckel
mr.cyl((RX, RY, FL), (RX, RY, -0.6), 1.45, 1.3, M["metall"], seg=32)
mr.cyl((RX, RY, FL + 0.005), (RX, RY, FL + 0.02), 2.0, 2.0, M["warn"], seg=40)
mr.cyl((RX, RY, 1.55), (RX, RY, MR[4]), 1.3, 1.45, M["metall"], seg=32)
for zc in (-0.3, 0.45, 1.2):
    mr.torus((RX, RY, zc), 1.0, 0.07, M["metall_hell"], seg=32, seg2=8)
for k in range(6):
    a = 2 * PI * k / 6
    mr.box((RX + 1.02 * math.cos(a), RY + 1.02 * math.sin(a), 0.5), (0.1, 0.1, 2.2), M["rahmen"], rot=(0, 0, a))
# KÃ¼hlleitungen vom Reaktordeckel in die WÃ¤nde
for s in (1, -1):
    mr.cyl((RX, s * 1.2, 1.9), (RX, s * 3.9, 1.9), 0.16, 0.16, M["kupfer"], seg=12)
    mr.cyl((MR[0] - 0.05, s * 3.7, 1.55), (MR[1] + 0.05, s * 3.7, 1.55), 0.2, 0.2, M["leitung_blau"], seg=12)
    mr.cyl((MR[0] - 0.05, s * 3.75, 1.05), (MR[1] + 0.05, s * 3.75, 1.05), 0.12, 0.12, M["kupfer"], seg=12)
    for xc in (-14.0, -12.0, -9.0, -6.5):
        mr.box((xc, s * 3.85, 1.3), (0.15, 0.3, 0.9), M["rahmen"])
mr.cyl((RX - 1.2, 0, 1.9), (MR[0] - 0.05, 0, 1.9), 0.16, 0.16, M["kupfer"], seg=12)
# Generatoren / MaschinenblÃ¶cke
for (xc, yc) in ((-7.0, -3.3), (-13.2, -3.3), (-7.0, 3.3)):
    mr.box((xc, yc, FL + 0.8), (1.8, 1.0, 1.6), M["huelle_dunkel"])
    mr.box((xc, yc - math.copysign(0.51, yc), FL + 1.1), (1.2, 0.03, 0.4), M["schirm_amber"])
    mr.box((xc, yc - math.copysign(0.51, yc), FL + 0.5), (1.4, 0.03, 0.05), M["leitlicht_orange"])
    for k in range(4):
        mr.cyl((xc - 0.6 + k * 0.4, yc, FL + 1.6), (xc - 0.6 + k * 0.4, yc, FL + 1.85), 0.12, 0.12, M["metall"], seg=10)
# Steuerpult am Eingang
mr.box((-6.0, 2.4, FL + 0.5), (0.9, 1.4, 1.0), M["rahmen"])
mr.box((-6.25, 2.4, FL + 1.12), (0.04, 1.2, 0.5), M["schirm_cyan"], rot=(0, R(-30), 0))
# RÃ¼ckwand: Triebwerksflansch
mr.cyl((MR[0] + 0.02, 0, 0.5), (MR[0] + 0.35, 0, 0.5), 1.4, 1.4, M["huelle_dunkel"], seg=32)
mr.torus((MR[0] + 0.38, 0, 0.5), 1.25, 0.08, M["leitlicht"], seg=32, seg2=6, rot=(0, R(90), 0))
mr.cyl((MR[0] + 0.35, 0, 0.5), (MR[0] + 0.45, 0, 0.5), 0.9, 0.9, M["metall"], seg=24)
# Bodenleitlichter
for s in (1, -1):
    mr.box((-9.0, s * 0.62, FL + 0.01), (8.0, 0.05, 0.02), M["leitlicht"])
# Deckenlichter
for xc in (-7.5, -13.0):
    mr.box((xc, 0, MR[4] - 0.03), (1.6, 0.4, 0.04), M["lichtleiste"])
for s in (1, -1):
    mr.box((-10.0, s * 3.97, -0.65), (9.9, 0.06, 1.1), M["rahmen"])
    mr.box((-10.0, s * 3.95, -0.09), (9.9, 0.04, 0.03), M["leitlicht_orange"])
mr_ob = mr.finish()

kern = Bau("Reaktorkern", C_INNEN)
kern.cyl((RX, RY, -0.6), (RX, RY, 1.55), 0.62, 0.62, M["kern"], seg=32)
kern_ob = kern.finish(shadow=False)

# ------------------------------------------------------------------ Umgebung
world = bpy.data.worlds.new("Weltraum")
scene.world = world
wn = world.node_tree
wn.nodes.clear()
WN, WL = wn.nodes, wn.links
wout = WN.new("ShaderNodeOutputWorld")
bg = WN.new("ShaderNodeBackground")
wtc = WN.new("ShaderNodeTexCoord")
wv = WN.new("ShaderNodeTexVoronoi")
wv.inputs["Scale"].default_value = 160.0
WL.new(wtc.outputs["Generated"], wv.inputs["Vector"])
wmr = WN.new("ShaderNodeMapRange")
wmr.inputs["From Min"].default_value = 0.0
wmr.inputs["From Max"].default_value = 0.07
wmr.inputs["To Min"].default_value = 1.0
wmr.inputs["To Max"].default_value = 0.0
WL.new(wv.outputs["Distance"], wmr.inputs["Value"])
wsep = WN.new("ShaderNodeSeparateColor")
WL.new(wv.outputs["Color"], wsep.inputs["Color"])
wgt = math_node(WN, "GREATER_THAN", None, 0.8)
WL.new(wsep.outputs[0], wgt.inputs[0])
wmul = math_node(WN, "MULTIPLY")
WL.new(wmr.outputs["Result"], wmul.inputs[0])
WL.new(wgt.outputs[0], wmul.inputs[1])
wramp = WN.new("ShaderNodeValToRGB")
wramp.color_ramp.elements[0].color = (0.002, 0.003, 0.007, 1)
wramp.color_ramp.elements[1].color = (1.5, 1.5, 1.6, 1)
WL.new(wmul.outputs[0], wramp.inputs["Fac"])
wnz = WN.new("ShaderNodeTexNoise")
sv(wnz, "Scale", 1.6)
sv(wnz, "Detail", 6.0)
WL.new(wtc.outputs["Generated"], wnz.inputs["Vector"])
wneb = WN.new("ShaderNodeValToRGB")
wneb.color_ramp.elements[0].position = 0.45
wneb.color_ramp.elements[0].color = (0, 0, 0, 1)
wneb.color_ramp.elements[1].position = 0.8
wneb.color_ramp.elements[1].color = (0.026, 0.012, 0.045, 1)
WL.new(wnz.outputs["Fac"], wneb.inputs["Fac"])
wadd = WN.new("ShaderNodeVectorMath")
wadd.operation = "ADD"
WL.new(wramp.outputs["Color"], wadd.inputs[0])
WL.new(wneb.outputs["Color"], wadd.inputs[1])
WL.new(wadd.outputs["Vector"], bg.inputs["Color"])
bg.inputs["Strength"].default_value = 1.0
WL.new(bg.outputs[0], wout.inputs["Surface"])

pl = Bau("Planet_Gasriese", C_UMG)
pl.sphere((0, 0, 0), 650.0, M["planet"], us=96, vs=48)
pl_ob = pl.finish(shadow=False)
pl_ob.location = (400.0, 1700.0, -800.0)
pl_ob.rotation_euler = (R(12), R(-18), 0)

# ------------------------------------------------------------------ Licht


def look_rot(loc, target):
    d = Vector(target) - Vector(loc)
    return d.to_track_quat("-Z", "Y").to_euler()


def add_light(name, ltype, loc, power, color, col, size=0.25, target=None):
    ld = bpy.data.lights.new(name, ltype)
    ld.energy = power
    ld.color = color
    if ltype in ("POINT", "SPOT"):
        ld.shadow_soft_size = size
    elif ltype == "AREA":
        ld.size = size
    elif ltype == "SUN":
        ld.angle = R(1.0)
    ob = bpy.data.objects.new(name, ld)
    col.objects.link(ob)
    ob.location = loc
    try:
        ob.visible_camera = False
    except Exception:
        pass
    if target is not None:
        ob.rotation_euler = look_rot(loc, target)
    return ob


add_light("Sonne", "SUN", (60, -80, 60), 4.0, (1.0, 0.93, 0.84), C_LICHT_A, target=(0, 0, 0))
add_light("Fuelllicht_Planet", "SUN", (-30, 80, -40), 0.6, (1.0, 0.7, 0.45), C_LICHT_A, target=(0, 0, 0))
add_light("Kante_Blau", "SUN", (-80, 20, 30), 1.2, (0.55, 0.7, 1.0), C_LICHT_A, target=(0, 0, 0))

# Innen
add_light("I_Cockpit_Decke", "AREA", (11.0, 0, 1.38), 120, (1.0, 0.95, 0.9), C_LICHT_I, size=2.0)
add_light("I_Cockpit_Konsole", "POINT", (13.2, 0, 0.4), 30, (0.4, 0.8, 1.0), C_LICHT_I, size=0.3)
add_light("I_Cockpit_Tuer", "POINT", (9.0, 0, 1.1), 30, (1.0, 0.85, 0.7), C_LICHT_I, size=0.2)
for i, xc in enumerate((6.6, 3.4, -0.2, -3.4)):
    add_light("I_Gang_%d" % i, "POINT", (xc, 0, 1.0), 45, (0.85, 0.92, 1.0), C_LICHT_I, size=0.15)
add_light("I_Maschine_Decke_A", "AREA", (-7.5, 0, 2.1), 220, (1.0, 0.78, 0.55), C_LICHT_I, size=1.6)
add_light("I_Maschine_Decke_B", "AREA", (-13.0, 0, 2.1), 220, (1.0, 0.78, 0.55), C_LICHT_I, size=1.6)
add_light("I_Reaktor", "POINT", (RX, RY, 0.5), 400, (0.3, 0.85, 1.0), C_LICHT_I, size=0.6)

# ------------------------------------------------------------------ Kameras


def add_cam(name, loc, target, lens):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cd.clip_start = 0.05
    cd.clip_end = 6000.0
    ob = bpy.data.objects.new(name, cd)
    C_KAM.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = look_rot(loc, target)
    return ob


cam_a1 = add_cam("Aussen_1", (36.0, -31.0, 13.5), (1.5, 0.0, -0.8), 32)
cam_a2 = add_cam("Aussen_2", (-43.0, 24.0, 7.0), (-10.0, -5.0, -0.8), 30)
cam_a3 = add_cam("Aussen_3", (1.0, -70.0, 1.0), (-0.5, 0.0, 0.2), 44)
cam_i1 = add_cam("Innen_1", (8.6, -2.0, 0.95), (14.5, 0.9, -0.1), 20)
cam_i2 = add_cam("Innen_2", (-5.8, -3.3, 1.6), (-11.0, 0.6, 0.2), 18)

# Kamerafahrt: Cockpit -> Gang -> Maschinenraum
fahrt = add_cam("Fahrt", (12.6, 0, 0.45), (14.5, 0, 0.25), 20)
fahrt.rotation_mode = "QUATERNION"
KEYS = [
    (1, (11.0, -0.3, 0.75), (14.5, 0.2, -0.2)),
    (45, (11.0, 1.4, 0.55), (14.0, -1.2, -0.1)),
    (85, (9.2, 0.25, 0.4), (6.0, 0.0, 0.35)),
    (110, (5.5, 0.0, 0.35), (0.0, 0.0, 0.3)),
    (145, (-1.8, 0.0, 0.35), (-7.0, 0.0, 0.3)),
    (165, (-5.0, 0.0, 0.42), (-10.0, 0.3, 0.35)),
    (190, (-7.2, 1.9, 0.8), (-10.5, 0.0, 0.35)),
    (215, (-8.6, 3.15, 1.15), (-10.5, 0.0, 0.4)),
    (240, (-13.5, 3.1, 1.3), (-10.5, -0.3, 0.3)),
]


def hermite(keys, f):
    n = len(keys)
    if f <= keys[0][0]:
        return keys[0][1].copy()
    if f >= keys[-1][0]:
        return keys[-1][1].copy()
    i = 0
    for i in range(n - 1):
        if keys[i][0] <= f <= keys[i + 1][0]:
            break

    def tang(k):
        if k == 0 or k == n - 1:
            return Vector((0, 0, 0))
        return (keys[k + 1][1] - keys[k - 1][1]) / (keys[k + 1][0] - keys[k - 1][0])

    t0, p0 = keys[i]
    t1, p1 = keys[i + 1]
    h = t1 - t0
    s = (f - t0) / h
    h00 = 2 * s ** 3 - 3 * s ** 2 + 1
    h10 = s ** 3 - 2 * s ** 2 + s
    h01 = -2 * s ** 3 + 3 * s ** 2
    h11 = s ** 3 - s ** 2
    return p0 * h00 + tang(i) * h * h10 + p1 * h01 + tang(i + 1) * h * h11


KP = [(f, Vector(p)) for f, p, t in KEYS]
KT = [(f, Vector(t)) for f, p, t in KEYS]
prevq = None
ROOMS = [  # (x0,x1,y0,y1,z0,z1) begehbare Volumina inkl. TÃ¼rdurchgÃ¤nge
    (8.15, 14.3, -2.45, 2.45, -1.05, 1.35),
    (-4.85, 7.85, -0.95, 0.95, -1.05, 1.05),
    (-14.85, -5.15, -3.85, 3.85, -1.05, 2.05),
    (7.6, 8.4, -0.5, 0.5, -1.05, 0.8),
    (-5.4, -4.6, -0.5, 0.5, -1.05, 0.8),
]
bad = []
for f in range(1, 241):
    p = hermite(KP, f)
    t = hermite(KT, f)
    q = (t - p).to_track_quat("-Z", "Y")
    if prevq is not None and q.dot(prevq) < 0:
        q.negate()
    prevq = q.copy()
    fahrt.location = p
    fahrt.rotation_quaternion = q
    fahrt.keyframe_insert("location", frame=f)
    fahrt.keyframe_insert("rotation_quaternion", frame=f)
    inside = any(r[0] <= p.x <= r[1] and r[2] <= p.y <= r[3] and r[4] <= p.z <= r[5] for r in ROOMS)
    if math.hypot(p.x - RX, p.y - RY) < 1.7 and p.x < -5:
        inside = False
    if not inside:
        bad.append((f, tuple(round(c, 2) for c in p)))
print("FAHRT-PRUEFUNG: Bilder ausserhalb begehbarer Raeume:", bad if bad else "keine")

# ------------------------------------------------------------------ Render-Einstellungen
rnd = scene.render
rnd.resolution_x = 1920
rnd.resolution_y = 1080
rnd.resolution_percentage = 100
rnd.fps = 24
scene.frame_start = 1
scene.frame_end = 240
scene.frame_set(1)
rnd.image_settings.file_format = "PNG"
rnd.filepath = os.path.join(OUT_DIR, "render", "fahrt_")
try:
    rnd.engine = "CYCLES"
    scene.cycles.samples = 64
    scene.cycles.use_denoising = True
    scene.cycles.device = "CPU"
    scene.cycles.max_bounces = 6
except Exception as e:
    print("Cycles-Einstellung:", e)
try:
    scene.eevee.taa_render_samples = 64
    scene.eevee.use_raytracing = True
except Exception as e:
    print("EEVEE-Einstellung:", e)
scene.camera = cam_a1
try:
    rnd.use_persistent_data = True
except Exception:
    pass

# ------------------------------------------------------------------ Speichern
n_obj = len(bpy.data.objects)
n_v = sum(len(o.data.vertices) for o in bpy.data.objects if o.type == "MESH")
print("OBJEKTE:", n_obj, "VERTICES:", n_v)
print("KAMERAS:", [o.name for o in bpy.data.objects if o.type == "CAMERA"])
path = os.path.join(OUT_DIR, "schiff.blend")
bpy.ops.wm.save_as_mainfile(filepath=path)
print("GESPEICHERT:", path)
