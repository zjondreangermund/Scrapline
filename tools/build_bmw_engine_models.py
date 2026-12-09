"""Original, modular game interpretations of BMW S54/S65 layouts (not OEM CAD).
Run: blender -b -t 4 --python tools/build_bmw_engine_models.py -- <repo-root>
Geometry follows manufacturer layout references; dimensions/fittings are artist estimates.
"""
import bpy, math, sys, os, json, gzip, hashlib, random
from mathutils import Vector
from pathlib import Path
ROOT=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else Path.cwd()
OUT=ROOT/'web/track-test/customs/engine-assets'; PREVIEW=ROOT/'docs/engine-models'
OUT.mkdir(parents=True,exist_ok=True);PREVIEW.mkdir(parents=True,exist_ok=True)
random.seed(2026)
MAT={};PARTS={};ENGINE=''

def material(name,color,metal=.0,rough=.5):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 # Microscopic cast/paint roughness is used in the renders; exported PBR stays inexpensive.
 if name in ['Cast aluminium','Black wrinkle coating','Cast iron']:
  tex=m.node_tree.nodes.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=190;tex.inputs['Detail'].default_value=2
  bump=m.node_tree.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.12;bump.inputs['Distance'].default_value=.00065
  m.node_tree.links.new(tex.outputs['Fac'],bump.inputs['Height']);m.node_tree.links.new(bump.outputs['Normal'],bs.inputs['Normal'])
 return m

def init():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for block in list(bpy.data.materials):bpy.data.materials.remove(block)
 global MAT,PARTS;PARTS={}
 MAT={
  'cast':material('Cast aluminium',(.48,.51,.53),.68,.43),
  'iron':material('Cast iron',(.12,.135,.14),.5,.56),
  'black':material('Black wrinkle coating',(.018,.023,.027),.25,.43),
  'rubber':material('Rubber and polymer',(.012,.016,.018),.02,.68),
  'steel':material('Machined steel',(.35,.39,.43),.86,.25),
  'chrome':material('Zinc plated fasteners',(.64,.68,.72),.90,.24),
  'gold':material('Heat aged stainless',(.42,.29,.16),.85,.33),
  'copper':material('Copper electrical winding',(.46,.15,.055),.72,.32),
  'accent':material('Identification lettering',(.74,.77,.78),.65,.30),
  'blue':material('Connector locking tabs',(.025,.12,.23),.12,.40)
 }

def track(obj,part,mat='cast',smooth=True):
 obj.name=part+'_'+str(len(PARTS.get(part,[])));obj.data.materials.append(MAT[mat]);PARTS.setdefault(part,[]).append(obj)
 if obj.type=='MESH':
  for poly in obj.data.polygons:poly.use_smooth=smooth
 return obj

def rounded(part,loc,size,mat='cast',radius=.01,rot=None):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if radius:
  mod=o.modifiers.new('Machined edge radii','BEVEL');mod.width=min(radius,min(size)*.40);mod.segments=3
  bpy.ops.object.modifier_apply(modifier=mod.name)
 if rot:o.rotation_euler=rot
 return track(o,part,mat)

def cyl(part,loc,radius,depth,mat='steel',axis=(0,0,1),vertices=24,radius2=None):
 bpy.ops.mesh.primitive_cone_add(vertices=vertices,radius1=radius,radius2=radius if radius2 is None else radius2,depth=depth,location=loc)
 o=bpy.context.object;o.rotation_euler=Vector(axis).to_track_quat('Z','Y').to_euler();return track(o,part,mat)

def ring(part,loc,radius,wire=.004,mat='steel',axis=(0,0,1),segments=32):
 bpy.ops.mesh.primitive_torus_add(major_radius=radius,minor_radius=wire,major_segments=segments,minor_segments=6,location=loc)
 o=bpy.context.object;o.rotation_euler=Vector(axis).to_track_quat('Z','Y').to_euler();return track(o,part,mat)

