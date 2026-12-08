import {VEHICLES,vehicleProfile as originalProfile,GEARBOX_OPTIONS,gearboxSelection} from '/vehicles.js';
import {tuneVehicle} from './racePhysics.js';
import {engineSetup,engineSwap,buildEffects,vehicleMass} from './engineUpgrades.js';
export {VEHICLES,GEARBOX_OPTIONS,gearboxSelection};
export {canAutoShift,readGearbox} from '/vehicles.js';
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
