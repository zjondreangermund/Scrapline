import {stockEngineSpec,engineVisualId} from './stockEngineCatalog.js';
import {createStockEngine} from './stockEngineGeometry.js';
import {vehicleEngineFrame,extractNamedMotorIslands,setEngineAccessView} from './vehicleEngineBays.js';
export {setEngineAccessView};
import {cloneEngineReplica,replicaReady} from './engineReplicas.js';
import {loftCover,addFamilyDetails,FAMILY_SHAPES} from './engineFamilyMeshes.js';
import {separateGolfMotor} from './golfEngineSeparation.js';
import {cylinderCasting,coverCasting,sumpCasting,machinedDisc} from './engineCastingMeshes.js';
import {addEngineInternals,INTERNAL_COMPONENTS} from './engineInternals3D.js';
import {buildEngineStand,buildTransferHoist} from './workshopEquipment.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {engineSetup,engineSwap,engineBuildKey} from './engineUpgrades.js';
const states=new WeakMap();
const exploded=new WeakMap();
// Original, separate low-poly engine component models, in metres. No downloaded
// geometry is claimed to be an exact factory CAD engine.
export function createEngineAssembly(mods,swap){
 const s=engineSetup(mods),root=new T.Group();root.name='EngineAssembly';root.userData.layout=swap?.layout||'inline-four';root.userData.engineName=swap?.name||'Original inline-four';
 const metal=new T.MeshStandardMaterial({name:'EngineAluminium',color:'#a6a8a6',roughness:.48,metalness:.43}),black=new T.MeshStandardMaterial({name:'EngineRubber',color:'#1c2329',roughness:.85}),red=new T.MeshStandardMaterial({name:'EngineAnodized',color:'#a83035',roughness:.4,metalness:.35}),steel=new T.MeshStandardMaterial({name:'EngineSteel',color:'#65696d',roughness:.46,metalness:.49});
 const add=(name,g,m,x,y,z,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(g,m);o.name=name;o.position.set(x,y,z);o.rotation.set(rx,ry,rz);root.add(o);return o;};
 const box=(name,w,h,d,x,y,z,m)=>add(name,new RoundedBoxGeometry(w,h,d,2,Math.min(.025,h*.2,d*.2)),m,x,y,z);
 const tube=(name,points,r,m)=>add(name,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),12,r,8,false),m,0,0,0);
 const vr6=swap?.layout==='vr6',six=['turbo-six','inline-six','turbo-five'].includes(swap?.layout),vee=['v8','turbo-v6'].includes(swap?.layout),cylinders=swap?.layout==='turbo-five'?5:swap?.layout==='v8'?8:swap?.layout==='turbo-v6'?6:vr6||six?6:4;
 add('EngineBlock',cylinderCasting(six?1.04:.72,.36,.24,root.userData.layout),metal,0,-.04,0);add('Sump',sumpCasting(six?.94:.62,.30,.09),steel,0,-.205,0);add('CylinderHead',cylinderCasting(six?1.07:.75,.37,.10,root.userData.layout,true),metal,0,.13,0);
 const coverColors={'inline-four':'#57534d','turbo-four':'#252b30','vr6':'#40474b','b16':'#a42528','k20':'#b5332d','turbo-six':'#787c80'};
 const coverMat=new T.MeshStandardMaterial({name:'EngineFamilyCover',color:coverColors[root.userData.layout]||'#40474b',roughness:.54,metalness:.32});
 const cover=add('ValveCover',loftCover(six?'turbo-six':root.userData.layout),coverMat,0,.235,0);cover.userData.part='internals';
 for(let i=0;i<cylinders;i++){const x=vee?(Math.floor(i/2)-(cylinders/2-1)/2)*.17:(i-(cylinders-1)/2)*(vr6?.115:.17),z=vee?(i%2?.15:-.15):vr6?(i%2?.045:-.045):0;
  if(root.userData.layout==='inline-four')box('CoverRib_'+i,.019,.012,.17,x,.265,0,steel);
  tube('ExhaustHeader_'+i,[[x,.10,-.18],[x,.08,-.30],[x*.45,-.08,-.35],[.23,-.13,-.31]],.021,s.exhaust==='race'?metal:steel);
 }
 addEngineInternals(root,s,root.userData.layout,{metal,steel,black,red});
 if(['v8','turbo-v6'].includes(root.userData.layout)){
  const head=root.getObjectByName('CylinderHead');head.position.set(0,.12,-.14);head.rotation.x=-.45;cover.position.set(0,.24,-.17);cover.rotation.x=-.45;
  const otherHead=head.clone();otherHead.name='CylinderHeadBank2';otherHead.position.z=.14;otherHead.rotation.x=.45;root.add(otherHead);
  const otherCover=cover.clone();otherCover.name='ValveCoverBank2';otherCover.position.z=.17;otherCover.rotation.x=.45;root.add(otherCover);
  root.getObjectByName('EngineBlock').scale.z=1.45;
 }
 if(root.userData.layout==='rotary'){
  for(const o of [...root.children]){o.geometry?.dispose();o.removeFromParent();}
  for(let i=0;i<2;i++){const housing=add('RotorHousing_'+i,new T.CylinderGeometry(.19,.19,.12,32),metal,(i-.5)*.16,0,0,0,0,Math.PI/2);add('RotorEndplate_'+i,new T.CylinderGeometry(.20,.20,.025,32),steel,(i-.5)*.16-.065,0,0,0,0,Math.PI/2);}
  tube('RotaryIntake',[[.1,.18,0],[.1,.29,.05],[-.17,.29,.10]],.045,black);
 }

 tube('IntakePipe',[[-.40,.17,.06],[-.43,.18,.23],[-.23,.17,.29],[0,.17,.24]],.043,black);
 if(s.intake==='stock')box('FactoryAirbox',.23,.15,.22,-.45,.12,.12,black);
 else{const filter=add('ConeAirFilter',new T.CylinderGeometry(.055,.087,.19,16),s.intake==='race'?red:metal,-.44,.17,.1,0,0,Math.PI/2);filter.userData.part='intake';for(let i=0;i<7;i++)add('FilterPleat',new T.TorusGeometry(.065,.005,4,16),steel,-.52+i*.023,.17,.1,0,Math.PI/2);}
 box('FuelRail',.60,s.fuel==='race'?.043:.025,.028,0,.19,.19,s.fuel==='stock'?steel:red);
 for(let i=0;i<cylinders;i++)add('Injector',new T.CylinderGeometry(.014,.014,.07,8),black,(i-(cylinders-1)/2)*(vr6?.11:.17),.13,.18);
 box('ECU',.16,.035,.115,.45,.12,-.13,s.ecu==='stock'?black:metal);for(let i=0;i<4;i++)box('ECUConnector',.018,.02,.025,.40+i*.028,.11,-.055,black);
 box('RadiatorCore',.87,s.cooling==='race'?.28:.23,.055,0,-.02,.36,metal);for(let i=0;i<14;i++)box('RadiatorFin',.84,.005,.012,0,-.12+i*.015,.393,steel);
 tube('CoolantHose',[[.38,.08,.32],[.43,.08,.18],[.31,.10,.13]],.021,black);
 if(s.cooling==='race'){box('OilCooler',.30,.11,.04,-.25,-.20,.38,steel);tube('OilHose',[[-.38,-.17,.37],[-.45,-.13,.21],[-.31,-.10,.11]],.013,black);}
 add('ClutchHousing',new T.CylinderGeometry(.15,.15,.11,16),steel,.43,-.07,0,0,0,Math.PI/2);add('Flywheel',machinedDisc(.12,s.flywheel==='race'?.018:.025,s.flywheel==='stock'?6:s.flywheel==='sport'?8:10),s.flywheel==='race'?metal:steel,.50,-.07,0,0,Math.PI/2,0);
 addFamilyDetails(root,['turbo-five','turbo-v6','rotary'].includes(root.userData.layout)?'turbo-four':root.userData.layout==='inline-six'?'turbo-six':root.userData.layout,add,tube,{metal,steel,black,red},s);
 if(root.userData.layout==='inline-six')for(const o of [...root.children])if(/^(Turbo|ChargePipe)/.test(o.name)){o.geometry?.dispose();o.removeFromParent();}
 // Accessory drive: distinct pulley meshes rotate around their own shafts.
 const driveX=six?-.56:-.40;
 for(const [id,y,z,r] of [['CrankPulley',-.10,-.04,.072],['AccessoryPulley',.12,.08,.05]]){
  const pulley=add(id,new T.CylinderGeometry(r,r,.032,18),steel,driveX,y,z,0,0,Math.PI/2);
  const marker=new T.Mesh(new T.BoxGeometry(.009,r*.78,.009),black);marker.position.set(0,.019,r*.3);pulley.add(marker);
 }
 tube('DriveBelt',[[driveX,-.10,-.115],[driveX,-.17,-.04],[driveX,-.13,.025],[driveX,.11,.13],[driveX,.17,.08],[driveX,.12,.03],[driveX,-.10,-.115]],.009,black);
 // Cast ribs, machined flange edges, real hardware and routed electrical loom.
 const brass=new T.MeshStandardMaterial({name:'EngineBrass',color:'#aa8655',roughness:.42,metalness:.58});
 const wire=new T.MeshStandardMaterial({name:'IgnitionInsulation',color:root.userData.layout==='inline-four'?'#b94231':'#30445a',roughness:.75});
 const castingLength=six?1.04:.72;
 for(let i=0;i<cylinders+1;i++){const x=(i-cylinders/2)*castingLength/(cylinders+1);
  for(const side of [-1,1]){box('BlockCastingWeb_'+(i*2+(side>0?1:0)),.019,.20,.025,x,-.04,side*.171,metal);add('HeadBolt_'+(i*2+(side>0?1:0)),new T.CylinderGeometry(.010,.010,.013,6),steel,x,.184,side*.16);}
 }
 for(const side of [-1,1]){
  box('SumpFlange_'+(side>0?1:0),castingLength*.85,.018,.026,0,-.16,side*.15,metal);
  for(let i=0;i<5;i++)add('SumpBolt_'+(i+(side>0?5:0)),new T.CylinderGeometry(.008,.008,.016,6),steel,(i-2)*castingLength*.17,-.172,side*.153);
 }
 const alternatorX=-castingLength*.47;
 add('AlternatorBody',new T.CylinderGeometry(.064,.064,.09,24),metal,alternatorX,.035,.19,0,0,Math.PI/2);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;box('AlternatorVent_'+i,.074,.012,.012,alternatorX,.035+Math.cos(a)*.057,.19+Math.sin(a)*.057,black).rotation.x=a;}
 add('OilFillerCap',new T.CylinderGeometry(.033,.037,.019,18),black,-castingLength*.29,.31,.07);
 add('OilDrainPlug',new T.CylinderGeometry(.013,.013,.017,6),brass,castingLength*.22,-.255,.10);
 add('ThrottleBody',new T.CylinderGeometry(.053,.053,.045,24),metal,-castingLength*.42,.16,.27,0,0,Math.PI/2);
 tube('WiringLoom',[[.31,.17,-.13],[.19,.24,-.17],[-.19,.24,-.17],[-.34,.18,-.13]],.010,wire);
 tube('VacuumLine',[[.22,.22,.15],[.29,.26,.22],[.39,.20,.18],[.41,.12,-.04]],.006,black);
 for(let i=0;i<cylinders;i++){const x=(i-(cylinders-1)/2)*(vr6?.115:.17);tube('InjectorLead_'+i,[[x,.155,.18],[x,.21,.225],[x,.245,.12]],.005,wire);}
 root.userData.components=root.children.map(o=>o.name);
 const bins=new Map();for(const o of [...root.children]){const key=o.name.replace(/_\d+$/,'')+'|'+o.material.uuid;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(o);}
 for(const objects of bins.values()){if(objects.length<2)continue;const parts=objects.map(o=>{o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();return g.applyMatrix4(o.matrix);});const mesh=new T.Mesh(mergeGeometries(parts),objects[0].material);mesh.name=objects[0].name.replace(/_\d+$/,'');root.add(mesh);parts.forEach(g=>g.dispose());for(const o of objects){o.geometry.dispose();o.removeFromParent();}}
 if(six){for(const o of root.children){if(/FuelRail/.test(o.name))o.scale.x=1.4;}}
 // A subtle vertex finish on cast aluminium and steel: no extra texture memory
 // or fake chrome. Existing geometry and replaceable component IDs stay intact.
 root.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes.position)return;const pos=o.geometry.attributes.position,col=new Float32Array(pos.count*3);
  for(let i=0;i<pos.count;i++){const v=.93+.07*Math.sin(pos.getX(i)*181+pos.getY(i)*227+pos.getZ(i)*293);col[i*3]=v;col[i*3+1]=v;col[i*3+2]=v;}
  o.geometry.setAttribute('color',new T.BufferAttribute(col,3));o.material.vertexColors=true;o.material.needsUpdate=true;
 });
 return root;
}
// A bay owns precisely one installed assembly. The original authored meshes are
// physically reparented out of the bay when removed, never covered by a new model.
// The hidden storage is owned by the car so normal asset cleanup releases it.
const originalNames=['GolfMk1BlackSnow_Golf1dviglo'];
const bayMotors={'supra-mk4':['ScraplinePreparedVehicle_coupe_engine'],'bmw-m3-e92':['ScraplinePreparedVehicle_etk_engine_i6001'],'bmw-m4-f82':['ScraplinePreparedVehicle_etk_engine_i6','ScraplinePreparedVehicle_ARm4_common_engine']};
function authoredMotors(car){return (bayMotors[car?.userData?.vehicleId]||originalNames).map(n=>car.getObjectByName(n)).filter(o=>o?.isMesh);}
export function supportsEngineBay(car){
 return !!stockEngineSpec(car?.userData?.vehicleId)&&!!vehicleEngineFrame(car);
}
function initBay(car){
 if(states.has(car))return states.get(car);
 if(!supportsEngineBay(car))return null;
 car.updateWorldMatrix(true,true);
 const originalBay=['golf-mk1','bmw-m3-e92','bmw-m4-f82'].includes(car.userData.vehicleId);
 if(!originalBay)return initGeneratedBay(car);
 const originals=authoredMotors(car),bounds=new T.Box3();for(const original of originals)bounds.union(new T.Box3().setFromObject(original));
 if(bounds.isEmpty())return null;
 const point=car.worldToLocal(bounds.getCenter(new T.Vector3())),size=bounds.getSize(new T.Vector3()),scale=car.getWorldScale(new T.Vector3());
 if(![size.x,size.y,size.z,scale.x,scale.y,scale.z].every(n=>Number.isFinite(n)&&n>0))return null;
 const mount=new T.Group(),storage=new T.Group(),stock=new T.Group();
 mount.name='EngineBayMount';storage.name='EngineStorage';storage.visible=false;stock.name='EngineAssembly';
 stock.userData={layout:'authored-stock',engineName:'Original '+car.userData.vehicleId+' engine',buildKey:'stock'};
 for(const node of [mount,storage]){node.position.copy(point);node.scale.set(1/scale.x,1/scale.y,1/scale.z);car.add(node);}
 mount.add(stock);car.updateWorldMatrix(true,true);
 const extracted=car.userData.vehicleId==='golf-mk1'?separateGolfMotor(car,stock):originals.map(o=>{stock.attach(o);return o;});if(!extracted.length){mount.removeFromParent();storage.removeFromParent();return null;}
 // The radiator and its front support are attached to the chassis, not the engine.
 const motorBox=new T.Box3().setFromObject(stock);const motorSize=motorBox.getSize(new T.Vector3());size.copy(motorSize);
 const state={mount,storage,stock,size,active:stock,key:'stock',installed:true,pending:engineSetup({})};
 states.set(car,state);car.userData.engineRemoved=false;return state;
}

