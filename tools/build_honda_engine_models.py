"""Original modular Honda interpretations. Build with Blender; no OEM CAD claim.
Uses the shared engine casting/accessory primitives. No network dependencies.
"""
import os,runpy,json,math
from pathlib import Path
os.environ['CRANK_ENGINE_IDS']='honda-only'
os.environ.setdefault('CRANK_SKIP_RENDERS','1')
g=runpy.run_path(str(Path(__file__).with_name('build_bmw_engine_models.py')))
globals().update({k:v for k,v in g.items() if not k.startswith('__')})

def build_honda(code,kind):
 length=.47 if kind!='f' else .51;xs=[(i-1.5)*.094 for i in range(4)]
 cover='black' if code=='B16A2' else 'honda-red'
 MAT['honda-red']=material('Honda red wrinkle cover',(.40,.018,.024),.18,.48)
 ports_block('EngineBlock',(0,0,.36),(length,.245,.24),[(x,0,.45,.041)for x in xs],'iron' if kind=='b' else 'cast')
 rounded('SumpFlange',(0,0,.235),(length+.025,.28,.022),'cast',.007)
 loft('Sump',[(-length/2-.01,0,.18,.12,.04),(-.16,0,.15,.14,.055),(.14,0,.15,.14,.055),(length/2,0,.19,.12,.03)],'cast')
 ports_block('CylinderHead',(0,0,.526),(length+.035,.30,.105),[(x,0,.57,.040)for x in xs],'cast')
 rounded('HeadGasket',(0,0,.471),(length+.03,.294,.006),'steel',.001)
 # Different cast profiles: tall B-series cam humps, broad K chain chest,
 # and the narrower longitudinal F-series cover with central coil channel.
 rounded('ValveCover',(0,0,.624),(length+.04,.30 if kind=='b' else .32,.083),cover,.025)
 for side in [-1,1]:rounded('ValveCover',(0,side*.084,.663),(length-.02,.070,.027),cover,.013)
 rounded('ValveCover',(0,0,.668),(length-.05,.055,.010),'black',.004)
 label('DOHC VTEC' if kind=='b' else 'i-VTEC TURBO' if kind=='t' else 'DOHC i-VTEC' if kind=='k' else 'VTEC',(.015,-.097,.688),.020)
 label(code,(0,.095,.688),.024)
 cyl('OilFillerCap',(length*.32,-.08,.694),.027,.014,'black',vertices=20)
 for x in xs:
  if kind=='b':
   cyl('SparkPlugBoot',(x,0,.684),.013,.025,'black',vertices=16)
   tube('IgnitionLead',[(x,0,.696),(x,.03,.72),(.29,.08,.59)],.0045,'rubber')
  else:rounded('IgnitionCoil',(x,0,.69),(.055,.039,.020),'black',.006)
  for y in [-.135,.135]:bolt('ValveCover',(x,y,.67))
 # Conventional shared plenum and a single throttle, not BMW individual throttles.
 intake_side=-1 if kind in ['k','t'] else 1
 for x in xs:
  tube('IntakeRunner',[(x,intake_side*.15,.53),(x,intake_side*.245,.54),(x,intake_side*.31,.49)],.029,'cast',resolution=6)
  rounded('FuelInjector',(x,intake_side*.17,.58),(.014,.022,.031),'black',.004)
  rounded('FuelConnector',(x,intake_side*.18,.60),(.013,.018,.012),'blue',.002)
 loft('IntakePlenum',[(-.25,intake_side*.32,.48,.057,.060),(-.18,intake_side*.32,.48,.085,.080),(.17,intake_side*.32,.48,.085,.080),(.25,intake_side*.32,.48,.055,.055)],'cast' if kind!='t' else 'black')
 cyl('ThrottleBody',(-.28,intake_side*.32,.48),.042,.07,'cast',(1,0,0),24)
 ring('ThrottleClamp',(-.31,intake_side*.32,.48),.043,.003,'steel',(1,0,0),24)
 tube('IntakeDuct',[(-.32,intake_side*.32,.48),(-.40,intake_side*.31,.47),(-.43,intake_side*.22,.43)],.040,'rubber')
 tube('FuelRail',[(-.19,intake_side*.175,.60),(.19,intake_side*.175,.60)],.009,'steel')
 for i,x in enumerate(xs):
  side=-intake_side
  tube('ExhaustHeader',[(x,side*.15,.53),(x,side*.23,.48),(x,side*.29,.37),(.13,side*.29,.25)],.020,'gold',resolution=6)
  rounded('ExhaustFlange',(x,side*.158,.53),(.074,.012,.052),'steel',.005)
 cyl('ExhaustCollector',(.13,-intake_side*.29,.22),.035,.10,'gold')
 if kind=='t':
  # Volute housings, compressor inlet, wastegate and pressurized outlet.
  ring('TurboCompressor',(.08,.35,.38),.062,.026,'cast',(1,0,0),32)
  cyl('TurboInlet',(.045,.35,.38),.045,.060,'cast',(1,0,0),24)
  ring('TurboTurbine',(.14,.35,.38),.055,.024,'iron',(1,0,0),28)
  cyl('Wastegate',(.14,.38,.49),.024,.048,'steel',vertices=20)
  tube('ChargePipe',[(.08,.42,.40),(-.06,.43,.45),(-.26,.35,.47)],.031,'cast')
  rounded('TurboHeatShield',(.14,.32,.46),(.19,.12,.012),'steel',.015,rot=(.20,0,0))
 # Belt-driven B and chain-driven K/F fronts have visibly different covers.
 rounded('TimingCover',(-length/2-.03,0,.46),(.045,.235,.31),'black' if kind=='b' else 'cast',.018)
 if kind=='b':
  cyl('Distributor',(.28,.065,.57),.048,.075,'black',(1,0,0),24)
  for x in [-.20,-.10,0,.10,.20]:
   for y in [-.125,.125]:rounded('BlockCastingRib',(x,y,.36),(.010,.012,.17),'iron',.003)
 else:
  cyl('VTECSolenoid',(.21,-intake_side*.14,.58),.025,.050,'cast')
 tube('WiringLoom',[(-.20,-.10,.65),(.20,-.10,.65),(.26,-.08,.54)],.006,'rubber')
 internals(xs);accessories(length)
 # Complete oil and timing groups remain selectable on the workshop stand.
 rounded('OilPump',(-.20,0,.25),(.07,.13,.10),'cast',.012)
 for y in [-.075,.075]:cyl('TimingSprocket',(-length/2-.058,y,.575),.037,.014,'steel',(1,0,0),24)
 tube('TimingBelt' if kind=='b' else 'TimingChain',[(-length/2-.07,-.075,.58),(-length/2-.07,0,.23),(-length/2-.07,.075,.58)],.005,'rubber' if kind=='b' else 'steel',closed=True)

for engine,code,kind in [('honda-b16b','B16B','b'),('honda-b16a2','B16A2','b'),('honda-b18c','B18C','b'),('honda-k20','K20A','k'),('honda-k20c1','K20C1','t'),('honda-f20c','F20C','f')]:
 init();globals()['MAT']=init.__globals__['MAT'];build_honda(code,kind);finish(engine)
reports=[json.loads(p.read_text())for p in sorted(OUT.glob('*.json')) if p.name!='manifest.json']
(OUT/'manifest.json').write_text(json.dumps({'models':reports,'units':'metres','format':'glTF 2.0, gzip transport','license':'Original project artwork','accuracy':'Artist-made game interpretations, not dimensionally verified OEM replicas'},indent=2)+'\n')
print('HONDA_ENGINE_BATCH_OK',len(reports),'models')
