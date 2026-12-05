"""Materialien fuer Rumpf, Antrieb, Innenraum und Emissionen."""
import bpy


def _nodes(mat):
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = None
    for n in nt.nodes:
        if n.type == "BSDF_PRINCIPLED":
            bsdf = n
    return nt, bsdf


def pmat(name, color=(0.8, 0.8, 0.8, 1), metallic=0.0, rough=0.5,
         emit=None, emit_strength=0.0, transmission=0.0, ior=1.45,
         panel=None, panel_scale=3.0, bump=0.0, coat=0.0, sheen=0.0,
         double_sided=True):
    """Principled-BSDF mit optionalen Paneellinien (Brick->Bump)."""
    mat = bpy.data.materials.new(name)
    mat.blend_method = "BLEND" if transmission > 0 else "OPAQUE"
    nt, bsdf = _nodes(mat)
    if panel is not None:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        br = nt.nodes.new("ShaderNodeTexBrick")
        bp = nt.nodes.new("ShaderNodeBump")
        mp.inputs["Scale"].default_value = (panel_scale, panel_scale, panel_scale)
        br.inputs["Color1"].default_value = (*color, 1)
        br.inputs["Color2"].default_value = (*[c * 0.82 for c in color], 1)
        br.inputs["Mortar"].default_value = (*panel, 1)
        br.inputs["Scale"].default_value = 1.0
        br.inputs["Mortar Size"].default_value = 0.012
        br.inputs["Brick Width"].default_value = 1.6
        br.inputs["Row Height"].default_value = 1.1
        nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
        nt.links.new(mp.outputs[0], br.inputs["Vector"])
        nt.links.new(br.outputs["Fac"], bp.inputs["Height"])
        bp.inputs["Strength"].default_value = bump or 0.18
        nt.links.new(bp.outputs["Normal"], bsdf.inputs["Normal"])
        nt.links.new(br.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Transmission Weight"].default_value = transmission
    bsdf.inputs["IOR"].default_value = ior
    bsdf.inputs["Coat Weight"].default_value = coat
    bsdf.inputs["Sheen Weight"].default_value = sheen
    if emit is not None:
        bsdf.inputs["Emission Color"].default_value = (*emit, 1)
        bsdf.inputs["Emission Strength"].default_value = emit_strength
    return mat


def pure_emit(name, color, strength):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        if n.type != "OUTPUT_MATERIAL":
            nt.nodes.remove(n)
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*color, 1)
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    return mat


