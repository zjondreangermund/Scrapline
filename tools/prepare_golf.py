"""blender -b --python tools/prepare_golf.py -- source.glb output.glb
Prepare the authorized Black Snow CC BY 4.0 Golf; retain textured materials.
"""
import bpy,sys,math
from mathutils import Vector,Matrix
source,output=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
for o in meshes:
    matrix=o.matrix_world.copy();o.parent=None;o.matrix_world=matrix
# Bake transforms, keeping authored orientation (front -Y Blender = +Z glTF).
for o in meshes:
    o.data.transform(o.matrix_world);o.matrix_world=Matrix.Identity(4)
bpy.context.view_layer.update()
for o in list(bpy.context.scene.objects):
    if o.type!='MESH':bpy.data.objects.remove(o,do_unlink=True)
root=bpy.data.objects.new('GolfMk1BlackSnow',None);bpy.context.collection.objects.link(root)
root['preparedAsset']='black-snow-golf-v1';root['vehicleId']='golf-mk1'
anchors=[o for o in meshes if 'Scene_-_Root.002' in o.name]
def centre(o):return sum((Vector(v) for v in o.bound_box),Vector())/8
wheels=[]
for i,o in enumerate(anchors):
    p=bpy.data.objects.new('Tire'+str(i),None);bpy.context.collection.objects.link(p);p.location=centre(o);p.parent=root;wheels.append((p,centre(o)))
hood=bpy.data.objects.new('Bonnet',None);bpy.context.collection.objects.link(hood);hood.parent=root;hood.location=(0,-.92,.82)
bpy.context.view_layer.update()
groups={}
for o in meshes:
    if ('3_Wheel' in o.name or 'Disk_20' in o.name) and 'caliper' not in o.name:
        parent=min(wheels,key=lambda pair:(centre(o)-pair[1]).length)[0]
    elif '_hood_' in o.name:parent=hood
    else:parent=root
    matrix=o.matrix_world.copy();o.parent=parent;o.matrix_world=matrix
    # Protect silhouette and UVs; most savings come from dense tyres and interiors.
    tris=sum(len(p.vertices)-2 for p in o.data.polygons)
    if tris>400:
        ratio=.25 if '3_Wheel' in o.name or 'Disk_20' in o.name else (.65 if '_Golf1_0' in o.name else .40)
        bpy.context.view_layer.objects.active=o
        mod=o.modifiers.new('Mobile reduction','DECIMATE');mod.ratio=ratio
        bpy.ops.object.modifier_apply(modifier=mod.name)
    for mat in o.data.materials:
        if not mat:continue
        if mat.name=='Golf1':mat.name='BodyPaint'
        elif mat.name=='hatch':mat.name='BodyPaintSecondary'
        elif mat.name=='hre_p45sc':mat.name='MachinedAlloy'
        elif mat.name=='Scene_-_Root.002':mat.name='TyreRubber'
    material=o.data.materials[0] if o.data.materials else None
    groups.setdefault((parent,material),[]).append(o)
# One draw per material per articulated assembly instead of hundreds of objects.
for (parent,material),objects in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    if len(objects)>1:bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active;o.name=parent.name+'_'+(material.name if material else 'Detail')
for img in bpy.data.images:
    if img.size[0] and max(img.size)>1024:
        ratio=1024/max(img.size);img.scale(max(1,round(img.size[0]*ratio)),max(1,round(img.size[1]*ratio)))
# Actual window mouldings are part of the authored geometry, not generated strips.
for mat in bpy.data.materials:
    if mat.use_nodes:
        bsdf=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
        if bsdf and mat.name.startswith('BodyPaint'):
            bsdf.inputs['Coat Weight'].default_value=.8;bsdf.inputs['Coat Roughness'].default_value=.09
            bsdf.inputs['Roughness'].default_value=.2
bpy.ops.export_scene.gltf(filepath=output,export_format='GLB',export_extras=True,export_image_format='JPEG',export_jpeg_quality=85,export_keep_originals=False)
print('PREPARED',sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in bpy.context.scene.objects if o.type=='MESH'),'triangles',len([o for o in bpy.context.scene.objects if o.type=='MESH']),'meshes')