function initGeneratedBay(car){
 const frame=vehicleEngineFrame(car);if(!frame)return null;
 const mount=new T.Group(),storage=new T.Group();mount.name='EngineBayMount';storage.name='EngineStorage';storage.visible=false;
 for(const node of [mount,storage]){node.position.copy(frame.point);node.scale.set(1/frame.scale.x,1/frame.scale.y,1/frame.scale.z);car.add(node);}
 car.updateWorldMatrix(true,true);const sources=extractNamedMotorIslands(car,storage,frame),stock=createStockEngine(frame.spec);
 fitEngine(car,stock,frame.size);stock.userData.buildKey='stock';mount.add(stock);
 const state={mount,storage,stock,size:frame.size,active:stock,key:'stock',installed:true,pending:engineSetup({}),generated:true,sourceParts:sources};states.set(car,state);car.userData.engineRemoved=false;return state;
}
function fitEngine(car,next,baySize){
 const spec=stockEngineSpec(car.userData.vehicleId);next.rotation.y=spec?.orientation==='transverse'?0:Math.PI/2;
 next.updateMatrixWorld(true);const b=new T.Box3();for(const o of next.children)if(o.visible)b.union(new T.Box3().setFromObject(o));const size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3()),fit=Math.min(1,baySize.x/Math.max(.01,size.x),baySize.y/Math.max(.01,size.y),baySize.z/Math.max(.01,size.z));
 next.scale.setScalar(fit);next.position.copy(center.multiplyScalar(-fit));
}
export function prepareEngineBay(car){return !!initBay(car);}
function destroyAssembly(group){
 const geometries=new Set(),materials=new Set();
 group.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)materials.add(m);}});
 group.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
}
function park(state){
 if(!state.active)return;
 resetExplodedMotor(state.active);
 state.active.name=state.active===state.stock?'StoredStockEngine':'RemovedEngineAssembly';
 state.storage.add(state.active);state.active.visible=false;
}
function mountBuild(car,state,mods,target=state.mount){
 const buildKey=engineBuildKey(mods),visual=engineVisualId(car.userData.vehicleId,mods),replica=replicaReady(visual),key=buildKey+(replica?'|'+visual:'');
 if(state.active&&state.key===key){
  state.active.name='EngineAssembly';state.active.visible=true;target.add(state.active);return;
 }
 // Construct and fit first: an error must not delete the previously fitted motor.
 let next=state.stock;
 if(buildKey!=='stock'||replica){
  const factory={'supra-mk4':{name:'Original Supra turbo-six reference',layout:'turbo-six'},'bmw-m3-e92':{name:'Original E92 V8 reference',layout:'v8'},'bmw-m4-f82':{name:'Original F82 turbo-six reference',layout:'turbo-six'}};
  next=state.generated&&!mods.swap?createStockEngine(stockEngineSpec(car.userData.vehicleId)):createEngineAssembly(mods,engineSwap(car.userData.vehicleId,mods)||factory[car.userData.vehicleId]||stockEngineSpec(car.userData.vehicleId));
  next.rotation.y=stockEngineSpec(car.userData.vehicleId)?.orientation==='transverse'?0:Math.PI/2;
  if(replica){const exterior=cloneEngineReplica(visual);if(exterior){
   if(exterior.userData.modularEngine){destroyAssembly(next);next=exterior;next.userData.replica=false;next.userData.modularReplica=true;next.rotation.y=stockEngineSpec(car.userData.vehicleId)?.orientation==='transverse'?0:Math.PI/2;}
   else{next.userData.replica=true;for(const o of next.children){o.visible=false;o.userData.replicaInternal=Object.values(INTERNAL_COMPONENTS).some(p=>p.test(o.name));}next.add(exterior);}
  }}
  for(const o of next.children)if(/^(RadiatorCore|RadiatorFin|OilCooler)/.test(o.name)){o.visible=false;o.userData.chassisCooling=true;}
  next.updateMatrixWorld(true);const b=new T.Box3();for(const o of next.children)if(o.visible)b.union(new T.Box3().setFromObject(o));const size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
  const fit=Math.min(1,state.size.x*1.12/Math.max(.01,size.x),state.size.y*1.12/Math.max(.01,size.y),state.size.z*1.12/Math.max(.01,size.z));
  next.scale.setScalar(fit);next.position.copy(center.multiplyScalar(-fit));next.userData.buildKey=buildKey;
 }
 const previous=state.active,prior=previous&&exploded.get(previous),view=prior&&prior.target>0?{amount:prior.amount,key:previous.userData.inspectedPart}:null;park(state);if(previous&&previous!==state.stock)destroyAssembly(previous);
 next.name='EngineAssembly';next.visible=true;target.add(next);
 state.active=next;state.key=key;
 if(view&&target===state.stand?.socket&&next.userData.layout!=='authored-stock'){const e=explodeState(next);e.amount=view.amount;e.target=1;next.userData.cutaway=true;next.userData.inspectedPart=view.key;applyExplosion(next,e);}
}
export function applyEngineModel(car,mods){
 const state=initBay(car);if(!state||state.transfer)return false;
 const next=engineSetup(mods,car.userData.vehicleId);state.pending=next;
 if(state.installed)mountBuild(car,state,next);
 else if(state.stand)mountBuild(car,state,next,state.stand.socket);
 return true;
}
export function setEngineInstalled(car,installed,mods){
 const state=initBay(car);if(!state)return false;
 if(state.transfer)finishEngineTransfer(car);
 if(mods!==undefined)state.pending=engineSetup(mods,car.userData.vehicleId);
 if(installed){resetExplodedMotor(state.active);mountBuild(car,state,state.pending);state.installed=true;closeEngineStand(car);}
 else{park(state);state.installed=false;}
 car.userData.engineRemoved=!state.installed;return true;
}
export function engineBayStatus(car){
 const state=states.get(car);
 return {supported:!!state||supportsEngineBay(car),installed:state?.installed??true,transferring:!!state?.transfer,selected:state?.pending??null};
}

