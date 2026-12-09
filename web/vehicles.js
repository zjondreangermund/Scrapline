import {tuneVehicle} from './racePhysics.js';
import {engineSetup,engineSwap,buildEffects,vehicleMass} from './engineUpgrades.js';
import {LSD_CARS} from './differentialGrip.js';
import {PREVIEW_VOICES,FLEET_SOUND_IDS} from './engineSoundVoices.js';
import {UPLOADED_FLEET} from './uploadedFleet.js';
import {COMBUSTION_PROFILES} from './combustionProfiles.js';
import {STEADY_ENGINES} from "./steadyEngines.js";
import { ENGINE_BANKS } from "./engineBanks.js";
// Vehicle-owned instrument and transmission configuration. Importers may set
// scene.userData.vehicleId; unknown profiles always fall back to a manual car.
export const VEHICLES={
  'golf-mk1':{id:'golf-mk1',name:'Golf Mk1',factoryGearbox:'manual',
    tach:{label:'GOLF MK1',maxRpm:8000,redline:6500},
    launch:{min:3400,max:4000,reaction:.45},shift:{min:6375,max:6525},
    speedometer:{maxKmh:240},engine:{power:1},
    traction:{drivenAxle:'front',shiftSquealPower:{2:.85,3:1.2}},
    audio:{mode:'rpm-bank',steady:STEADY_ENGINES.golf,layers:ENGINE_BANKS.golf,baseRpm:3000,cylinders:4,roar:.4,
      label:'Stabilized Golf tone · exact Mk1 recording pending'}},
  'supra-mk4':{id:'supra-mk4',name:'Toyota Supra Mk4',factoryGearbox:'manual',gearboxLabel:'6-SPEED MANUAL',
    tach:{label:'SUPRA MK4',maxRpm:9000,redline:7200},launch:{min:3800,max:4400,reaction:.45},shift:{min:6875,max:7025},
    speedometer:{maxKmh:320},engine:{power:1.25},traction:{drivenAxle:'rear',shiftSquealPower:{2:.85,3:1.2}},
    drivetrain:{gears:[0,69,113,160,204,251,300],idle:900,limiter:7200,rpmAtTop:7200,shiftAt:6950,maxSpeed:310,earlyRpm:4300,lateRpm:7100},
    audio:{mode:'rpm-bank',steady:STEADY_ENGINES.supra,layers:ENGINE_BANKS.supra,url:'/game/assets/audio/supra-engine.wav',baseRpm:3200,cylinders:6,character:'turbo-six',roar:.4,label:'Stabilized Supra recording tone'}},
  'bmw-m3-e92':{id:'bmw-m3-e92',name:'BMW M3 E92',factoryGearbox:'manual',gearboxLabel:'6-SPEED MANUAL',
    tach:{label:'M3 E92',maxRpm:10000,redline:8400},launch:{min:4200,max:4800,reaction:.45},shift:{min:8175,max:8325},
    speedometer:{maxKmh:330},engine:{power:1.3},traction:{drivenAxle:'rear',shiftSquealPower:{2:.85,3:1.2}},
    drivetrain:{gears:[0,69,117,173,221,267,310],idle:900,limiter:8400,rpmAtTop:8400,shiftAt:8250,maxSpeed:310,earlyRpm:5000,lateRpm:8350},
    audio:{mode:'rpm-bank',steady:STEADY_ENGINES.bmw,layers:ENGINE_BANKS.bmw,url:'/game/assets/audio/bmw-engine.wav',baseRpm:3000,cylinders:8,character:'v8',roar:.45,label:'Stabilized M3 tone · E92 match unverified'}},
  'porsche-gt3-rs':{id:'porsche-gt3-rs',name:'Porsche 911 GT3 RS',factoryGearbox:'dsg',gearboxLabel:'7-SPEED PDK',
    tach:{label:'911 GT3 RS',maxRpm:10000,redline:9000},launch:{min:4600,max:5200,reaction:.45},shift:{min:8775,max:8925},
    speedometer:{maxKmh:350},engine:{power:1.65},traction:{drivenAxle:'rear',shiftSquealPower:{2:.85,3:1.2}},
    drivetrain:{gears:[0,79,125,171,213,249,282,310],idle:1000,limiter:9000,rpmAtTop:9000,shiftAt:8850,maxSpeed:310,earlyRpm:5500,lateRpm:8950,shiftSeconds:.065},
    audio:{mode:'rpm-bank',steady:STEADY_ENGINES.porsche,layers:ENGINE_BANKS.porsche,url:'/game/assets/audio/porsche-engine.wav',baseRpm:5200,cylinders:6,character:'flat-six',roar:.35,label:'Stabilized 911 tone · GT3 RS match unverified'}},
  "bmw-e39":{
    "id":"bmw-e39","name":"BMW E39","factoryGearbox":"manual","gearboxLabel":"6-SPEED MANUAL",
    "instruments":{"text":"#f5aa62","rim":"#8b7565","needle":"#ef492e"},"tach":{"label":"E39","maxRpm":8000,"redline":7000},
    "launch":{"min":3800,"max":4400,"reaction":0.45},"shift":{"min":6775,"max":6925},
    "speedometer":{"maxKmh":300},"engine":{"power":1.28},"traction":{"drivenAxle":"rear","shiftSquealPower":{"2":0.85,"3":1.2}},
    "drivetrain":{"gears":[0,67,112,166,216,266,305],"idle":850,"limiter":7000,"rpmAtTop":7000,"shiftAt":6850.0,"maxSpeed":305,"earlyRpm":4300,"lateRpm":6950},
    "audio":{"mode":"rpm-bank","steady":STEADY_ENGINES.bmw,"layers":ENGINE_BANKS.bmw,"url":"/game/assets/audio/bmw-engine.wav","baseRpm":3000,"cylinders":8,"character":"v8","roar":0.4,"label":"M3 recording substitute \u00b7 exact E39 V8 sound pending"},
  },
  "bmw-m4-f82":{
    "id":"bmw-m4-f82","name":"BMW M4 F82","factoryGearbox":"manual","gearboxLabel":"6-SPEED MANUAL",
    "instruments":{"text":"#f4f8ff","rim":"#609ad0","needle":"#f24b39"},"tach":{"label":"M4 F82","maxRpm":9000,"redline":7600},
    "launch":{"min":3900,"max":4500,"reaction":0.45},"shift":{"min":7275,"max":7425},
    "speedometer":{"maxKmh":330},"engine":{"power":1.48},"traction":{"drivenAxle":"rear","shiftSquealPower":{"2":0.85,"3":1.2}},
    "drivetrain":{"gears":[0,72,122,179,233,281,325],"idle":850,"limiter":7600,"rpmAtTop":7600,"shiftAt":7350.0,"maxSpeed":325,"earlyRpm":4300,"lateRpm":7550},
    "audio":{"mode":"rpm-bank","steady":STEADY_ENGINES.supra,"layers":ENGINE_BANKS.supra,"url":"/game/assets/audio/supra-engine.wav","baseRpm":3000,"cylinders":6,"character":"turbo-six","roar":0.4,"label":"Turbo-six recording substitute \u00b7 exact M4 sound pending"},
  },
  "skyline-r33":{
    "id":"skyline-r33","name":"Nissan Skyline GT-R R33","factoryGearbox":"manual","gearboxLabel":"5-SPEED MANUAL",
    "instruments":{"text":"#f7f7f7","rim":"#777777","needle":"#ff382d"},"tach":{"label":"GT-R R33","maxRpm":10000,"redline":8000},
    "launch":{"min":4200,"max":4800,"reaction":0.45},"shift":{"min":7675,"max":7825},
    "speedometer":{"maxKmh":320},"engine":{"power":1.33},"traction":{"drivenAxle":"all","shiftSquealPower":{"2":0.85,"3":1.2}},
    "drivetrain":{"gears":[0,69,114,166,221,285],"idle":850,"limiter":8000,"rpmAtTop":8000,"shiftAt":7750.0,"maxSpeed":285,"earlyRpm":4300,"lateRpm":7950},
    "audio":{"mode":"rpm-bank","steady":STEADY_ENGINES.supra,"layers":ENGINE_BANKS.supra,"url":"/game/assets/audio/supra-engine.wav","baseRpm":3000,"cylinders":6,"character":"turbo-six","roar":0.4,"label":"Turbo-six recording substitute \u00b7 exact RB26 sound pending"},
  },
  "bmw-e36":{
    "id":"bmw-e36","name":"BMW E36","factoryGearbox":"manual","gearboxLabel":"5-SPEED MANUAL",
    "instruments":{"text":"#f5aa62","rim":"#8b7565","needle":"#ef492e"},"tach":{"label":"E36","maxRpm":8000,"redline":6800},
    "launch":{"min":3400,"max":4000,"reaction":0.45},"shift":{"min":6475,"max":6625},
    "speedometer":{"maxKmh":260},"engine":{"power":1.04},"traction":{"drivenAxle":"rear","shiftSquealPower":{"2":0.85,"3":1.2}},
    "drivetrain":{"gears":[0,60,101,150,201,260],"idle":850,"limiter":6800,"rpmAtTop":6800,"shiftAt":6550.0,"maxSpeed":260,"earlyRpm":4300,"lateRpm":6750},
    "audio":{"mode":"rpm-bank","steady":STEADY_ENGINES.supra,"layers":ENGINE_BANKS.supra,"url":"/game/assets/audio/supra-engine.wav","baseRpm":3000,"cylinders":6,"character":"inline-six","roar":0.4,"label":"Six-cylinder recording substitute \u00b7 exact E36 sound pending"},
  },
  // RX-7 drivetrain values are gameplay balancing, not certified factory performance.
  'mazda-rx7':{id:'mazda-rx7',name:'Mazda RX-7',factoryGearbox:'manual',gearboxLabel:'5-SPEED MANUAL',
    tach:{label:'RX-7',maxRpm:10000,redline:8000},launch:{min:4000,max:4600,reaction:.45},shift:{min:7675,max:7825},
    speedometer:{maxKmh:300},engine:{power:1.19},traction:{drivenAxle:'rear',shiftSquealPower:{2:.85,3:1.2}},
    drivetrain:{gears:[0,65,109,157,211,270],idle:900,limiter:8000,rpmAtTop:8000,shiftAt:7750,maxSpeed:270,earlyRpm:4300,lateRpm:7950},
    audio:{mode:'rpm-bank',steady:STEADY_ENGINES.supra,layers:ENGINE_BANKS.supra,url:'/game/assets/audio/supra-engine.wav',baseRpm:3200,cylinders:2,character:'rotary',roar:.35,label:'Substitute engine sound · authentic RX-7 recording pending'}},
  generic:{id:'generic',name:'Project car',factoryGearbox:'manual',
    tach:{label:'SPORT',maxRpm:8000,redline:6500},
    launch:{min:3400,max:4000,reaction:.45},shift:{min:6375,max:6525},audio:null}
};
// Keep every existing profile unchanged; these models have separate saved builds.
for(const spec of UPLOADED_FLEET){
 const base=VEHICLES[spec.soundBase],automatic=spec.gearbox!=='manual';
 VEHICLES[spec.id]={...base,id:spec.id,name:spec.title,factoryGearbox:spec.gearbox,
  gearboxLabel:(spec.gears.length-1)+'-SPEED '+(spec.gearbox==='dsg'?'DUAL CLUTCH':automatic?'AUTOMATIC':'MANUAL'),
  tach:{label:spec.badge,maxRpm:Math.ceil((spec.limiter+1000)/1000)*1000,redline:spec.limiter},
  launch:{min:3400,max:4000,reaction:.45},shift:{min:spec.limiter-325,max:spec.limiter-175},
  speedometer:{maxKmh:Math.ceil(spec.gears.at(-1)/20)*20+20},engine:{power:spec.power},
  traction:{drivenAxle:spec.axle,shiftSquealPower:{2:.85,3:1.2}},
  drivetrain:{gears:spec.gears,idle:900,limiter:spec.limiter,rpmAtTop:spec.limiter,shiftAt:spec.limiter-250,maxSpeed:spec.gears.at(-1),earlyRpm:4000,lateRpm:spec.limiter-100,shiftSeconds:automatic?.09:.14},
  audio:{...base.audio,url:base.audio.url||base.audio.layers[0].url,creditVehicle:spec.soundBase,label:'Substitute '+base.name+' sound · authentic '+spec.badge+' recording pending'}
 };
}
for(const [id,config] of Object.entries(COMBUSTION_PROFILES)){
  Object.assign(VEHICLES[id].audio,{synthesis:config,label:VEHICLES[id].name+' · original engine-layout sound'});
}
// Approved voices and the remaining individual generated profiles. The audio
// limiter uses the physics limit; tach redline can mark an earlier shift point.
for(const [id,voiceId] of Object.entries(FLEET_SOUND_IDS)){
 const profile=VEHICLES[id],voice=PREVIEW_VOICES[voiceId],limiter=profile.drivetrain?.limiter??7500;
 profile.audio={...profile.audio,limiter,forcedInduction:!!voice.boost||!!voice.config.turbo||['rx7-13b','supra-2jz'].includes(voiceId),
  synthesis:{...voice.config,previewVoice:voiceId,limiter},label:voice.label+' · generated sound'};
}
for(const [id,p] of Object.entries(VEHICLES))if(p.traction)p.traction.differential=p.traction.drivenAxle==='all'?'locked':LSD_CARS.has(id)?'lsd':'open';
// R8 now uses the requested RS3-inspired exhaust voice in every driving mode.
Object.assign(VEHICLES['audi-r8-gt-2011'].audio,{recordedBank:null,recordedProcessor:null,steady:null,layers:[],url:null,cylinders:10,forcedInduction:false,label:'R8 GT · RS3-inspired V10 roar · original game sound'});
const swapProfiles=new Map();
function baseVehicleProfile(id='golf-mk1',mods){
 const base=VEHICLES[id]||VEHICLES.generic,swap=engineSwap(id,mods);if(!swap)return base;
 const key=id+'/'+mods.swap;if(swapProfiles.has(key))return swapProfiles.get(key);
 const donor=VEHICLES[swap.donor],baseTune=tuneVehicle(base.drivetrain),limit=donor.drivetrain.limiter,ratio=limit/baseTune.limiter;
 const profile={...base,engineName:swap.name,engine:{...base.engine,power:swap.power,swap:mods.swap},
  tach:{...donor.tach,label:swap.name},launch:{...donor.launch},shift:{...donor.shift},
  drivetrain:{...baseTune,idle:donor.drivetrain.idle,limiter:limit,rpmAtTop:limit,shiftAt:donor.drivetrain.shiftAt,earlyRpm:donor.drivetrain.earlyRpm,lateRpm:donor.drivetrain.lateRpm,gears:baseTune.gears.map(v=>v*ratio),maxSpeed:baseTune.maxSpeed*ratio},
  audio:{...donor.audio,label:swap.name+' swap · '+donor.audio.label},speedometer:{maxKmh:Math.ceil(baseTune.maxSpeed*ratio/20)*20+20}};
 swapProfiles.set(key,profile);return profile;
}
// Simulated transmission fitments. Gear tops are road speeds at rpmAtTop;
// the engine, fuel/ignition map and peak power remain unchanged.
export const GEARBOX_OPTIONS=Object.freeze({
 factory:{label:'Factory gearbox'},
 'manual-5':{label:'5-speed manual',count:5,type:'manual',shift:.12},
 'manual-6':{label:'6-speed manual',count:6,type:'manual',shift:.12},
 'sequential-6':{label:'6-speed sequential',count:6,type:'manual',shift:.075},
 'sequential-7':{label:'7-speed sequential',count:7,type:'manual',shift:.075},
 'dsg-6':{label:'6-speed dual clutch',count:6,type:'dsg',shift:.065},
 'dsg-7':{label:'7-speed dual clutch',count:7,type:'dsg',shift:.065},
 'automatic-8':{label:'8-speed automatic',count:8,type:'automatic',shift:.09},
 'automatic-conversion':{label:'Legacy automatic conversion',type:'automatic'}
});
export function gearboxSelection(value){return typeof value==='string'&&Object.hasOwn(GEARBOX_OPTIONS,value)?value:'factory';}
const originalProfile=id=>VEHICLES[id]||VEHICLES.generic;
export function vehicleProfile(id='golf-mk1',raw,gearbox='factory'){
 const mods=engineSetup(raw,id),base=originalProfile(id),swap=engineSwap(id,mods),effects=buildEffects(mods),mass=vehicleMass(id,mods);
 let profile=base;
 if(swap){
  const donor=originalProfile(swap.donor),original=tuneVehicle(base.drivetrain),source=tuneVehicle(donor.drivetrain);if(mods.swap==='bmw-s54')Object.assign(source,{limiter:8000,rpmAtTop:8000,shiftAt:7750,earlyRpm:4300,lateRpm:7950});const ratio=source.limiter/original.limiter;
  profile={...base,engineName:swap.name,engine:{...base.engine,power:swap.power,swap:mods.swap},tach:{...donor.tach,label:swap.name,redline:source.limiter,maxRpm:Math.ceil((source.limiter+500)/1000)*1000},launch:{...donor.launch},shift:{min:source.shiftAt-75,max:source.shiftAt+75},
   drivetrain:{...original,idle:source.idle,limiter:source.limiter,rpmAtTop:source.limiter,shiftAt:source.shiftAt,earlyRpm:source.earlyRpm,lateRpm:source.lateRpm,gears:original.gears.map(g=>g*ratio),maxSpeed:original.maxSpeed*ratio},
   audio:{...donor.audio,limiter:source.limiter,synthesis:donor.audio.synthesis?{...donor.audio.synthesis,limiter:source.limiter}:undefined,label:swap.name+' conversion · existing game donor voice'},speedometer:{maxKmh:Math.ceil(original.maxSpeed*ratio/20)*20+20}};
 }
 const choice=GEARBOX_OPTIONS[gearboxSelection(gearbox)];
 let drivetrain=tuneVehicle(profile.drivetrain);
 if(choice.count){const first=drivetrain.gears[1],last=drivetrain.gears.at(-1),count=drivetrain.gears.length-1;drivetrain={...drivetrain,gears:choice.count===count?drivetrain.gears.slice():[0,...Array.from({length:choice.count},(_,i)=>first*Math.pow(last/first,i/(choice.count-1)))],shiftSeconds:choice.shift};profile={...profile,factoryGearbox:choice.type,gearboxLabel:choice.label.toUpperCase(),equippedGearbox:gearboxSelection(gearbox)};}
 // Engine effects and mass travel with the tune into the existing race/dyno integrator.
 return {...profile,mass,drivetrain:{...drivetrain,massKg:mass.massKg,engineEffects:effects,shiftSeconds:drivetrain.shiftSeconds*(1-effects.shift)}};
}

export function canAutoShift(profile,equippedGearbox){
 const key=gearboxSelection(equippedGearbox??profile.equippedGearbox);
 if(key!=='factory')return ['dsg','automatic'].includes(GEARBOX_OPTIONS[key].type);
 return ['dsg','automatic'].includes(profile.factoryGearbox);
}
export function readGearbox(profile,storage){
 try{const selected=gearboxSelection(storage.getItem('scrapline-gearbox-'+profile.id));return selected==='factory'?(profile.equippedGearbox||profile.factoryGearbox):selected;}
 catch{return profile.equippedGearbox||profile.factoryGearbox;}
}