def tube(part,points,radius=.012,mat='steel',sides=8,resolution=7,closed=False):
 c=bpy.data.curves.new(part,'CURVE');c.dimensions='3D';c.resolution_u=resolution;c.bevel_depth=radius;c.bevel_resolution=1
 spline=c.splines.new('BEZIER');spline.bezier_points.add(len(points)-1);spline.use_cyclic_u=closed
 for v,p in zip(spline.bezier_points,points):v.co=p;v.handle_left_type='AUTO';v.handle_right_type='AUTO'
 o=bpy.data.objects.new(part,c);bpy.context.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True)
 bpy.ops.object.convert(target='MESH');o=bpy.context.object;track(o,part,mat);o.select_set(False);return o

def bolt(part,loc,axis=(0,0,1),radius=.0045):
 return cyl(part,loc,radius,.0055,'chrome',axis,6)

def label(text,loc,size=.020,rotation=(0,0,0),part='ValveCover'):
 c=bpy.data.curves.new('Raised cast lettering','FONT');c.body=text;c.size=size;c.extrude=.0007;c.align_x='CENTER';c.align_y='CENTER'
 o=bpy.data.objects.new('Engine identification',c);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=rotation;bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o=bpy.context.object;track(o,part,'accent');o.select_set(False)

def loft(part,sections,mat='black'):
 # Smooth-sided tapered casting/plenum with elliptical cross sections along X.
 vertices=[];faces=[];n=24
 for x,y,z,ry,rz in sections:
  for j in range(n):
   a=j*math.tau/n;vertices.append((x,y+math.cos(a)*ry,z+math.sin(a)*rz))
 for i in range(len(sections)-1):
  for j in range(n):a=i*n+j;b=i*n+(j+1)%n;faces.append((a,b,b+n,a+n))
 faces.append(tuple(reversed(range(n))));faces.append(tuple((len(sections)-1)*n+j for j in range(n)))
 mesh=bpy.data.meshes.new(part);mesh.from_pydata(vertices,[],faces);mesh.update();o=bpy.data.objects.new(part,mesh);bpy.context.collection.objects.link(o);return track(o,part,mat)

def ports_block(part,loc,size,bores,mat):
 o=rounded(part,loc,size,mat,.012)
 # Real open bores; the visible block is not an opaque box over the pistons.
 for x,y,z,r in bores:
  bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=r,depth=.40,location=(x,y,z))
  cutter=bpy.context.object;bpy.context.view_layer.objects.active=o;mod=o.modifiers.new('Cylinder aperture','BOOLEAN');mod.operation='DIFFERENCE';mod.solver='EXACT';mod.object=cutter
  bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(cutter,do_unlink=True)
 return o

def internals(xs,bank_y=0,bank_angle=0):
 # Artist-scale rotating assembly: individually named piston, rod, bearing and valve groups.
 for i,x in enumerate(xs):
  cyl('Piston',(x,bank_y,.425),.039,.042,'cast',axis=(0,-math.sin(bank_angle),math.cos(bank_angle)))
  for dz in [-.010,0,.010]:ring('PistonRing',(x,bank_y-math.sin(bank_angle)*dz,.425+math.cos(bank_angle)*dz),.039,.0014,'steel',axis=(0,-math.sin(bank_angle),math.cos(bank_angle)),segments=24)
  start=Vector((x,0,.27));end=Vector((x,bank_y,.405));rod=rounded('ConnectingRod',(start+end)/2,(.020,.018,(end-start).length),'steel',.007);rod.rotation_euler=(end-start).to_track_quat('Z','Y').to_euler()
  ring('ConnectingRod',(x,0,.27),.023,.006,'steel',axis=(1,0,0),segments=24)
  ring('Bearing',(x,0,.27),.026,.004,'gold',axis=(1,0,0),segments=24)
  for side in [-1,1]:
   cyl('ValveStem',(x,bank_y+side*.043,.54),.004,.07,'steel',vertices=10)
   cyl('ValveStem',(x,bank_y+side*.043,.507),.013,.006,'steel',vertices=14)
   for j in range(4):ring('ValveSpring',(x,bank_y+side*.043,.55+j*.007),.008,.0015,'steel',segments=12)
 for side in [-1,1]:
  cyl('Camshaft',((xs[0]+xs[-1])/2,bank_y+side*.055,.572),.009,xs[-1]-xs[0]+.10,'steel',(1,0,0),16)
  for x in xs:cyl('CamLobe',(x,bank_y+side*.055,.574),.017,.012,'steel',(1,0,0),16)
 if bank_y<=0:
  cyl('Crankshaft',((xs[0]+xs[-1])/2,0,.27),.019,xs[-1]-xs[0]+.16,'steel',(1,0,0),20)
  for i,x in enumerate(xs):cyl('Crankshaft',(x,0,.27),.045,.022,'steel',(1,0,0),20)


