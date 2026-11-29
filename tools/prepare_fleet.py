"""blender -b --python tools/prepare_fleet.py -- vehicle-id input.glb output.glb
CC BY 4.0 Black Snow fleet: preserve textures, UVs, normals and separate wheel motion.
"""
import bpy,bmesh,sys,re,json,gzip,os,math
from mathutils import Matrix,Vector
vid,source,output=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=source)
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
for o in meshes:
 m=o.matrix_world.copy();o.parent=None;o.matrix_world=m
for o in meshes:o.data.transform(o.matrix_world);o.matrix_world=Matrix.Identity(4)
if vid=='bmw-e39':
 # This upload faces +Y, while the other fleet sources face -Y.
 for o in meshes:o.data.transform(Matrix.Rotation(math.pi,4,'Z'))
bpy.context.view_layer.update()
for o in list(bpy.context.scene.objects):
 if o.type!='MESH':bpy.data.objects.remove(o,do_unlink=True)
def centre(o):return sum((Vector(v) for v in o.bound_box),Vector())/8
# Supra exports both sides as one mesh per axle: split geometrically before rigging.
if vid=='supra-mk4':
 for o in list(meshes):
  if not re.search('wheel|3_Wheel',o.name,re.I):continue
  if min(v.co.x for v in o.data.vertices)<-.2 and max(v.co.x for v in o.data.vertices)>.2:
   for side in [-1,1]:
    c=o.copy();c.data=o.data.copy();bpy.context.collection.objects.link(c)
    bm=bmesh.new();bm.from_mesh(c.data);bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.x*side<0],context='VERTS');bm.to_mesh(c.data);bm.free();meshes.append(c)
   meshes.remove(o);bpy.data.objects.remove(o,do_unlink=True)
bpy.context.view_layer.update()
root=bpy.data.objects.new('ScraplinePreparedVehicle',None);bpy.context.collection.objects.link(root);root['preparedAsset']='black-snow-'+vid+'-v1';root['vehicleId']=vid;root['author']='Black Snow (https://sketchfab.com/BlackSnow02)';root['license']='CC BY 4.0'
anchors=[o for o in meshes if any('Scene_-_Root' in m.name for m in o.data.materials if m)]
assert len(anchors)==4,('Expected four tyres',len(anchors))
wheels=[]
for i,o in enumerate(anchors):
 p=bpy.data.objects.new('Tire'+str(i),None);bpy.context.collection.objects.link(p);p.parent=root;p.location=centre(o);wheels.append((p,centre(o)))
# E39/E36 bonnets are fused into body meshes; do not hinge logos alone.
hoods=[o for o in meshes if vid not in ['bmw-e39','bmw-e36'] and re.search(r'(?:^|_)hood_',o.name,re.I)]
hood=None
if hoods:
 ps=[Vector(v) for o in hoods for v in o.bound_box];hood=bpy.data.objects.new('Bonnet',None);bpy.context.collection.objects.link(hood);hood.parent=root;hood.location=(0,max(v.y for v in ps),max(v.z for v in ps))
bpy.context.view_layer.update()
if vid=='bmw-m4-f82':
 for o in meshes:
  if 'vt_wheel' in o.name:
   for i,m in enumerate(o.data.materials):
    if m and m.name=='ARm4_main':
     copy=m.copy();copy.name='MachinedAlloy';o.data.materials[i]=copy
# Map actual paint/rims only. Interior colours and carbon stay authored.
for mat in bpy.data.materials:
 name=mat.name
 paint=(vid=='bmw-e39' and name=='body') or (vid=='bmw-m4-f82' and name=='ARm4_main') or (vid=='skyline-r33' and name in ['body','body.001']) or (vid=='bmw-e36' and name.startswith('BMWE36_paint')) or (vid=='supra-mk4' and name=='esta80') or (vid=='bmw-m3-e92' and name=='e92_paint') or (vid=='porsche-gt3-rs' and re.match(r'TwiXeR_992_carPaint\.003$',name))
 rim=(vid=='bmw-e39' and name=='Scene_-_Root') or (vid=='skyline-r33' and name=='gray.001') or (vid=='bmw-e36' and name in ['BMWE36_felgen','wheel_19a']) or (vid=='supra-mk4' and name=='esta80_chargespeed_wheel') or (vid=='bmw-m3-e92' and name=='e92_wheel_05a') or (vid=='porsche-gt3-rs' and 'wheels_chrome' in name)
 if paint:mat.name='BodyPaint'
 elif rim:mat.name='MachinedAlloy'
 elif ('Scene_-_Root' in name and vid!='bmw-e39') or (vid=='bmw-e39' and name in ['tire_protector','tire_left_L']):mat.name='TyreRubber'
 bsdf=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None) if mat.use_nodes else None
 if bsdf and paint:bsdf.inputs['Coat Weight'].default_value=.8;bsdf.inputs['Coat Roughness'].default_value=.08;bsdf.inputs['Roughness'].default_value=.2
 if bsdf and re.search('rubbertrim|rubber|plastic_exterior$',name,re.I) and not bsdf.inputs['Base Color'].is_linked:
  bsdf.inputs['Base Color'].default_value=(.003,.003,.004,1);bsdf.inputs['Metallic'].default_value=0;bsdf.inputs['Roughness'].default_value=.85
