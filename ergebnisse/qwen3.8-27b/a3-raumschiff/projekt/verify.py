import bpy
bpy.ops.wm.open_mainfile(filepath="/projekt/schiff.blend")
sc = bpy.context.scene
print("KAMERAS:", sorted([o.name for o in bpy.data.objects if o.type == 'CAMERA']))
print("AKTIVE_KAMERA:", sc.camera.name if sc.camera else None)
print("FRAME_START/END:", sc.frame_start, sc.frame_end)
print("FPS:", sc.render.fps)
print("RES:", sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage, "%")
print("ENGINE:", sc.render.engine)
print("COLLECTIONS:", sorted([c.name for c in bpy.data.collections]))
# Anzahl Keyframes der Fahrt
f = bpy.data.objects.get("Fahrt")
kf = len(f.animation_data.action.keyframe_points) if (f.animation_data and f.animation_data.action) else 0
print("FAHRT_KEYFRAMES:", kf)
print("MATERIALS:", sorted([m.name for m in bpy.data.materials]))
print("VERIFIED_OK")
