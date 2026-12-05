import bmesh, bpy
for name in ["create_cube", "create_cone", "create_uvsphere", "create_circle", "create_ico_sphere",
             "create_grid", "extrude", "transform", "recalc_face_normals", "solidify", "bevel"]:
    fn = getattr(bmesh.ops, name, None)
    print("=== ", name)
    print((fn.__doc__ or "NO DOC")[:900] if fn else "MISSING")
print("=== docs location")
import os
for p in ["/", "/projekt", "/docs", "/vendor"]:
    try:
        print(p, sorted(os.listdir(p))[:30])
    except Exception as e:
        print(p, e)