def accessories(length,vee=False):
 front=-length/2-.035
 # Timing chest, cast channels, seal outlines and bolted front accessory drive.
 rounded('TimingCover',(front,.0,.38),(.045,.27 if not vee else .40,.30),'cast',.025)
 for y,z,r in [(0,.23,.082),(-.13,.40,.055),(.14,.43,.050),(0,.52,.045)]:
  cyl('AccessoryPulley',(front-.045,y,z),r,.029,'black',(1,0,0),32)
  for d in [-.012,0,.012]:ring('AccessoryPulley',(front-.045+d,y,z),r,.002,'steel',(1,0,0),32)
  bolt('AccessoryPulley',(front-.063,y,z),(1,0,0),.009)
 tube('DriveBelt',[(front-.044,0,.14),(front-.044,-.18,.22),(front-.044,-.18,.42),(front-.044,0,.57),(front-.044,.19,.46),(front-.044,.15,.32)],.007,'rubber',closed=True)
 # Ventilated alternator with visible copper stator and radial cooling fins.
 pos=(front+.015,-.19,.35)
 cyl('AlternatorBody',pos,.061,.10,'cast',(1,0,0),32)
 for j in range(12):
  a=j*math.tau/12
  rounded('AlternatorVent',(pos[0]-.048,pos[1]+math.cos(a)*.049,pos[2]+math.sin(a)*.049),(.020,.008,.026),'black',.002,rot=(a,0,0))
 ring('AlternatorBody',(pos[0]-.025,pos[1],pos[2]),.046,.010,'copper',(1,0,0),24)
 # Oil filter housing, starter, coolant stubs and a real drain fastener.
 cyl('OilFilterHousing',(front+.08,.18,.43),.040,.15,'cast')
 cyl('OilFilterCap',(front+.08,.18,.509),.043,.018,'black',vertices=24)
 for j in range(8):
  a=j*math.tau/8;rounded('OilFilterCap',(front+.08+math.cos(a)*.037,.18+math.sin(a)*.037,.513),(.008,.008,.012),'black',.002)
 cyl('StarterMotor',(length/2-.08,-.12,.27),.036,.13,'black',(1,0,0),24)
 cyl('StarterMotor',(length/2-.15,-.12,.27),.039,.022,'cast',(1,0,0),24)
 tube('CoolantHose',[(front+.09,-.11,.51),(front-.04,-.18,.55),(front-.12,-.20,.50)],.014,'rubber')
 bolt('SumpDrain',(length*.2,0,.115),radius=.010)
 # Bellhousing ring and flywheel are engine-side components, no full transmission.
 rear=length/2+.025
 cyl('Bellhousing',(rear,0,.27),.145,.06,'cast',(1,0,0),40,radius2=.125)
 cyl('Flywheel',(rear+.038,0,.27),.127,.018,'steel',(1,0,0),48)
 for j in range(48):
  a=j*math.tau/48;rounded('Flywheel',(rear+.04,math.cos(a)*.125,.27+math.sin(a)*.125),(.018,.008,.008),'steel',.001,rot=(a,0,0))
 for j in range(8):
  a=j*math.tau/8;bolt('Flywheel',(rear+.052,math.cos(a)*.047,.27+math.sin(a)*.047),(1,0,0))


