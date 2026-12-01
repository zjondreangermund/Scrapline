"""blender -b --python tools/prepare_seven_cars.py -- manifest.json [id ...]
Manifest records input paths, dimensions, provenance and material selectors.
"""
import bpy,bmesh,sys,json,re,math,gzip,pathlib,struct,numpy as np
from mathutils import Vector,Matrix
args=sys.argv[sys.argv.index('--')+1:];specs=json.loads(pathlib.Path(args[0]).read_text());chosen=set(args[1:])
for cfg in specs:
 vid=cfg['id']
 if chosen and vid not in chosen:continue
 source=pathlib.Path(cfg['input'])
 # Freeze Camaro authored animation at its closed door/hood endpoints.
 if vid=='camaro-ss-1967':
  raw=source.read_bytes();n=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+n]);binary=raw[28+n:]
  for anim in doc.get('animations',[]):
   for ch in anim['channels']:
    if ch['target']['path']!='rotation':continue
    a=doc['accessors'][anim['samplers'][ch['sampler']]['output']];v=doc['bufferViews'][a['bufferView']];off=v.get('byteOffset',0)+a.get('byteOffset',0)+(a['count']-1)*16;doc['nodes'][ch['target']['node']]['rotation']=list(struct.unpack_from('<4f',binary,off))
  doc.pop('animations',None);j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*((-len(j))%4);source=pathlib.Path('/tmp/camaro_closed.glb');source.write_bytes(struct.pack('<III',0x46546c67,2,12+8+len(j)+8+len(binary))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(binary),0x004e4942)+binary)
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(source));meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
 for o in meshes:m=o.matrix_world.copy();o.parent=None;o.matrix_world=m
 for o in meshes:o.data.transform(o.matrix_world);o.matrix_world=Matrix.Identity(4)
 for o in list(bpy.context.scene.objects):
  if o.type!='MESH':bpy.data.objects.remove(o,do_unlink=True)
 if vid in {'golf-clubsport-mk7','honda-s2000'}:
  for o in list(meshes):
   if o.name=='Icosphere':meshes.remove(o);bpy.data.objects.remove(o,do_unlink=True)
 bpy.context.view_layer.update()
 def bounds(objs):
  p=[Vector(v) for o in objs for v in o.bound_box];return Vector(tuple(min(v[i] for v in p) for i in range(3))),Vector(tuple(max(v[i] for v in p) for i in range(3)))
 def centre(o):a,b=bounds([o]);return (a+b)/2
 def mat(o):return o.data.materials[0].name if o.data.materials else ''
 lo,hi=bounds(meshes);factor=cfg['length']/(hi.y-lo.y);mid=(hi+lo)/2;transform=Matrix.Diagonal((factor,factor,factor,1))@Matrix.Translation(Vector((-mid.x,-mid.y,-lo.z)))
 for o in meshes:
  o.data=o.data.copy();o.data.transform(transform)
  if cfg.get('reverse'):o.data.transform(Matrix.Rotation(math.pi,4,'Z'))
 bpy.context.view_layer.update();spinning=[]
 for o in list(meshes):
  tagged=re.search(cfg['tyre'],mat(o),re.I) or re.search(cfg['rim'],mat(o),re.I) or re.search(r'tyre|tire|rim|wheel|disk|brakedisc',o.name+' '+mat(o),re.I)
  if cfg.get('wheelObjects') and not re.search(cfg['wheelObjects'],o.name):tagged=False
  if not tagged or re.search(r'steering|steerwheel|caliper|calliper|breaks|brake_[fr]|Int_',o.name,re.I):continue
  # Wheel-labelled parts that span the model are split at the chassis axes.
  for sx in [-1,1]:
   for sy in [-1,1]:
    copy=o.copy();copy.data=o.data.copy();bpy.context.collection.objects.link(copy);bm=bmesh.new();bm.from_mesh(copy.data);bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.x*sx<0 or v.co.y*sy<0],context='VERTS');bm.to_mesh(copy.data);bm.free()
    if len(copy.data.polygons):meshes.append(copy);spinning.append(copy)
    else:bpy.data.objects.remove(copy,do_unlink=True)
  meshes.remove(o);bpy.data.objects.remove(o,do_unlink=True)
 bpy.context.view_layer.update();anchors=[];positions=[]
 for sx in [-1,1]:
  for sy in [-1,1]:
   parts=[o for o in spinning if re.search(cfg['tyre'],mat(o),re.I) and centre(o).x*sx>0 and centre(o).y*sy>0];assert parts,(vid,'missing tyre',sx,sy);a,b=bounds(parts);positions.append((a+b)/2);anchors.append(parts)
 assignments={}
 for o in meshes:
  c=centre(o);i=min(range(4),key=lambda i:(c-positions[i]).length);r=(bounds(anchors[i])[1]-bounds(anchors[i])[0]).z/2
  assignments[o]=i if o in spinning and (c-positions[i]).length<r*1.05 else None
 # Infer each axle from tyre geometry only; never let asymmetric rim detail tilt it.
 for i,parts in enumerate(anchors):
  pts=np.array([tuple(v.co-positions[i]) for o in parts for v in o.data.vertices]);_,vecs=np.linalg.eigh(pts.T@pts);axis=Vector(vecs[:,0]);axis=axis if axis.x>=0 else -axis;rotation=axis.rotation_difference(Vector((1,0,0))).to_matrix().to_4x4();rotation=Matrix.Translation(positions[i])@rotation@Matrix.Translation(-positions[i])
  for o in meshes:
   if assignments[o]==i:o.data.transform(rotation)
 root=bpy.data.objects.new('ScraplinePreparedVehicle',None);bpy.context.collection.objects.link(root);root['preparedAsset']='seven-mobile-'+vid+'-v1';root['vehicleId']=vid
 for k,v in cfg['meta'].items():root[k]=v
 pivots=[]
 for i,p in enumerate(positions):
  o=bpy.data.objects.new('Tire'+str(i),None);bpy.context.collection.objects.link(o);o.parent=root;o.location=p;o['preparedWheelCentre']=True;o['preparedWheelAxis']=[1.,0.,0.];pivots.append(o)
 bpy.context.view_layer.update()
 for m in bpy.data.materials:
  n=m.name
  if re.search(cfg['paint'],n,re.I):m.name='BodyPaint' if not bpy.data.materials.get('BodyPaint') else 'BodyPaintSecondary'
  elif not cfg.get('wheelObjects') and re.search(cfg['tyre'],n,re.I):m.name='TyreRubber'
  elif not cfg.get('wheelObjects') and re.search(cfg['rim'],n,re.I):m.name='MachinedAlloy'
 if cfg.get('wheelObjects'):
  copies={}
  for o in meshes:
   if assignments[o] is None:continue
   for slot in o.material_slots:
    m=slot.material
    if not m:continue
    label='TyreRubber' if re.search(cfg['tyre'],m.name,re.I) else 'MachinedAlloy' if re.search(cfg['rim'],m.name,re.I) else None
    if label:
     if m not in copies:copies[m]=m.copy();copies[m].name=label
     slot.material=copies[m]
 total=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in meshes);ratio=min(1,70000/max(1,total));groups={}
 for o in meshes:
  parent=pivots[assignments[o]] if assignments[o] is not None else root;m=o.matrix_world.copy();o.parent=parent;o.matrix_world=m
  if len(o.data.polygons)>150:
   bpy.context.view_layer.objects.active=o;mod=o.modifiers.new('Mobile reduction','DECIMATE');mod.ratio=ratio;bpy.ops.object.modifier_apply(modifier=mod.name)
  material=o.data.materials[0] if o.data.materials else None;groups.setdefault((parent,material),[]).append(o)
 # Merge identical simple materials to keep Camaro draw calls bounded.
 canonical={}
 for m in list(bpy.data.materials):
  if m.name.startswith(('BodyPaint','TyreRubber','MachinedAlloy')):continue
  nodes=m.node_tree.nodes if m.use_nodes else [];bs=next((n for n in nodes if n.type=='BSDF_PRINCIPLED'),None)
  if bs and not any(n.type=='TEX_IMAGE' for n in nodes):
   key=tuple(round(x,3) for x in bs.inputs['Base Color'].default_value)+(round(bs.inputs['Metallic'].default_value,2),round(bs.inputs['Roughness'].default_value,2),m.surface_render_method)
   if key in canonical:m.user_remap(canonical[key])
   else:canonical[key]=m
 groups={}
 for o in meshes:groups.setdefault((o.parent,o.data.materials[0] if o.data.materials else None),[]).append(o)
 for (parent,m),objs in groups.items():
  bpy.ops.object.select_all(action='DESELECT')
  for o in objs:o.select_set(True)
  bpy.context.view_layer.objects.active=objs[0]
  if len(objs)>1:bpy.ops.object.join()
  bpy.context.view_layer.objects.active.name=parent.name+'_'+(m.name if m else 'Detail')
 for img in bpy.data.images:
  if img.size[0] and max(img.size)>256:
   f=256/max(img.size);img.scale(max(1,round(img.size[0]*f)),max(1,round(img.size[1]*f)))
 output=pathlib.Path('game/assets')/(vid.replace('-','_')+'.glb');bpy.ops.export_scene.gltf(filepath=str(output.resolve()),export_format='GLB',export_extras=True,export_image_format='AUTO',export_animations=False)
 with open(str(output)+'.gz','wb') as sink:
  with gzip.GzipFile(fileobj=sink,mode='wb',compresslevel=9,mtime=0,filename='') as z:z.write(output.read_bytes())
 output.unlink();print('PREPARED',vid,pathlib.Path(str(output)+'.gz').stat().st_size,flush=True)
