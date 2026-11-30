"""Blender -b --python tools/prepare_uploaded_fleet.py -- SOURCE_DIRECTORY [vehicle-id ...]."""
import bpy,bmesh,sys,re,math,gzip,pathlib,numpy as np
from mathutils import Vector,Matrix
args=sys.argv[sys.argv.index('--')+1:];base=pathlib.Path(args[0]);selected=set(args[1:])
CONFIG=[
 ('porsche-930','porsche_930_converted.glb',r'_30_tire',{'paint'},{'_30_rim'},False),
 ('toyota-ae86','toyota_ae86_sprinter_trueno_zenki.glb',r'TireMaterial',{'Primary'},{'RimMaterial'},False),
 ('bmw-m3-e30','free_bmw_m3_e30.glb',r'BMW_E30_M3_TIRE',{'BMW_E30_M3_PAINT'},{'BMW_E30_M3_RIM'},False),
 ('skyline-r35','nissan_skyline_gtr_r35.glb',r'Scene_-_Root.002',{'r35_paint','r35_paint.001'},{'r35_wheel_05a'},False),
 ('bmw-m3-e46','bmw_m3_gtr_e46_street_acschnitzer_blackedition.glb',r'tireprotector',{'BMW_M3_GTR_E46_Street_ACschnitzer_BlackEdition_by_Alex_Ka','bodyblack'},{'rim2'},False),
 ('ford-raptor','ford_f150_raptor(1).glb',r'vehicle_generic_tyrewallblack.00',{'vehicle_generic_smallspecmap__PAINT_1_.005'},set(),True),
 ('golf-mk7','vw_golf_gti_mk7__www.vecarz.com(1).glb',r'EXT_tyre',{'Carpaint'},{'wheels_silver'},False),
 ('nissan-300zx','nissan_fairlady_300zx_z32_1989(1).glb',r'rubber.001',{'Material.001'},{'Material.004'},False),
]
for vid,filename,tyrepattern,paints,rims,reverse in CONFIG:
 if selected and vid not in selected:continue
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(base/filename))
 meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
 for o in meshes:
  m=o.matrix_world.copy();o.parent=None;o.matrix_world=m
 for o in meshes:o.data.transform(o.matrix_world);o.matrix_world=Matrix.Identity(4)
 for o in list(bpy.context.scene.objects):
  if o.type!='MESH':bpy.data.objects.remove(o,do_unlink=True)
 for o in list(meshes):
  unwanted={'back','floor','carshadow'} if vid=='bmw-m3-e46' else {'material_0'} if vid=='porsche-930' else set()
  if any(m and m.name in unwanted for m in o.data.materials):meshes.remove(o);bpy.data.objects.remove(o,do_unlink=True)
 bpy.context.view_layer.update()
 def centre(o):return sum((Vector(v) for v in o.bound_box),Vector())/8
 def matname(o):return o.data.materials[0].name if o.data.materials else ''
 if vid in {'bmw-m3-e46','nissan-300zx'}:
  wheelmats={'tireprotector','tireside','rim2','rimbolts','rimlogo','brakedisc','material'} if vid=='bmw-m3-e46' else {'rubber.001','Material.004','brake_disc','nothing.'}
  for o in list(meshes):
   if matname(o) not in wheelmats:continue
   mid=centre(o)
   for sx in [-1,1]:
    for sy in [-1,1]:
     copy=o.copy();copy.data=o.data.copy();bpy.context.collection.objects.link(copy)
     bm=bmesh.new();bm.from_mesh(copy.data);bmesh.ops.delete(bm,geom=[v for v in bm.verts if (v.co.x-mid.x)*sx<0 or (v.co.y-mid.y)*sy<0],context='VERTS');bm.to_mesh(copy.data);bm.free()
     if len(copy.data.polygons):meshes.append(copy)
     else:bpy.data.objects.remove(copy,do_unlink=True)
   meshes.remove(o);bpy.data.objects.remove(o,do_unlink=True)
 bpy.context.view_layer.update();anchors=[o for o in meshes if re.search(tyrepattern,matname(o))]
 assert len(anchors)==4,(vid,'Expected four tyres',len(anchors))
 positions=[centre(o) for o in anchors];radius=[max(max(v[i] for v in o.bound_box)-min(v[i] for v in o.bound_box) for i in [1,2])/2 for o in anchors];assignments={}
 for o in meshes:
  m=matname(o);c=centre(o);i=min(range(4),key=lambda i:(c-positions[i]).length);close=(c-positions[i]).length<radius[i]*.9
  wheel=o in anchors or (close and re.search('rim|wheel|brake.?disc|tire|tyre',o.name+' '+m,re.I) and not re.search('caliper|suport|steer|swheel',o.name+' '+m,re.I))
  if vid in {'bmw-m3-e46','nissan-300zx'} and m in wheelmats:wheel=True
  assignments[o]=i if wheel else None
 for i,tyre in enumerate(anchors):
  pts=np.array([tuple(v.co-positions[i]) for v in tyre.data.vertices]);vals,vecs=np.linalg.eigh(pts.T@pts);axis=vecs[:,0]
  if axis[0]<0:axis=-axis
  yaw=math.atan2(axis[1],axis[0]);rotation=Matrix.Translation(positions[i])@Matrix.Rotation(-yaw,4,'Z')@Matrix.Translation(-positions[i])
  for o in meshes:
   if assignments[o]==i:o.data.transform(rotation)
 if reverse:
  for o in meshes:o.data.transform(Matrix.Rotation(math.pi,4,'Z'))
 bpy.context.view_layer.update();positions=[centre(o) for o in anchors]
 root=bpy.data.objects.new('ScraplinePreparedVehicle',None);bpy.context.collection.objects.link(root);root['preparedAsset']='uploaded-mobile-'+vid+'-v1';root['vehicleId']=vid;pivots=[]
 for i,p in enumerate(positions):
  pivot=bpy.data.objects.new('Tire'+str(i),None);bpy.context.collection.objects.link(pivot);pivot.parent=root;pivot.location=p;pivot['preparedWheelCentre']=True;pivot['preparedWheelAxis']=[1.,0.,0.];pivots.append(pivot)
 bpy.context.view_layer.update()
 for mat in bpy.data.materials:
  original=mat.name
  if original in paints:mat.name='BodyPaint' if not bpy.data.materials.get('BodyPaint') else 'BodyPaintSecondary'
  elif original in rims:mat.name='MachinedAlloy'
  elif re.search(tyrepattern,original):mat.name='TyreRubber'
 total=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in meshes);ratio=min(.65,76000/max(1,total));groups={}
 for o in meshes:
  parent=pivots[assignments[o]] if assignments[o] is not None else root;m=o.matrix_world.copy();o.parent=parent;o.matrix_world=m
  if len(o.data.polygons)>200:
   bpy.context.view_layer.objects.active=o;mod=o.modifiers.new('Mobile reduction','DECIMATE');mod.ratio=ratio;bpy.ops.object.modifier_apply(modifier=mod.name)
  mat=o.data.materials[0] if o.data.materials else None;groups.setdefault((parent,mat),[]).append(o)
 for (parent,mat),objs in groups.items():
  bpy.ops.object.select_all(action='DESELECT')
  for o in objs:o.select_set(True)
  bpy.context.view_layer.objects.active=objs[0]
  if len(objs)>1:bpy.ops.object.join()
  bpy.context.view_layer.objects.active.name=parent.name+'_'+(mat.name if mat else 'Detail')
 for img in bpy.data.images:
  if img.size[0] and max(img.size)>512:
   ratio=512/max(img.size);img.scale(max(1,round(img.size[0]*ratio)),max(1,round(img.size[1]*ratio)))
 output=pathlib.Path('game/assets')/(vid.replace('-','_')+'.glb');bpy.ops.export_scene.gltf(filepath=str(output.resolve()),export_format='GLB',export_extras=True,export_image_format='AUTO')
 # Deterministic gzip prevents timestamps creating needless asset revisions.
 with output.open('rb') as f,open(str(output)+'.gz','wb') as sink:
  with gzip.GzipFile(fileobj=sink,mode='wb',compresslevel=9,mtime=0,filename='') as g:g.write(f.read())
 output.unlink();print('PREPARED',vid,pathlib.Path(str(output)+'.gz').stat().st_size,flush=True)