function ensureStand(car,state){
 if(!state.stand){
  const stand=buildEngineStand(),scale=car.getWorldScale(new T.Vector3());
  const center=car.getWorldPosition(new T.Vector3());center.x-=2.7;center.y=0;center.z+=.75;
  stand.root.position.copy(car.worldToLocal(center));stand.root.scale.set(1/scale.x,1/scale.y,1/scale.z);car.add(stand.root);state.stand=stand;
 }
 return state.stand;
}
export function openEngineStand(car){
 const state=initBay(car);if(!state||state.installed||state.transfer)return null;
 ensureStand(car,state);mountBuild(car,state,state.pending,state.stand.socket);return state.stand.root;
}
export function closeEngineStand(car){
 const state=states.get(car);if(!state)return;
 if(state.transfer)finishEngineTransfer(car);
 if(!state.stand)return;
 if(state.active)resetExplodedMotor(state.active);if(!state.installed)park(state);
 destroyAssembly(state.stand.root);state.stand=null;
}
export function engineStandMotor(car){return states.get(car)?.stand?.socket.children[0]||null;}
// The stand and installed motor use the same assembly and drive geometry.
function animateMotor(socket,rpm,time){
 if(!socket)return;
 const amplitude=rpm>0?.0015+Math.min(rpm,9000)*.00000035:0;
 const base=socket.userData.vibrationBase??=socket.position.toArray();
 socket.position.x=base[0]+Math.sin(time*72)*amplitude;socket.position.z=base[2]+Math.cos(time*83)*amplitude;
 const last=socket.userData.lastMotorTime??0,dt=Math.max(0,Math.min(.1,time-last));socket.userData.lastMotorTime=rpm>0?time:0;
 for(const name of ['Flywheel','CrankPulley','AccessoryPulley','TimingSprocket']){
  const mesh=socket.getObjectByName(name);
  if(mesh&&rpm>0){if(mesh.userData.spinAxis==='x'){mesh.rotateX(dt*rpm/60*Math.PI*2);continue;}if(socket.children[0]?.userData.modularReplica){if(name==='Flywheel')mesh.rotateX(dt*rpm/60*Math.PI*2);continue;}if(name==='Flywheel')mesh.rotateZ(dt*rpm/60*Math.PI*2);else if(name!=='TimingSprocket')mesh.rotateY(dt*rpm/60*Math.PI*2);}
 }
}
export function animateEngineStand(car,rpm,time){animateMotor(states.get(car)?.stand?.socket,rpm,time);}
export function animateInstalledEngine(car,rpm,time){const state=states.get(car);if(state?.installed)animateMotor(state.mount,rpm,time);}
// Directional offsets in engine-local metres. Keep mechanical groups together:
// the block remains the reference, heads lift, lower assembly drops, accessories
// move sideways. Imported exteriors remain visible and keep their actual textures.
const offsets={
 pistons:[0,.30,.04],rods:[0,-.22,.24],crankshaft:[0,-.33,-.06],camshafts:[0,.53,0],valves:[0,.42,-.14],bearings:[0,-.28,-.25],gasket:[0,.19,0],oilpump:[-.29,-.14,.17],timing:[-.32,.06,0],
 intake:[0,.12,.36],exhaust:[0,.02,-.37],fuel:[0,.25,.24],cooling:[0,-.04,.48],ecu:[.30,.15,-.24],flywheel:[.32,-.04,0],internals:[0,.67,0],head:[0,.28,0],sump:[0,-.48,0],block:[0,0,0],replica:[0,0,-.52],other:[.12,.05,-.17]
};
export function engineExplodeGroup(o){
 const n=o.name||'';
 if(n==='Rotor')return 'internals';if(n==='RotorHousing')return 'block';if(n==='RotorEndplate')return 'head';if(n==='EccentricShaft')return 'crankshaft';
 for(const [key,pattern] of Object.entries(INTERNAL_COMPONENTS))if(pattern.test(n))return key;
 if(n==='ReplicaExterior')return 'replica';
 if(/^(EngineBlock|BlockCastingWeb)/.test(n))return 'block';
 if(/^(CylinderHead|HeadBolt)/.test(n))return 'head';
 if(/^(Sump|OilDrainPlug)/.test(n))return 'sump';
 if(/^(ValveCover|CoverRib|CoverFastener|CamCoverLobe|VR6CamHousing|IgnitionCoil|IgnitionLead|OilFillerCap)/.test(n))return 'internals';
 if(/Intake|Airbox|AirFilter|FilterPleat|ThrottleBody|ThrottleClamp|ThrottleLinkage/.test(n))return 'intake';
 if(/Exhaust|Turbo|ChargePipe/.test(n))return 'exhaust';
 if(/Fuel|Injector/.test(n))return 'fuel';
 if(/Radiator|Coolant|OilCooler|OilHose/.test(n))return 'cooling';
 if(/ECU|WiringLoom/.test(n))return 'ecu';
 if(/Flywheel|Clutch|Bellhousing/.test(n))return 'flywheel';
 if(/Pulley|DriveBelt|Alternator/.test(n))return 'timing';
 return 'other';
}
function explodeState(motor){
 let s=exploded.get(motor);if(s)return s;
 s={amount:0,target:0,parts:motor.children.map(o=>({o,base:o.position.clone(),visible:o.visible,group:engineExplodeGroup(o)}))};exploded.set(motor,s);return s;
}
function applyExplosion(motor,s){
 const active=s.amount>0||s.target>0,selected=motor.userData.inspectedPart;
 for(const {o,base,visible,group} of s.parts){
  const offset=offsets[group]||offsets.other;
  const eligible=motor.userData.replica?(group==='replica'||o.userData.replicaInternal||['intake','exhaust','fuel','cooling','ecu','flywheel'].includes(group)&&!o.userData.chassisCooling):!o.userData.chassisCooling;
  o.visible=active?eligible:visible;
  // A small extra separation for the currently selected mechanical group.
  const extra=selected&&group===selected?1.14:1;
  o.position.copy(base).addScaledVector(new T.Vector3(...offset),s.amount*extra);
 }
}
function resetExplodedMotor(motor){
 if(!motor)return;const s=exploded.get(motor);if(s){s.amount=s.target=0;motor.userData.inspectedPart=null;applyExplosion(motor,s);exploded.delete(motor);}
 motor.userData.cutaway=false;motor.userData.inspectedPart=null;
}
export function stepEngineExplosion(car,dt){
 const motor=engineStandMotor(car),s=motor&&exploded.get(motor);if(!s||s.amount===s.target)return false;
 const diff=s.target-s.amount,step=Math.min(Math.abs(diff),Math.max(0,Math.min(.1,dt))*2.8);
 s.amount+=Math.sign(diff)*step;if(Math.abs(s.amount-s.target)<1e-5)s.amount=s.target;
 applyExplosion(motor,s);return true;
}
export function setEngineCutaway(car,enabled){
 const motor=engineStandMotor(car);if(!motor||motor.userData.layout==='authored-stock')return false;
 const s=explodeState(motor);s.target=enabled?1:0;motor.userData.cutaway=!!enabled;
 if(!enabled)motor.userData.inspectedPart=null;
 applyExplosion(motor,s);return true;
}
export function inspectEnginePart(car,key){
 const motor=engineStandMotor(car);if(!motor||motor.userData.layout==='authored-stock')return false;
 const valid=Object.hasOwn(offsets,key)&&!['head','sump','block','replica','other'].includes(key);
 motor.userData.inspectedPart=valid?key:null;
 if(valid){setEngineCutaway(car,true);}else{const s=exploded.get(motor);if(s)applyExplosion(motor,s);}
 return true;
}

