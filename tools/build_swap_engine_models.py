"""Original modular swap-engine interpretations, not dimensionally verified OEM CAD.
blender -b -t 4 --python tools/build_swap_engine_models.py -- <repo-root>
Uses shared casting/export primitives. No downloaded model data or remote textures.
"""
import os,runpy,json,math
from pathlib import Path
from mathutils import Vector,Matrix
os.environ['CRANK_ENGINE_IDS']='swap-batch-only'
os.environ.setdefault('CRANK_SKIP_RENDERS','1')
g=runpy.run_path(str(Path(__file__).with_name('build_bmw_engine_models.py')))
globals().update({k:v for k,v in g.items()if not k.startswith('__')})
api=init.__globals__

def turbo(loc,scale=1):
 # Variable-section scroll housing, axial inlet and tangential charge outlet.
 x,y,z=loc;n=32;sides=10;verts=[];faces=[]
 for i in range(n+1):
  a=i/n*math.pi*1.82;r=(.040+.027*i/n)*scale;t=(.014+.018*i/n)*scale
  for j in range(sides):
   b=j/sides*math.tau;verts.append((x+math.sin(b)*t,y+math.cos(a)*(r+math.cos(b)*t),z+math.sin(a)*(r+math.cos(b)*t)))
 for i in range(n):
  for j in range(sides):a=i*sides+j;b=i*sides+(j+1)%sides;faces.append((a,b,b+sides,a+sides))
 mesh=bpy.data.meshes.new('Turbo scroll');mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new('TurboCompressor',mesh);bpy.context.collection.objects.link(o);track(o,'TurboCompressor','cast')
 cyl('TurboInlet',(x-.037*scale,y,z),.042*scale,.070*scale,'cast',(1,0,0),24)
 ring('TurboInlet',(x-.075*scale,y,z),.043*scale,.003*scale,'steel',(1,0,0),24)
 cyl('TurboTurbine',(x+.065*scale,y,z),.065*scale,.058*scale,'iron',(1,0,0),24,radius2=.045*scale)
 tube('ChargePipe',[(x,y+.08*scale,z+.01*scale),(x-.04*scale,y+.10*scale,z+.10*scale),(x-.12*scale,y+.04*scale,z+.13*scale)],.025*scale,'cast')
 cyl('Wastegate',(x+.045*scale,y+.02*scale,z+.10*scale),.022*scale,.042*scale,'steel',vertices=20)
 tube('OilFeed',[(x+.06*scale,y,z+.04*scale),(x+.03*scale,y-.06*scale,z+.15*scale)],.0045,'steel')

def rotating(xs,ys=None,valves=4,cams=2,crank=True):
 ys=ys or [0]*len(xs)
 for x,y in zip(xs,ys):
  cyl('Piston',(x,y,.43),.037,.045,'cast')
  for dz in [-.011,0,.011]:ring('PistonRing',(x,y,.442+dz),.037,.0015,'steel',segments=24)
  rod=rounded('ConnectingRod',(x,y*.5,.345),(.018,.015,.13),'steel',.006)
  ring('ConnectingRod',(x,0,.28),.022,.005,'steel',(1,0,0),24)
  ring('Bearing',(x,0,.28),.025,.0035,'gold',(1,0,0),24)
  for j in range(valves):
   vx=x+((j%2-.5)*.030 if valves==4 else 0);vy=y+(-1 if j<valves/2 else 1)*.042
   cyl('ValveStem',(vx,vy,.548),.0037,.072,'steel',vertices=10);cyl('ValveStem',(vx,vy,.510),.012,.006,'steel',vertices=14)
   for k in range(3):ring('ValveSpring',(vx,vy,.555+k*.008),.007,.0013,'steel',segments=10)
 for side in range(cams):
  y=(side-(cams-1)/2)*.10
  cyl('Camshaft',((xs[0]+xs[-1])/2,y,.583),.009,xs[-1]-xs[0]+.085,'steel',(1,0,0),16)
  for x in xs:cyl('CamLobe',(x,y,.585),.016,.014,'steel',(1,0,0),16)
 if crank:
  cyl('Crankshaft',((xs[0]+xs[-1])/2,0,.28),.020,xs[-1]-xs[0]+.16,'steel',(1,0,0),20)
  for x in xs:cyl('Crankshaft',(x,0,.28),.041,.020,'steel',(1,0,0),20)


