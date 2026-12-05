import io, re

# ---------- mats.py: Weltraum-Ansichtsmaterial anhaengen ----------
p = "mats.py"
s = io.open(p, encoding="utf-8").read()

fn = '''

def space_view(name):
    """Emissionsmaterial: Sternenhimmel + Planetengluehen fuer Fenster."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.0, 1.0, 1.0)
    stars = nt.nodes.new("ShaderNodeTexNoise")
    stars.inputs["Scale"].default_value = 220.0
    stars.inputs["Detail"].default_value = 2.0
    stars.inputs["Roughness"].default_value = 0.7
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.62
    ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
    ramp.color_ramp.elements[1].position = 0.70
    ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
    neb = nt.nodes.new("ShaderNodeTexNoise")
    neb.inputs["Scale"].default_value = 3.2
    neb.inputs["Detail"].default_value = 4.0
    nebmap = nt.nodes.new("ShaderNodeValToRGB")
    nebmap.color_ramp.elements[0].position = 0.35
    nebmap.color_ramp.elements[0].color = (0.01, 0.02, 0.05, 1)
    nebmap.color_ramp.elements[1].position = 0.85
    nebmap.color_ramp.elements[1].color = (0.10, 0.28, 0.42, 1)
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["Factor"].default_value = 0.55
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = 3.2
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = 1.6
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs[0], stars.inputs["Vector"])
    nt.links.new(mp.outputs[0], neb.inputs["Vector"])
    nt.links.new(stars.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(neb.outputs["Fac"], nebmap.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], mix.inputs["A"])
    nt.links.new(nebmap.outputs["Color"], mix.inputs["B"])
    nt.links.new(mix.outputs["Result"], mul.inputs[0])
    nt.links.new(mul.outputs[0], em.inputs["Color"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    if bsdf:
        nt.nodes.remove(bsdf)
    return mat
'''

if "def space_view" not in s:
    s = s.replace("\ndef build(m):", fn + "\n\ndef build(m):")
    s = s.replace('    return m\n', '    m["allblick"] = space_view("Blick_Ins_All")\n    return m\n')
io.open(p, "w", encoding="utf-8").write(s)
print("mats patched", "space_view" in s, "allblick" in s)