const smooth=t=>t*t*(3-2*t);
export const ENGINE_TRANSFER_SECONDS=4.2;
export function transferWaypoint(from,to,height,t){
 t=Math.max(0,Math.min(1,t));const p=from.clone();
 if(t<.30){p.y=T.MathUtils.lerp(from.y,height,smooth(t/.30));}
 else if(t<.72){p.lerp(to,smooth((t-.30)/.42));p.y=height;}
 else{p.copy(to);p.y=T.MathUtils.lerp(height,to.y,smooth((t-.72)/.28));}
 return p;
}
export function beginEngineTransfer(car,install,mods){
 const state=initBay(car);if(!state||state.transfer||state.installed===!!install)return null;
 if(mods!==undefined)state.pending=engineSetup(mods,car.userData.vehicleId);
 const stand=ensureStand(car,state);
 if(install){mountBuild(car,state,state.pending,stand.socket);animateEngineStand(car,0,0);resetExplodedMotor(state.active);}
 else animateInstalledEngine(car,0,0);
 const source=install?stand.socket:state.mount,target=install?state.mount:stand.socket;
 const from=source.getWorldPosition(new T.Vector3()),to=target.getWorldPosition(new T.Vector3());
 const motor=state.active,bounds=new T.Box3().setFromObject(motor),motorHeight=bounds.max.y-from.y,lower=from.y-bounds.min.y,width=bounds.getSize(new T.Vector3()).x;
 const bonnet=car.getObjectByName('Bonnet'),bonnetTop=bonnet?new T.Box3().setFromObject(bonnet).max.y:1.4;
 const height=Math.max(from.y,to.y,Number.isFinite(bonnetTop)?bonnetTop:1.4)+Math.max(.35,lower+.20);
 const carrier=new T.Group();carrier.name='EngineHoistCarrier';car.add(carrier);
 const scale=car.getWorldScale(new T.Vector3());carrier.scale.set(1/scale.x,1/scale.y,1/scale.z);
 carrier.position.copy(car.worldToLocal(from.clone()));carrier.add(motor);
 const crane=buildTransferHoist();car.add(crane.root);
 // World-metre equipment frame follows the car's transform without duplicating the motor.
 const frameMatrix=new T.Matrix4().copy(car.matrixWorld).invert();frameMatrix.decompose(crane.root.position,crane.root.quaternion,crane.root.scale);
 for(const o of stand.root.children)if(/^Hoist/.test(o.name))o.visible=false;
 state.transfer={install:!!install,from,to,height,carrier,crane,target,motorHeight,width,elapsed:0};state.installed=false;
 car.userData.engineRemoved=true;car.userData.engineTransfer=true;
 crane.update(from,from.y+motorHeight,width);return stand.root;
}
export function stepEngineTransfer(car,dt){
 const state=states.get(car),a=state?.transfer;if(!a)return null;
 a.elapsed=Math.min(ENGINE_TRANSFER_SECONDS,a.elapsed+Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0)));
 const progress=a.elapsed/ENGINE_TRANSFER_SECONDS,p=transferWaypoint(a.from,a.to,a.height,progress);
 a.carrier.position.copy(car.worldToLocal(p.clone()));a.crane.update(p,p.y+a.motorHeight,a.width);
 const stage=progress<.30?'Lifting':progress<.72?'Moving engine':'Lowering';
 if(progress>=1){finishEngineTransfer(car);return {done:true,installed:state.installed,progress:1,stage:'Complete'};}
 return {done:false,installed:false,progress,stage};
}
export function finishEngineTransfer(car){
 const state=states.get(car),a=state?.transfer;if(!a)return false;
 state.transfer=null;a.target.add(state.active);
 a.carrier.removeFromParent();destroyAssembly(a.crane.root);
 state.installed=a.install;car.userData.engineRemoved=!a.install;car.userData.engineTransfer=false;
 if(a.install)closeEngineStand(car);
 else if(state.stand)for(const o of state.stand.root.children)if(/^Hoist/.test(o.name))o.visible=true;
 return true;
}