def inline_engine(engine,count):
 vr=engine=='vw-32vr6';length=count*(.080 if vr else .091)+.11;xs=[(i-(count-1)/2)*(.080 if vr else .091)for i in range(count)];ys=[(.035 if i%2 else -.035)if vr else 0 for i in range(count)]
 ports_block('EngineBlock',(0,0,.36),(length,.29 if vr else .245,.245),[(x,y,.45,.039)for x,y in zip(xs,ys)],'iron' if engine in ['toyota-2jz','nissan-rb26','vw-32vr6']else 'cast')
 rounded('SumpFlange',(0,0,.231),(length+.02,.30,.022),'cast',.007)
 loft('Sump',[(-length/2,0,.18,.13,.035),(-length*.35,0,.15,.15,.055),(length*.30,0,.15,.15,.055),(length/2,0,.185,.13,.04)],'cast')
 ports_block('CylinderHead',(0,0,.527),(length+.035,.33 if vr else .30,.105),[(x,y,.58,.038)for x,y in zip(xs,ys)],'cast')
 rounded('HeadGasket',(0,0,.473),(length+.025,.32 if vr else .29,.006),'steel',.001)
 colors={'toyota-2jz':(.37,.37,.36),'nissan-rb26':(.42,.018,.025),'audi-25t':(.11,.115,.12),'vw-20t':(.045,.05,.06),'vw-32vr6':(.12,.13,.14)}
 MAT['family-cover']=material('Engine-specific cast cover',colors[engine],.25,.45)
 rounded('ValveCover',(0,0,.625),(length+.05,.335 if vr else .295,.080),'family-cover',.025)
 for y in [-.084,.084]:rounded('CoverRib',(0,y,.667),(length-.045,.058,.020),'family-cover',.009)
 rounded('CoilChannel',(0,0,.673),(length-.05,.060,.011),'black',.004)
 for x,y in zip(xs,ys):
  rounded('IgnitionCoil',(x,y*.35,.685),(.055,.040,.022),'black',.006)
  for side in [-1,1]:bolt('CoverFastener',(x,side*.135,.670))
 title={'toyota-2jz':'2JZ-GTE','nissan-rb26':'RB26 TWIN TURBO','audi-25t':'TFSI 5','vw-20t':'2.0 TURBO','vw-32vr6':'VR6 3.2'}[engine]
 label(title,(0,-.105,.681),.019 if count<6 else .021,part='ValveCover')
 cyl('OilFillerCap',(length*.31,.09,.690),.026,.015,'black',vertices=24)
 # The VR6 has six staggered cylinders under one head and a compact common plenum.
 for x,y in zip(xs,ys):
  tube('IntakeRunner',[(x,.15,.53),(x,.24,.56),(x,.31,.51)],.027,'cast',resolution=6)
  if engine=='nissan-rb26':cyl('ThrottleBody',(x,.235,.545),.030,.060,'cast',(0,1,0),24)
  rounded('FuelInjector',(x,.17,.585),(.015,.025,.032),'black',.004)
  rounded('FuelConnector',(x,.18,.606),(.012,.017,.013),'blue',.002)
  tube('ExhaustHeader',[(x,-.15,.53),(x,-.22,.49),(x,-.28,.39),(length*.20,-.30,.31)],.018,'gold',resolution=6)
  rounded('ExhaustFlange',(x,-.155,.53),(.064,.010,.054),'steel',.005)
 loft('IntakePlenum',[(-length/2-.02,.32,.50,.055,.058),(-length*.32,.32,.50,.085,.082),(length*.32,.32,.50,.085,.082),(length/2,.32,.50,.055,.060)],'black'if vr or engine=='vw-20t'else 'cast')
 if engine!='nissan-rb26':cyl('ThrottleBody',(-length/2-.055,.32,.50),.042,.070,'cast',(1,0,0),24)
 ring('ThrottleClamp',(-length/2-.095,.32,.50),.043,.003,'steel',(1,0,0),24)
 tube('IntakeDuct',[(-length/2-.095,.32,.50),(-length/2-.16,.29,.49),(-length/2-.17,.20,.44)],.040,'rubber')
 tube('FuelRail',[(-length*.42,.175,.60),(length*.42,.175,.60)],.009,'steel')
 tube('WiringLoom',[(-length*.42,-.065,.69),(length*.42,-.065,.69),(length*.50,-.10,.55)],.006,'rubber')
 for x in xs:
  for side in [-1,1]:rounded('BlockCastingRib',(x,side*.125,.36),(.012,.014,.16),'cast',.004)
 rotating(xs,ys)
 accessories(length)
 rounded('OilPump',(-length*.40,0,.24),(.07,.13,.09),'cast',.010)
 for y in [-.065,.065]:cyl('TimingSprocket',(-length/2-.045,y,.58),.032,.018,'steel',(1,0,0),24)
 tube('TimingChain'if vr or engine=='audi-25t'else 'TimingBelt',[(-length/2-.056,-.065,.59),(-length/2-.056,0,.29),(-length/2-.056,.065,.59)],.005,'steel'if vr or engine=='audi-25t'else 'rubber',closed=True)
 if not vr:
  twin=engine in ['toyota-2jz','nissan-rb26']
  for x in ([-.12,.15]if twin else[.035]):turbo((x,-.31,.35),.82 if twin else .90)
  tube('TurboManifold',[(length*.20,-.28,.35),(-length*.15,-.29,.35)],.022,'gold')
  rounded('TurboHeatShield',(0,-.29,.45),(length*.62,.16,.012),'steel',.015,rot=(.18,0,0))


