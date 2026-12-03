import {vehicleProfile} from './vehicles.js';
import {enginePower,engineSetup} from './engineUpgrades.js';
import {tuningSetup} from './raceTuning.js';
import {tuneVehicle} from './racePhysics.js';
const rivals=[
 {id:'rook',name:'Rook',car:'golf-mk1',skill:'Rookie',paint:'#e8e4d9',mods:{},reaction:[.42,.64],mistake:.35,shiftOffset:-230},
 {id:'sparky',name:'Sparky',car:'honda-ek9-1998',skill:'Rookie',paint:'#e6a928',mods:{intake:'sport'},reaction:[.36,.58],mistake:.25,shiftOffset:-180},
 {id:'diesel',name:'Diesel',car:'bmw-e36',skill:'Street',paint:'#263b52',mods:{intake:'sport',exhaust:'sport',ecu:'sport'},reaction:[.25,.43],mistake:.12,shiftOffset:-90},
 {id:'vex',name:'Vex',car:'ford-fiesta-st-2014',skill:'Street',paint:'#a82b36',mods:{intake:'sport',exhaust:'race',ecu:'sport'},reaction:[.23,.41],mistake:.10,shiftOffset:-65},
 {id:'ghost',name:'Ghost',car:'supra-mk4',skill:'Pro',paint:'#334e77',mods:{intake:'race',exhaust:'race',ecu:'race',fuel:'race',cooling:'race'},reaction:[.13,.27],mistake:.04,shiftOffset:0},
 {id:'redline',name:'Redline',car:'golf-mk1',skill:'Pro',paint:'#962b38',mods:{swap:'toyota-2jz',intake:'race',exhaust:'race',ecu:'race',fuel:'race',cooling:'race',internals:'race'},tune:{ignition:7500,mixture:7500,powerBand:10000,clutch:7500,gearRatios:[8500,8500,8500,6500,1500]},reaction:[.12,.25],mistake:.03,shiftOffset:0},
 {id:'apex',name:'Apex',car:'skyline-r35',skill:'Elite',paint:'#555d68',mods:{intake:'race',exhaust:'race',ecu:'race',fuel:'race',cooling:'race',internals:'race'},reaction:[.09,.20],mistake:.015,shiftOffset:0},
 {id:'phantom',name:'Phantom',car:'porsche-gt3-rs',skill:'Elite',paint:'#34353c',mods:{intake:'race',exhaust:'race',ecu:'race',cooling:'race',internals:'race'},reaction:[.08,.19],mistake:.01,shiftOffset:0}
];
export const AI_RIVALS=Object.freeze(rivals.map(v=>Object.freeze({...v,mods:Object.freeze(v.mods),tune:v.tune?Object.freeze(v.tune):undefined,reaction:Object.freeze(v.reaction)})));
export function rivalById(id){return AI_RIVALS.find(v=>v.id===id);}
export function chooseRival(id='random',random=Math.random){return rivalById(id)||AI_RIVALS[Math.min(AI_RIVALS.length-1,Math.max(0,Math.floor(random()*AI_RIVALS.length)))];}
export function rivalBuild(rival){const mods=engineSetup(rival.mods,rival.car),gearbox='factory',profile=vehicleProfile(rival.car,mods,gearbox);return {profile,mods,gearbox,tuning:tuningSetup(rival.tune),power:enginePower(profile,mods)};}
export function rivalDriving(rival,profile,random=Math.random){const [lo,hi]=rival.reaction,delay=lo+(hi-lo)*random(),tune=tuneVehicle(profile.drivetrain),mistake=random(),rpm=mistake<rival.mistake/2?profile.launch.max+650:mistake<rival.mistake?profile.launch.min-800:(profile.launch.min+profile.launch.max)/2;return {delay,stageThrottle:Math.max(0,Math.min(1,(rpm-tune.idle)/(tune.limiter-tune.idle))),shiftRpm:Math.max(tune.idle+500,(profile.shift.min+profile.shift.max)/2+rival.shiftOffset)};}
