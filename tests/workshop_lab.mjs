import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {JSDOM} from 'jsdom';
import {applyEngineModel,setEngineInstalled,openEngineStand,closeEngineStand,engineStandMotor,animateEngineStand,setEngineCutaway,stepEngineExplosion} from '../web/engineModels.js';
import {buildDyno} from '../web/workshopEquipment.js';
import {dynoSweep,dynoRunFrame,dynoMotion} from '../web/workshopDyno.js';
import {serviceSetup,serviceHealth,partHealth,serviceCondition,recordService,repairService,serviceCost,serviceDriveFactor} from '../web/workshopService.js';
import {drawDynoGraph} from '../web/garageLab.js';
import {newVehicle} from '../web/racePhysics.js';
import {vehicleProfile} from '../web/vehicles.js';
import {rigWheels,groundVehicle} from '../web/carDetails.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const b=gunzipSync(readFileSync('game/assets/golf_mk1_black_snow.glb.gz'));
const {scene:car}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
Object.assign(car.userData,car.getObjectByName('GolfMk1BlackSnow').userData);
const size=new T.Box3().setFromObject(car).getSize(new T.Vector3());car.scale.setScalar(4.15/Math.max(size.x,size.z));rigWheels(car);groundVehicle(car,.006);
applyEngineModel(car,{});const mount=car.getObjectByName('EngineBayMount'),stock=mount.children[0],storage=car.getObjectByName('EngineStorage');
assert.equal(openEngineStand(car),null,'installed motor cannot also appear on stand');
setEngineInstalled(car,false);const stand=openEngineStand(car);
assert.ok(stand.getObjectByName('HoistColumn'));assert.equal(engineStandMotor(car),stock);assert.equal(mount.children.length,0);
applyEngineModel(car,{swap:'vw-32vr6',intake:'race'});const swap=engineStandMotor(car);
assert.equal(swap.userData.layout,'vr6');assert.equal(stock.parent,storage);assert.equal(mount.children.length,0);assert.ok(swap.getObjectByName('ConeAirFilter'));assert.ok(swap.getObjectByName('DriveBelt'));const cover=swap.getObjectByName('ValveCover'),rest=cover.position.clone();assert.ok(setEngineCutaway(car,true));for(let i=0;i<10;i++)stepEngineExplosion(car,.05);assert.equal(swap.getObjectByName('EngineBlock').visible,true);assert.ok(cover.visible&&cover.position.distanceTo(rest)>.3);assert.ok(setEngineCutaway(car,false));for(let i=0;i<10;i++)stepEngineExplosion(car,.05);assert.equal(swap.getObjectByName('EngineBlock').visible,true);assert.ok(cover.position.distanceTo(rest)<1e-6);
animateEngineStand(car,5000,1);assert.notEqual(stand.getObjectByName('EngineStandSocket').position.z,0);
animateEngineStand(car,0,0);assert.equal(stand.getObjectByName('EngineStandSocket').position.z,0);
setEngineInstalled(car,true);assert.equal(mount.children[0],swap);assert.equal(car.getObjectByName('EngineStand'),undefined);
setEngineInstalled(car,false);openEngineStand(car);closeEngineStand(car);assert.equal(mount.children.length,0);assert.equal(swap.parent,storage);setEngineInstalled(car,true);
const rig=buildDyno(car);assert.equal(rig.wheels.length,4);assert.equal(rig.rollers.length,8);assert.ok(rig.root.getObjectByName('DynoCoolingFan'));
const p=vehicleProfile('golf-mk1'),factory=dynoSweep(p,{},{}),tuned=dynoSweep(p,{intake:'race',ecu:'race',internals:'race'},{}),worn=dynoSweep(p,{}, {},{engineHealth:45,serviceClutch:55,serviceTyres:70,serviceGearbox:70});
assert.ok(factory.samples.length>=25);for(const sample of factory.samples)for(const n of Object.values(sample))assert.ok(Number.isFinite(n));
assert.ok(tuned.peak.hp>factory.peak.hp);assert.ok(worn.peak.hp<factory.peak.hp);assert.ok(factory.quarter>0&&tuned.quarter<factory.quarter);
assert.ok(factory.zero100>0);assert.deepEqual(dynoSweep(p,{},{}),factory);
const dom=new JSDOM(readFileSync('web/index.html','utf8'));const d=dom.window.document;drawDynoGraph(d.getElementById('dyno-graph'),tuned,factory);assert.equal(d.querySelectorAll('#dyno-graph polyline').length,3);
for(const id of ['engine-stand-view','dyno-view','installed-engine-test','engine-cutaway','workshop-test-start','workshop-test-stop','workshop-rev','service-engine','service-clutch','service-gearbox','service-tyres'])assert.ok(d.getElementById(id),id);
let s=serviceSetup({});assert.equal(s.credits,500);assert.equal(serviceHealth(s,{}),100);assert.equal(serviceDriveFactor({}),1);assert.equal(serviceDriveFactor(serviceCondition(s,{})),1);
s=recordService(s,{},{engineHealth:95,launchKind:'spin',stats:{shifts:[{quality:'late'}]},tyreHeat:60},{completed:true,driven:true});assert.equal(s.credits,575);assert.equal(serviceHealth(s,{}),95);assert.equal(serviceHealth(s,{swap:'vw-32vr6'}),100);assert.ok(s.clutch<100&&s.gearbox<100&&s.tyres<100);assert.ok(serviceDriveFactor(serviceCondition(s,{}))<1);
const cost=serviceCost(s,{},'engine');const fixed=repairService(s,{},'engine');assert.equal(fixed.credits,s.credits-cost);assert.equal(serviceHealth(fixed,{}),100);assert.equal(repairService({...s,credits:0},{},'engine'),null);
assert.deepEqual(serviceSetup(JSON.parse(JSON.stringify(s))),s);
let hot=recordService(serviceSetup({}),{swap:'vw-20t'},{engineHealth:80,enginePeakHeat:120,engineAbuseTime:0,serviceTurbocharged:true});assert.equal(partHealth(hot,{swap:'vw-20t'},'cooling'),80);assert.equal(partHealth(hot,{swap:'vw-20t'},'gasket'),80);assert.equal(partHealth(hot,{swap:'vw-20t'},'induction'),80);assert.equal(partHealth(hot,{swap:'vw-20t'},'internals'),100);hot=repairService(hot,{swap:'vw-20t'},'cooling');assert.equal(partHealth(hot,{swap:'vw-20t'},'cooling'),100);assert.equal(serviceHealth(hot,{swap:'vw-20t'}),80);dom.window.close();
console.log('WORKSHOP_LAB_OK original engine on stand, exclusive reinstall, wheel-aligned dyno, actual physics comparison, saved solo wear and repair costs');

