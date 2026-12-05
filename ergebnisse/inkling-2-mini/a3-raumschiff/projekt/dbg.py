import bpy
scene = bpy.context.scene
# single test: make a big yellow plane at z=0, link into scene, hide other objects
import bpy
dom = bpy.context.collection
for o in list(bpy.data.objects):
    o.hide_render = True
    o.hide_viewport = True
# create test cube
bpy.ops.mesh.primitive_cube_add(size=2.0, location=(0,0,0.5))
test = bpy.context.active_object
test.name = 'TestCube'
mat = bpy.data.materials.new('TestYellow')
mat.use_nodes = True
nodes = mat.node_tree.nodes
bsdf = None
for node in nodes:
    if node.bl_idname == 'ShaderNodeBsdfPrincipled': bsdf = node
if bsdf is None:
    bsdf = nodes.new('ShaderNodeBsdfPrincipled')
    out = nodes.new('ShaderNodeOutputMaterial')
    mat.node_tree.links.new(out.inputs['Surface'], bsdf.outputs['BSDF'])
nbsdf_input = bsdf.inputs['Base Color']
nbsdf_input.default_value = (1.0, 0.85, 0.1, 1.0)
test.data.materials.append(mat)
test.hide_render = False
# camera inside small box look at cube from above
cam = scene.camera
cam.location = (0, 6, 4)
cam.rotation_euler = (1.1, 0, 0.0)
for o in bpy.data.objects:
    if o.type == 'LIGHT' or o.type == 'CAMERA':
        o.hide_render = False
scene.render.filepath = '/tmp/test_rect.png'
scene.render.resolution_x = 600; scene.render.resolution_y = 400
bpy.ops.render.render(write_still=True)
print('done')