def vee_engine(engine):
 pushrod=engine=='chevrolet-v8';per=4 if pushrod else 3;length=per*.102+.10;xs=[(i-(per-1)/2)*.102 for i in range(per)]
 MAT['vee-cover']=material('Chevrolet enamel'if pushrod else 'Nissan wrinkle red',(.56,.12,.025)if pushrod else(.43,.018,.024),.30,.45)
 rounded('EngineBlock',(0,0,.32),(length,.34,.23),'iron'if pushrod else 'cast',.025)
 loft('Sump',[(-length/2,0,.18,.14,.035),(-length*.35,0,.145,.17,.06),(length*.30,0,.145,.17,.06),(length/2,0,.18,.14,.035)],'cast')
 for side in [-1,1]:
  before=set(bpy.context.scene.objects)
  ports_block('CylinderBank',(0,0,.43),(length,.23,.19),[(x,0,.49,.039)for x in xs],'iron'if pushrod else 'cast')
  ports_block('CylinderHead',(0,0,.548),(length+.035,.28,.095),[(x,0,.58,.038)for x in xs],'cast')
  rounded('HeadGasket',(0,0,.498),(length+.025,.275,.006),'steel',.001)
  rounded('ValveCover',(0,0,.636),(length+.045,.23 if pushrod else .29,.075),'vee-cover',.027)
  for x in xs:
   for y in [-.10,.10]:bolt('CoverFastener',(x,y,.677))
   if pushrod:
    tube('IgnitionLead',[(x,side*.14,.54),(x,side*.22,.61),(length*.4,side*.14,.68)],.005,'rubber')
    for y in [-.05,.05]:cyl('Pushrod',(x,y,.46),.004,.20,'steel',vertices=10);rounded('RockerArm',(x,y,.598),(.045,.023,.016),'steel',.006)
   else:rounded('IgnitionCoil',(x,0,.681),(.060,.04,.025),'black',.006)
   tube('ExhaustHeader',[(x,side*.14,.54),(x,side*.23,.49),(x,side*.31,.39),(length*.35,side*.32,.28)],.019,'gold',resolution=6)
   rounded('ExhaustFlange',(x,side*.145,.54),(.072,.012,.054),'steel',.005)
   tube('IntakeRunner',[(x,-side*.13,.56),(x,-side*.19,.59),(x,-side*.23,.61)],.027,'cast',resolution=6)
   if not pushrod:rounded('FuelInjector',(x,-side*.145,.60),(.015,.023,.030),'black',.004)
  label('CHEVROLET'if pushrod else'V6 TWIN TURBO',(0,.075,.686),.022)
  rotating(xs,valves=2 if pushrod else 4,cams=0 if pushrod else 2,crank=False)
  # Rotate each complete bank about the common crank centre, including pistons.
  pivot=Vector((0,0,.28));xf=Matrix.Translation(pivot)@Matrix.Rotation(-side*math.pi/4,4,'X')@Matrix.Translation(-pivot)
  for o in set(bpy.context.scene.objects)-before:o.matrix_world=xf@o.matrix_world
 # One shared crank and, for the pushrod engine, one in-block camshaft.
 cyl('Crankshaft',(0,0,.28),.021,length+.15,'steel',(1,0,0),24)
 for x in xs:cyl('Crankshaft',(x,0,.28),.043,.024,'steel',(1,0,0),24)
 if pushrod:
  cyl('Camshaft',(0,0,.38),.012,length-.02,'steel',(1,0,0),20)
  for x in xs:
   for dx in [-.015,.015]:cyl('CamLobe',(x+dx,0,.382),.018,.014,'steel',(1,0,0),16)
  rounded('IntakeManifold',(0,0,.65),(length*.85,.28,.10),'cast',.020)
  rounded('Carburetor',(0,0,.738),(.13,.13,.075),'gold',.015)
  cyl('ThrottleBody',(0,0,.78),.055,.025,'cast',vertices=24)
  cyl('AirFilter',(0,0,.815),.145,.045,'black',vertices=48)
  cyl('AirCleanerLid',(0,0,.843),.150,.012,'chrome',vertices=48)
  for j in range(32):
   a=j*math.tau/32;rounded('AirFilterPleat',(math.cos(a)*.143,math.sin(a)*.143,.815),(.008,.008,.040),'steel',.001)
  cyl('Distributor',(length*.38,0,.73),.035,.07,'black',vertices=24)
  # An intake manifold replaces an EFI plenum on this carbureted interpretation.
  api['PARTS']['IntakePlenum']=api['PARTS'].pop('IntakeManifold')
 else:
  for side in [-1,1]:
   loft('IntakePlenum',[(-length*.48,side*.11,.69,.065,.05),(-length*.28,side*.11,.71,.09,.067),(length*.36,side*.11,.71,.09,.067),(length*.49,side*.11,.69,.065,.05)],'cast')
   cyl('ThrottleBody',(-length*.52,side*.11,.68),.038,.06,'cast',(1,0,0),24)
   tube('IntakeDuct',[(-length*.56,side*.11,.68),(-length*.67,side*.17,.63),(-length*.68,side*.23,.51)],.037,'rubber')
   tube('FuelRail',[(-length*.40,side*.14,.62),(length*.40,side*.14,.62)],.009,'steel')
   turbo((length*.15,side*.40,.34),.92)
  label('VR38DETT',(0,0,.787),.026,part='IntakePlenum')
 accessories(length,True);rounded('OilPump',(-length*.42,0,.25),(.075,.14,.10),'cast',.012)


