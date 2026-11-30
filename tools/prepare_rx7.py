"""Prepare wallon's CC BY 4.0 RX-7 for mobile; run with Blender -- source output."""
import bpy,sys,gzip,os,math
from mathutils import Matrix,Vector
source,output=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
for o in meshes:
 m=o.matrix_world.copy();o.parent=None;o.matrix_world=m
for o in meshes:o.data.transform(o.matrix_world);o.matrix_world=Matrix.Identity(4)
for o in list(bpy.context.scene.objects):
 if o.type!='MESH':bpy.data.objects.remove(o,do_unlink=True)
bpy.context.view_layer.update()
root=bpy.data.objects.new('ScraplinePreparedVehicle',None);bpy.context.collection.objects.link(root)
root['preparedAsset']='wallon-rx7-mobile-v1';root['vehicleId']='mazda-rx7';root['author']='wallon';root['license']='CC BY 4.0'
wheel_meshes=[o for o in meshes if 'wheel_wheel' in o.name]
assert len(wheel_meshes)==4
for o in wheel_meshes:
 if 'front' in o.name:
  c=sum((Vector(v) for v in o.bound_box),Vector())/8
  o.data.transform(Matrix.Translation(c) @ Matrix.Rotation(math.radians(32),4,'Z') @ Matrix.Translation(-c))
bpy.context.view_layer.update()
for i,o in enumerate(wheel_meshes):
 p=bpy.data.objects.new('Tire'+str(i),None);bpy.context.collection.objects.link(p);p.parent=root;p.location=sum((Vector(v) for v in o.bound_box),Vector())/8
 bpy.context.view_layer.update();m=o.matrix_world.copy();o.parent=p;o.matrix_world=m
for o in meshes:
 if o not in wheel_meshes:o.parent=root
 if len(o.data.polygons)>350:
  bpy.context.view_layer.objects.active=o;mod=o.modifiers.new('Mobile reduction','DECIMATE');mod.ratio=.22;bpy.ops.object.modifier_apply(modifier=mod.name)
# Retain the authored wheel texture, but shade outer tyre faces as rubber.
for o in wheel_meshes:
 c=sum((Vector(v) for v in o.bound_box),Vector())/8
 radius=max(((v.co.y-c.y)**2+(v.co.z-c.z)**2)**.5 for v in o.data.vertices)
 rubber=bpy.data.materials.get('TyreRubber')
 if rubber is None:rubber=o.data.materials[0].copy();rubber.name='TyreRubber'
 o.data.materials.append(rubber)
 for poly in o.data.polygons:
  centre=sum((o.data.vertices[i].co for i in poly.vertices),Vector())/len(poly.vertices)
  if ((centre.y-c.y)**2+(centre.z-c.z)**2)**.5>radius*.78:poly.material_index=len(o.data.materials)-1
for mat in bpy.data.materials:
 if mat.name=='Car_body':mat.name='BodyPaint'
for img in bpy.data.images:
 if img.size[0] and max(img.size)>1024:
  ratio=1024/max(img.size);img.scale(max(1,round(img.size[0]*ratio)),max(1,round(img.size[1]*ratio)))
bpy.ops.export_scene.gltf(filepath=output,export_format='GLB',export_extras=True,export_image_format='AUTO')
with open(output,'rb') as f,gzip.open(output+'.gz','wb',compresslevel=9) as g:g.write(f.read())
print('MOBILE_ASSET',os.path.getsize(output+'.gz'))
os.unlink(output)
