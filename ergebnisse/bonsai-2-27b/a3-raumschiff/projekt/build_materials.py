import bpy
# Materialfabrik (Blender 5.2)


def mat(name, base, metallic=0.0, rough=0.5, emis=(0.0, 0.0, 0.0), stren=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (base[0], base[1], base[2], 1.0)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = rough
    b.inputs["Emission Color"].default_value = (emis[0], emis[1], emis[2], 1.0)
    b.inputs["Emission Strength"].default_value = stren
    return m


M_Rumpf  = mat("Rumpf_Metal", (0.28, 0.31, 0.38), metallic=0.8, rough=0.35)
M_Akzent = mat("Akzent_Metal", (0.65, 0.72, 0.90), metallic=0.9, rough=0.25)
M_Glas   = mat("Glas", (0.05, 0.12, 0.30), emis=(0.05, 0.20, 0.50), stren=1.6)
M_Emitter = mat("Emitter", (0.2, 0.1, 0.05), emis=(1.0, 0.55, 0.10), stren=9.0)
M_Innen  = mat("Innen_Wand", (0.52, 0.55, 0.60), rough=0.7)
M_Deck   = mat("Deck", (0.15, 0.16, 0.20), rough=0.6)
M_Leucht = mat("Leucht_Band", (0.1, 0.1, 0.1), emis=(1.0, 0.75, 0.50), stren=3.0)
M_Screen = mat("Screen", (0.1, 0.14, 0.2), emis=(0.15, 0.85, 1.0), stren=3.5)