def build_s54():
 length=.70;xs=[(i-2.5)*.098 for i in range(6)]
 ports_block('EngineBlock',(0,0,.36),(.69,.24,.24),[(x,0,.45,.042)for x in xs],'iron')
 rounded('SumpFlange',(0,0,.226),(.71,.30,.022),'cast',.007)
 loft('Sump',[(-.36,0,.18,.13,.035),(-.30,0,.145,.14,.055),(.16,0,.145,.14,.055),(.32,0,.18,.13,.04)],'cast')
 for x in [-.30,-.15,0,.15,.30]:
  for y in [-.14,.14]:bolt('SumpFlange',(x,y,.239))
 ports_block('CylinderHead',(0,0,.523),(.73,.31,.102),[(x,0,.57,.040)for x in xs],'cast')
 rounded('HeadGasket',(0,0,.471),(.718,.306,.007),'steel',.001)
 rounded('ValveCover',(0,0,.623),(.748,.31,.092),'black',.027)
 # Recessed spark plug channel: six ignition modules, bordered by long raised cast ribs.
 rounded('ValveCover',(0,0,.668),(.61,.065,.010),'rubber',.006)
 for x in xs:
  rounded('IgnitionCoil',(x,0,.678),(.068,.042,.023),'black',.007)
  rounded('IgnitionLead',(x,-.045,.674),(.026,.031,.014),'rubber',.004)
  for y in [-.135,.135]:bolt('ValveCover',(x,y,.668))
 for y in [-.104,-.079,.078,.104]:rounded('ValveCover',(0,y,.670),(.59,.003,.006),'accent',.001)
 label('M POWER',(.03,.115,.678),.022)
 cyl('OilFillerCap',(.255,-.082,.683),.027,.015,'black',vertices=24)
 # Six individually separated throttles with metal sleeves and rubber couplers.
 for x in xs:
  cyl('ThrottleBody',(x,.205,.531),.034,.105,'cast',(0,1,0),24)
  ring('ThrottleClamp',(x,.25,.531),.034,.003,'steel',(0,1,0),24)
  tube('IntakeRunner',[(x,.257,.53),(x,.31,.54),(x,.35,.50)],.030,'black')
  rounded('FuelInjector',(x,.177,.581),(.016,.025,.035),'black',.004)
  rounded('FuelConnector',(x,.18,.604),(.012,.018,.015),'blue',.002)
 tube('FuelRail',[(-.32,.162,.60),(.31,.162,.60)],.010,'steel')
 tube('ThrottleLinkage',[(-.30,.20,.565),(.30,.20,.565)],.0035,'steel')
 loft('IntakePlenum',[(-.36,.365,.49,.062,.063),(-.28,.365,.49,.095,.091),(.17,.365,.49,.095,.091),(.31,.355,.50,.065,.070)],'black')
 for x in [-.25,-.10,.05,.20]:rounded('IntakePlenum',(x,.36,.58),(.012,.10,.007),'black',.003)
 tube('IntakeDuct',[(-.32,.365,.49),(-.43,.37,.49),(-.46,.31,.43)],.053,'rubber')
 ring('IntakeDuct',(-.43,.35,.47),.055,.003,'steel',(1,0,0))
 # Six formed primary exhaust tubes, merging into two three-cylinder collectors.
 for i,x in enumerate(xs):
  collector=-.14 if i<3 else .18
  tube('ExhaustHeader',[(x,-.16,.53),(x,-.235,.50),(x,-.30,.40),(collector,-.32,.27)],.020,'gold',resolution=9)
  rounded('ExhaustFlange',(x,-.162,.53),(.071,.012,.063),'steel',.006)
  for z in [.506,.554]:bolt('ExhaustFlange',(x,-.171,z),(0,1,0),.0035)
 for x in [-.14,.18]:cyl('ExhaustCollector',(x,-.32,.23),.034,.10,'gold')
 # Cast block ribs, small freeze plugs and oil return pipes make the side readable.
 for x in xs:
  for side in [-1,1]:
   rounded('BlockCastingRib',(x,side*.122,.356),(.012,.015,.15),'iron',.004)
   cyl('CorePlug',(x,side*.132,.383),.020,.006,'steel',(0,1,0),20)
 tube('WiringLoom',[(-.30,-.072,.684),(-.32,-.08,.65),(-.26,-.10,.59),(.24,-.10,.59)],.006,'rubber')
 rounded('VANOSHousing',(-.395,0,.57),(.087,.27,.13),'cast',.024)
 for y in [-.075,.075]:cyl('VANOSSolenoid',(-.442,y,.565),.024,.035,'steel',(1,0,0),20)
 internals(xs);accessories(length)