def rotor_engine():
 length=.43
 # Actual two-lobed housing silhouettes with open rotor chambers.
 for i in range(2):
  x=(i-.5)*.155;verts=[];faces=[];n=64;depth=.105
  for off in [-depth/2,depth/2]:
   for inner in [False,True]:
    for j in range(n):
     a=j/n*math.tau;r=(.153+.020*math.cos(2*a))if not inner else(.104+.017*math.cos(2*a));verts.append((x+off,math.cos(a)*r,.36+math.sin(a)*r))
  for j in range(n):
   k=(j+1)%n;faces.extend([(j,k,2*n+k,2*n+j),(n+j,3*n+j,3*n+k,n+k),(j,n+j,n+k,k),(2*n+j,2*n+k,3*n+k,3*n+j)])
  mesh=bpy.data.meshes.new('Twin lobed rotor housing');mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new('RotorHousing',mesh);bpy.context.collection.objects.link(o);track(o,'RotorHousing','cast')
  for dx in [-.064,.064]:cyl('RotorEndplate',(x+dx,0,.36),.165,.017,'steel',(1,0,0),48)
  # A rounded triangular rotor remains separate from its housing/endplates.
  points=[(x,math.cos(a)*.105,.36+math.sin(a)*.105)for a in [0,math.tau/3,math.tau*2/3]]
  verts=[(x+dx,y,z)for dx in [-.04,.04]for _,y,z in points];faces=[(0,2,1),(3,4,5),(0,1,4,3),(1,2,5,4),(2,0,3,5)]
  mesh=bpy.data.meshes.new('Triangular rotor');mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new('Rotor',mesh);bpy.context.collection.objects.link(o);track(o,'Rotor','steel');bpy.context.view_layer.objects.active=o;mod=o.modifiers.new('Rotor apex rounding','BEVEL');mod.width=.010;mod.segments=3;bpy.ops.object.modifier_apply(modifier=mod.name)
  ring('RotorBearing',(x,0,.36),.027,.007,'gold',(1,0,0),24)
  for j in range(3):
   a=j*math.tau/3;rounded('ApexSeal',(x,math.cos(a)*.102,.36+math.sin(a)*.102),(.082,.008,.008),'steel',.002,rot=(a,0,0))
  for side in [-1,1]:cyl('SparkPlug',(x,side*.13,.41),.008,.05,'chrome',(0,1,0),12)
  tube('IntakeRunner',[(x,.12,.44),(x,.22,.50),(x,.23,.59)],.027,'cast',resolution=6)
  tube('ExhaustHeader',[(x,-.13,.35),(x,-.22,.34),(x,-.27,.33)],.025,'gold',resolution=6)
  for dx in [-.04,.04]:
   for y,z in [(-.12,.27),(-.12,.45),(.12,.27),(.12,.45)]:bolt('HousingFastener',(x+dx,y,z),(1,0,0),.004)
 cyl('EccentricShaft',(0,0,.36),.021,length+.08,'steel',(1,0,0),24)
 loft('IntakePlenum',[(-.23,.13,.61,.07,.045),(-.15,.13,.63,.10,.065),(.14,.13,.63,.10,.065),(.23,.13,.61,.07,.045)],'cast')
 label('13B ROTARY',(0,.12,.705),.024,part='IntakePlenum')
 cyl('ThrottleBody',(-.27,.13,.60),.047,.070,'cast',(1,0,0),24)
 tube('IntakeDuct',[(-.31,.13,.60),(-.37,.13,.55),(-.38,.23,.45)],.042,'rubber')
 tube('FuelRail',[(-.16,.19,.54),(.16,.19,.54)],.009,'steel')
 for x in [-.078,.078]:rounded('FuelInjector',(x,.18,.53),(.018,.023,.030),'black',.004)
 for x,scale in [(-.095,.75),(.11,.90)]:turbo((x,-.27,.34),scale)
 rounded('OilPump',(-.22,0,.31),(.07,.20,.16),'cast',.020)
 loft('Sump',[(-.22,0,.17,.12,.03),(-.15,0,.145,.14,.04),(.15,0,.145,.14,.04),(.22,0,.17,.12,.03)],'cast')
 tube('WiringLoom',[(-.18,-.13,.46),(.18,-.13,.46),(.22,-.08,.40)],.006,'rubber')
 accessories(length)

models=[('vw-20t',lambda:inline_engine('vw-20t',4)),('vw-32vr6',lambda:inline_engine('vw-32vr6',6)),('toyota-2jz',lambda:inline_engine('toyota-2jz',6)),('nissan-rb26',lambda:inline_engine('nissan-rb26',6)),('audi-25t',lambda:inline_engine('audi-25t',5)),('nissan-vr38',lambda:vee_engine('nissan-vr38')),('chevrolet-v8',lambda:vee_engine('chevrolet-v8')),('mazda-13b',rotor_engine)]
for engine,build in models:
 if os.environ.get('CRANK_SWAP_IDS')and engine not in os.environ['CRANK_SWAP_IDS'].split(','):continue
 init();globals()['MAT']=api['MAT'];build();finish(engine)
reports=[json.loads(p.read_text())for p in sorted(OUT.glob('*.json'))if p.name!='manifest.json']
(OUT/'manifest.json').write_text(json.dumps({'models':reports,'units':'metres','format':'glTF 2.0, gzip transport','license':'Original project artwork','accuracy':'Artist-made game interpretations, not dimensionally verified OEM replicas'},indent=2)+'\n')
print('SWAP_ENGINE_BATCH_OK',len(reports),'modular models')
