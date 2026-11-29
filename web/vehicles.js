import { ENGINE_BANKS } from "./engineBanks.js";
// Vehicle-owned instrument and transmission configuration. Importers may set
// scene.userData.vehicleId; unknown profiles always fall back to a manual car.
export const VEHICLES={
  'golf-mk1':{id:'golf-mk1',name:'Golf Mk1',factoryGearbox:'manual',
    tach:{label:'GOLF MK1',maxRpm:8000,redline:6500},
    launch:{min:3400,max:4000,reaction:.45},shift:{min:6375,max:6525},
    speedometer:{maxKmh:240},engine:{power:1},
    traction:{drivenAxle:'front',shiftSquealPower:{2:.85,3:1.2}},
    audio:{mode:'rpm-bank',layers:ENGINE_BANKS.golf,baseRpm:3000,cylinders:4,roar:.4,
      label:'Golf GTI recording · Mk1 generation unverified'}},
  'supra-mk4':{id:'supra-mk4',name:'Toyota Supra Mk4',factoryGearbox:'manual',gearboxLabel:'6-SPEED MANUAL',
    tach:{label:'SUPRA MK4',maxRpm:9000,redline:7200},launch:{min:3800,max:4400,reaction:.45},shift:{min:6875,max:7025},
    speedometer:{maxKmh:320},engine:{power:1.25},traction:{drivenAxle:'rear',shiftSquealPower:{2:.85,3:1.2}},
    drivetrain:{gears:[0,69,113,160,204,251,300],idle:900,limiter:7200,rpmAtTop:7200,shiftAt:6950,maxSpeed:310,earlyRpm:4300,lateRpm:7100},
    audio:{mode:'rpm-bank',layers:ENGINE_BANKS.supra,url:'/game/assets/audio/supra-engine.wav',baseRpm:3200,cylinders:6,character:'turbo-six',roar:.4,label:'Supra dyno recording · RPM layers'}},
  'bmw-m3-e92':{id:'bmw-m3-e92',name:'BMW M3 E92',factoryGearbox:'manual',gearboxLabel:'6-SPEED MANUAL',
    tach:{label:'M3 E92',maxRpm:10000,redline:8400},launch:{min:4200,max:4800,reaction:.45},shift:{min:8175,max:8325},
    speedometer:{maxKmh:330},engine:{power:1.3},traction:{drivenAxle:'rear',shiftSquealPower:{2:.85,3:1.2}},
    drivetrain:{gears:[0,69,117,173,221,267,310],idle:900,limiter:8400,rpmAtTop:8400,shiftAt:8250,maxSpeed:310,earlyRpm:5000,lateRpm:8350},
    audio:{mode:'rpm-bank',layers:ENGINE_BANKS.bmw,url:'/game/assets/audio/bmw-engine.wav',baseRpm:3000,cylinders:8,character:'v8',roar:.45,label:'M3 recording · E92 generation unverified'}},
  'porsche-gt3-rs':{id:'porsche-gt3-rs',name:'Porsche 911 GT3 RS',factoryGearbox:'dsg',gearboxLabel:'7-SPEED PDK',
    tach:{label:'911 GT3 RS',maxRpm:10000,redline:9000},launch:{min:4600,max:5200,reaction:.45},shift:{min:8775,max:8925},
    speedometer:{maxKmh:350},engine:{power:1.65},traction:{drivenAxle:'rear',shiftSquealPower:{2:.85,3:1.2}},
    drivetrain:{gears:[0,79,125,171,213,249,282,310],idle:1000,limiter:9000,rpmAtTop:9000,shiftAt:8850,maxSpeed:310,earlyRpm:5500,lateRpm:8950,shiftSeconds:.065},
    audio:{mode:'rpm-bank',layers:ENGINE_BANKS.porsche,url:'/game/assets/audio/porsche-engine.wav',baseRpm:5200,cylinders:6,character:'flat-six',roar:.35,label:'911 / Porsche recordings · GT3 RS unverified'}},
  generic:{id:'generic',name:'Project car',factoryGearbox:'manual',
    tach:{label:'SPORT',maxRpm:8000,redline:6500},
    launch:{min:3400,max:4000,reaction:.45},shift:{min:6375,max:6525},audio:null}
};
export function vehicleProfile(id='golf-mk1'){return VEHICLES[id]||VEHICLES.generic;}
export function canAutoShift(profile,equippedGearbox){
  return ['dsg','automatic'].includes(profile.factoryGearbox)||equippedGearbox==='automatic-conversion';
}
export function readGearbox(profile,storage){
  try{return storage.getItem('scrapline-gearbox-'+profile.id)==='automatic-conversion'?'automatic-conversion':profile.factoryGearbox;}
  catch{return profile.factoryGearbox;}
}