def build_s65():
 length=.53;xs=[(i-1.5)*.106 for i in range(4)]
 # Wide crankcase and genuinely separate, angled cylinder banks.
 rounded('EngineBlock',(0,0,.34),(.54,.33,.25),'cast',.025)
 loft('Sump',[(-.29,0,.18,.15,.04),(-.23,0,.145,.18,.06),(.15,0,.145,.18,.06),(.28,0,.19,.14,.035)],'cast')
 for side in [-1,1]:
  angle=-side*math.pi/4
  rounded('CylinderBank',(0,side*.13,.443),(.53,.20,.18),'cast',.018,rot=(angle,0,0))
  rounded('CylinderHead',(0,side*.213,.536),(.57,.24,.11),'cast',.020,rot=(angle,0,0))
  rounded('HeadGasket',(0,side*.193,.512),(.56,.235,.006),'steel',.001,rot=(angle,0,0))
  rounded('ValveCover',(0,side*.258,.583),(.58,.24,.077),'black',.025,rot=(angle,0,0))
  for x in xs:
   rounded('IgnitionCoil',(x,side*.285,.617),(.074,.048,.027),'black',.007,rot=(angle,0,0))
   for off in [-.08,.08]:bolt('ValveCover',(x,side*(.258+off*.70),.624-off*.55))
   tube('ExhaustHeader',[(x,side*.29,.49),(x,side*.36,.47),(x,side*.40,.37),(.20,side*.40,.25)],.019,'gold',resolution=8)
   rounded('ExhaustFlange',(x,side*.29,.49),(.077,.012,.058),'steel',.005,rot=(angle,0,0))
   # Four throttle bodies per bank feed the shared central collector.
   cyl('ThrottleBody',(x,side*.106,.60),.031,.095,'cast',(0,-side*.7,.7),24)
   ring('ThrottleClamp',(x,side*.077,.632),.032,.0028,'steel',(0,-side*.7,.7),24)
   tube('IntakeRunner',[(x,side*.095,.615),(x,side*.069,.665),(x,side*.047,.69)],.028,'black')
   rounded('FuelInjector',(x,side*.15,.616),(.016,.023,.033),'black',.004)
  cyl('ExhaustCollector',(.20,side*.40,.23),.036,.11,'gold')
  tube('FuelRail',[(-.23,side*.15,.642),(.23,side*.15,.642)],.010,'steel')
  tube('WiringLoom',[(-.22,side*.30,.631),(.22,side*.30,.631),(.29,side*.23,.57)],.006,'rubber')
  # Raised model-specific lettering remains part of the cover, not a billboard texture.
  label('M V8',(0,side*.30,.64),.022,rotation=(angle,0,0))
  internals(xs,side*.092,angle)
 loft('IntakePlenum',[(-.33,0,.70,.14,.055),(-.25,0,.72,.19,.075),(.16,0,.72,.19,.075),(.27,0,.695,.15,.055)],'black')
 for x in [-.21,-.08,.05,.18]:rounded('IntakePlenum',(x,0,.787),(.009,.24,.007),'black',.003)
 label('M POWER',(0,0,.799),.030,part='IntakePlenum')
 cyl('OilFillerCap',(.19,-.30,.65),.027,.018,'black',vertices=24)
 tube('IntakeDuct',[(-.29,0,.70),(-.38,0,.68),(-.41,.06,.60)],.064,'rubber')
 for side in [-1,1]:
  cyl('VANOSSolenoid',(-.31,side*.16,.56),.026,.055,'steel',(1,0,0),24)
  rounded('VANOSHousing',(-.29,side*.14,.54),(.056,.16,.13),'cast',.016)
 accessories(length,True)