const tune=newVehicle(1,p.drivetrain,{}).tune;
assert.equal(factory.samples.at(-1).rpm,tune.limiter);
const phases=new Set(),gears=new Set();let maxRpm=0,prior=null,state={},peakOffset=0,shiftRelease=false;
for(let time=0;time<60;time+=.02){
 const frame=dynoRunFrame(factory,tune,time);phases.add(frame.phase);gears.add(frame.gear);maxRpm=Math.max(maxRpm,frame.rpm);
 if(prior&&prior.gear!==frame.gear){assert.ok(Math.abs(prior.speed-frame.speed)<.2,'roller speed jumps at shift');assert.ok(frame.rpm<prior.rpm,'RPM must fall on shift');}
 const motion=dynoMotion(state,frame,.02,1.5,true);assert.ok(motion.offset>=-.045&&motion.offset<=.085);peakOffset=Math.max(peakOffset,motion.offset);
 if(prior&&prior.gear!==frame.gear)shiftRelease=true;
 prior=frame;if(frame.done){assert.equal(frame.speed,0);assert.equal(frame.throttle,0);break;}
}
assert.ok(shiftRelease&&peakOffset>.03&&maxRpm>=tune.limiter-1);
for(const phase of ['RUN-UP','SHIFT','POWER PULL','REV LIMITER','COAST DOWN'])assert.ok(phases.has(phase),phase);
assert.equal(gears.size,factory.gear);
let na={},turbo={};for(let i=0;i<150;i++){dynoMotion(na,{gear:3,rpm:5500,load:1},.02,1.5,false);dynoMotion(turbo,{gear:3,rpm:5500,load:1},.02,1.5,true);}assert.ok(turbo.offset>na.offset);
const oldAnchors=rig.tieDowns.map(t=>t.anchor.clone()),oldMounts=rig.tieDowns.map(t=>t.strap.userData.mountA.slice());
car.position.z+=.06;rig.updateTieDowns();for(let i=0;i<4;i++){assert.deepEqual(rig.tieDowns[i].anchor.toArray(),oldAnchors[i].toArray());assert.notDeepEqual(rig.tieDowns[i].strap.userData.mountA,oldMounts[i]);}
for(const id of ['golf-mk1','supra-mk4','porsche-gt3-rs']){const profile=vehicleProfile(id,{},'automatic-8'),t=newVehicle(1,profile.drivetrain,{}).tune,result=dynoSweep(profile,{}, {},{},8);assert.equal(result.samples.at(-1).rpm,t.limiter);assert.equal(result.gear,8);}
console.log('DYNO_CUTOUT_OK full limiter, continuous shifts, restrained turbo motion, fixed anchors, coast-down and 8-speed fitment');