def space_view(name):
    """Kuenstlicher Tiefenraum fuer Sichte nster: Farbverlauf + Sterne."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        if n.type != "OUTPUT_MATERIAL":
            nt.nodes.remove(n)
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    em = nt.nodes.new("ShaderNodeEmission")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (0.08, 0.08, 0.08)
    grad = nt.nodes.new("ShaderNodeTexGradient")
    grad.gradient_type = "SPHERICAL"
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.02, 0.05, 0.10, 1)
    ramp.color_ramp.elements[1].position = 1.0
    ramp.color_ramp.elements[1].color = (0.35, 0.62, 0.90, 1)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 90.0
    noise.inputs["Detail"].default_value = 1.0
    stir = nt.nodes.new("ShaderNodeValToRGB")
    stir.color_ramp.elements[0].position = 0.74
    stir.color_ramp.elements[0].color = (0, 0, 0, 1)
    stir.color_ramp.elements[1].position = 0.79
    stir.color_ramp.elements[1].color = (1, 1, 1, 1)
    addn = nt.nodes.new("ShaderNodeMixRGB")
    addn.blend_type = "ADD"
    addn.inputs["Fac"].default_value = 0.9
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], grad.inputs["Vector"])
    nt.links.new(grad.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], stir.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], addn.inputs["Color1"])
    nt.links.new(stir.outputs["Color"], addn.inputs["Color2"])
    nt.links.new(addn.outputs["Color"], em.inputs["Color"])
    em.inputs["Strength"].default_value = 3.2
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    return mat


def build():
    m = {}
    m["rumpf"] = pmat("Rumpf_hell", color=(0.62, 0.64, 0.68), metallic=0.72,
                      rough=0.34, panel=(0.05, 0.05, 0.06), panel_scale=0.55,
                      bump=0.12, coat=0.15)
    m["rumpf_dunkel"] = pmat("Rumpf_dunkel", color=(0.14, 0.15, 0.17),
                             metallic=0.55, rough=0.48,
                             panel=(0.03, 0.03, 0.035), panel_scale=0.9,
                             bump=0.1)
    m["panzer"] = pmat("Panzerung", color=(0.30, 0.31, 0.34), metallic=0.85,
                       rough=0.42, panel=(0.02, 0.02, 0.02), panel_scale=1.4,
                       bump=0.2)
    m["akzent"] = pmat("Akzent_Orange", color=(0.72, 0.24, 0.05),
                       metallic=0.15, rough=0.42)
    m["akzent_blau"] = pmat("Akzent_Teal", color=(0.05, 0.38, 0.44),
                            metallic=0.2, rough=0.35)
    m["metall_dunkel"] = pmat("Metall_dunkel", color=(0.19, 0.20, 0.22),
                              metallic=1.0, rough=0.28)
    m["metall_meta"] = pmat("Metall_blank", color=(0.55, 0.56, 0.58),
                            metallic=1.0, rough=0.18)
    m["gummi"] = pmat("Gummi", color=(0.05, 0.05, 0.055), metallic=0.0,
                      rough=0.75)
    m["glas"] = pmat("Glas_Cockpit", color=(0.35, 0.55, 0.62), metallic=0.0,
                     rough=0.06, transmission=0.85, ior=1.45,
                     emit=(0.25, 0.6, 0.75), emit_strength=0.25)
    m["glueh_trieb"] = pure_emit("Glueh_Triebwerk", (1.0, 0.45, 0.14), 9.0)
    m["plume"] = pure_emit("Plume", (1.0, 0.35, 0.10), 1.15)
    m["glueh_blau"] = pure_emit("Glueh_Blau", (0.25, 0.7, 1.0), 5.0)
    m["lampe_warm"] = pure_emit("Lampe_warm", (1.0, 0.86, 0.66), 6.0)
    m["lampe_kalt"] = pure_emit("Lampe_kalt", (0.72, 0.86, 1.0), 5.0)
    m["schirm"] = pure_emit("Schirm", (0.10, 0.42, 0.62), 2.2)
    m["schirm_gruen"] = pure_emit("Schirm_Gruen", (0.10, 0.55, 0.35), 2.0)
    m["reaktor"] = pure_emit("Reaktor", (0.18, 0.85, 0.95), 6.5)
    m["warn"] = pure_emit("Warnstreifen", (0.85, 0.55, 0.05), 0.35)

    # Innenraum
    m["innen_wand"] = pmat("Innenwand", color=(0.46, 0.48, 0.50), metallic=0.25,
                           rough=0.55, panel=(0.06, 0.06, 0.07),
                           panel_scale=1.6, bump=0.15)
    m["innen_wand_dunkel"] = pmat("Innenwand_dunkel", color=(0.20, 0.21, 0.23),
                                  metallic=0.35, rough=0.5,
                                  panel=(0.03, 0.03, 0.03), panel_scale=2.6)
    m["boden"] = pmat("Boden_Rost", color=(0.16, 0.165, 0.18), metallic=0.5,
                      rough=0.62, panel=(0.02, 0.02, 0.02), panel_scale=3.2,
                      bump=0.25)
    m["rost"] = pmat("Gitterrost", color=(0.24, 0.25, 0.26), metallic=0.75,
                     rough=0.45, panel=(0.02, 0.02, 0.02), panel_scale=7.0,
                     bump=0.3)
    m["polster"] = pmat("Polster", color=(0.12, 0.14, 0.18), metallic=0.0,
                        rough=0.85)
    m["rohr"] = pmat("Rohr", color=(0.34, 0.35, 0.36), metallic=0.95,
                     rough=0.30)
    m["planet"] = pmat("Planet", color=(0.22, 0.36, 0.55), metallic=0.0,
                       rough=0.9, panel=(0.10, 0.16, 0.26), panel_scale=0.06,
                       bump=0.4)
    m["allblick"] = space_view("Blick_Ins_All")
    return m