def finish(engine):
 global PARTS
 bpy.ops.object.select_all(action='DESELECT')
 root=bpy.data.objects.new('CRANK_'+engine+'_ModularEngine',None);bpy.context.collection.objects.link(root)
 root['engineId']=engine;root['modularEngine']=True;root['provenance']='Original artist-made game interpretation; manufacturer architecture references; not OEM CAD'
 meshes=[]
 for part,objects in PARTS.items():
  valid=[o for o in objects if o.name in bpy.data.objects and o.type=='MESH']
  if not valid:continue
  bpy.ops.object.select_all(action='DESELECT')
  for o in valid:o.select_set(True)
  bpy.context.view_layer.objects.active=valid[0];bpy.ops.object.join();o=bpy.context.object;o.name=part;o.parent=root;o['component']=part;o['engineId']=engine
  # Merge within each material group in export; preserve logical parts for removal.
  mod=o.modifiers.new('Triangulated game mesh','TRIANGULATE');bpy.ops.object.modifier_apply(modifier=mod.name)
  for poly in o.data.polygons:poly.use_smooth=True
  meshes.append(o)
 bpy.ops.object.select_all(action='DESELECT');root.select_set(True)
 for o in meshes:o.select_set(True)
 path=OUT/(engine+'.glb')
 bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,export_apply=True,export_extras=True,export_yup=True,export_materials='EXPORT',export_cameras=False,export_lights=False,export_animations=False)
 raw=path.read_bytes();compressed=gzip.compress(raw,compresslevel=9,mtime=0);(OUT/(engine+'.glb.gz')).write_bytes(compressed);path.unlink()
 report={'id':engine,'meshes':len(meshes),'triangles':sum(len(o.data.polygons)for o in meshes),'rawBytes':len(raw),'gzipBytes':len(compressed),'sha256':hashlib.sha256(compressed).hexdigest(),'parts':[o.name for o in meshes]}
 (OUT/(engine+'.json')).write_text(json.dumps(report,indent=2)+'\n')
 if os.environ.get("CRANK_SKIP_RENDERS"):return report
 # The actual GLB is exported before any studio floor or lighting is added.
 floor=material('Studio floor',(.055,.067,.083),.15,.50)
 bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,.075));bpy.context.object.data.materials.append(floor)
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=80;scene.cycles.use_denoising=False;scene.render.resolution_x=1100;scene.render.resolution_y=900;scene.render.resolution_percentage=100
 scene.world.use_nodes=True;scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.15,.19,.25,1);scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.35
 def area(name,loc,power,size,color):
  d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,.4))-o.location).to_track_quat('-Z','Y').to_euler()
 area('Large warm key',(-1.6,-2.2,2.5),420,2.0,(1,.87,.73));area('Cool metal rim',(1.3,1.6,1.7),520,1.6,(.64,.79,1));area('Soft front fill',(-1.4,1.5,.9),210,1.8,(1,1,1))
 data=bpy.data.cameras.new('Engine delivery camera');cam=bpy.data.objects.new('Engine delivery camera',data);bpy.context.collection.objects.link(cam);cam.location=(-1.3,-1.65,1.30);cam.rotation_euler=(Vector((0,0,.45))-cam.location).to_track_quat('-Z','Y').to_euler();data.type='ORTHO';data.ortho_scale=1.45;scene.camera=cam
 scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG';scene.render.filepath=str(PREVIEW/(engine+'.png'));bpy.ops.render.render(write_still=True)
 # A second view exposes intake architecture rather than relying on a single flattering angle.
 cam.location=(-1.3,1.6,1.15);cam.rotation_euler=(Vector((0,0,.45))-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=str(PREVIEW/(engine+'-intake.png'));bpy.ops.render.render(write_still=True)
 print('CRANK_ENGINE_MODEL',json.dumps(report))
 return report

reports=[]
for engine,build in [('bmw-s54',build_s54),('bmw-s65',build_s65)]:
 if os.environ.get('CRANK_ENGINE_IDS') and engine not in os.environ['CRANK_ENGINE_IDS'].split(','):continue
 ENGINE=engine;init();build();reports.append(finish(engine))
reports=[json.loads(p.read_text())for p in sorted(OUT.glob('*.json')) if p.name!='manifest.json']
(OUT/'manifest.json').write_text(json.dumps({'models':reports,'units':'metres','format':'glTF 2.0, gzip transport','license':'Original project artwork','accuracy':'Artist-made game interpretations, not dimensionally verified OEM replicas'},indent=2)+'\n')
