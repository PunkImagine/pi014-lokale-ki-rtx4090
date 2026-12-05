import bpy, bmesh
me = bpy.data.meshes.new("t")
bm = bmesh.new()
bmesh.ops.create_cube(bm, size=1.0)
bm.to_mesh(me); bm.free()
o = bpy.data.objects.new("t", me); bpy.context.collection.objects.link(o)
e = me.edges[0]
print("EDGE", [a for a in dir(e) if not a.startswith("_")])
print("VERT", [a for a in dir(me.vertices[0]) if not a.startswith("_")])
print("POLY", [a for a in dir(me.polygons[0]) if not a.startswith("_")])