# Deduplicate truly identical shaders before merging geometry.
canonical={}
for mat in list(bpy.data.materials):
 if not mat.use_nodes:continue
 bsdf=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
 if not bsdf:continue
 signature=[]
 for socket in bsdf.inputs:
  if socket.is_linked:signature.append((socket.name,tuple((l.from_node.type,getattr(getattr(l.from_node,'image',None),'name',''),l.from_socket.name) for l in socket.links)))
  else:
   v=socket.default_value
   if isinstance(v,(int,float)):v=round(v,4)
   elif not isinstance(v,str):
    try:v=tuple(round(x,4) for x in v)
    except:continue
   signature.append((socket.name,v))
 key=(mat.surface_render_method,tuple(signature),'paint' if mat.name=='BodyPaint' else 'rim' if mat.name=='MachinedAlloy' else 'tyre' if mat.name=='TyreRubber' else '')
 if key in canonical:mat.user_remap(canonical[key])
 else:canonical[key]=mat
groups={}
for o in meshes:
 name=o.name.lower();wheel=bool(re.search(r'wheel|scene_-_root|brakedisc|tire|tyre',name))
 if vid=='bmw-e39' and 'texture_2_brakedisc' in name:wheel=True
 fixed=bool(re.search(r'caliper|tormoz2|glossblack|texture_2_suports|amdb11_misc',name)) or (vid=='supra-mk4' and 'wheel pl' in name and '\ufffd' in name)
 if wheel and not fixed:parent=min(wheels,key=lambda p:(centre(o)-p[1]).length)[0]
 elif hood and o in hoods:parent=hood
 else:parent=root
 matrix=o.matrix_world.copy();o.parent=parent;o.matrix_world=matrix
 tris=sum(len(p.vertices)-2 for p in o.data.polygons)
 if tris>350:
  paint=any(m and m.name=='BodyPaint' for m in o.data.materials)
  new_fleet=vid in ['bmw-e39','bmw-m4-f82','skyline-r33','bmw-e36']
  ratio=(.20 if wheel else .34 if paint else .20) if new_fleet else (.24 if wheel else .6 if paint else .30)
  bpy.context.view_layer.objects.active=o;mod=o.modifiers.new('Mobile reduction','DECIMATE');mod.ratio=ratio;bpy.ops.object.modifier_apply(modifier=mod.name)
 mat=o.data.materials[0] if o.data.materials else None;groups.setdefault((parent,mat),[]).append(o)
for (parent,mat),objects in groups.items():
 bpy.ops.object.select_all(action='DESELECT')
 for o in objects:o.select_set(True)
 bpy.context.view_layer.objects.active=objects[0]
 if len(objects)>1:bpy.ops.object.join()
 o=bpy.context.view_layer.objects.active;o.name=parent.name+'_'+(mat.name if mat else 'Detail')
for img in bpy.data.images:
 if img.size[0] and max(img.size)>1024:
  ratio=1024/max(img.size);img.scale(max(1,round(img.size[0]*ratio)),max(1,round(img.size[1]*ratio)))
bpy.ops.export_scene.gltf(filepath=output,export_format='GLB',export_extras=True,export_image_format='AUTO',export_jpeg_quality=85)
# Gzip is decoded natively by browsers; no custom GPU compression extension needed.
with open(output,'rb') as f,gzip.open(output+'.gz','wb',compresslevel=9) as g:g.write(f.read())
print('PREPARED',vid,sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in bpy.context.scene.objects if o.type=='MESH'),'triangles',len([o for o in bpy.context.scene.objects if o.type=='MESH']),'meshes',os.path.getsize(output+'.gz'),'bytes')
os.unlink(output)
