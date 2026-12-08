import {VEHICLE_CATALOG as PUBLIC_CARS,catalogVehicle as publicVehicle} from '/vehicleCatalog.js';
import {vehicleProfile as publicProfile} from './garage/vehicles.js';
import {PRIVATE_CARS,privateCarEntry} from './world-private-catalog.js';
export const VEHICLE_CATALOG=[...PUBLIC_CARS,...PRIVATE_CARS];
export const catalogVehicle=id=>publicVehicle(id)||privateCarEntry(id);
export function vehicleProfile(id,mods,gearbox){
 if(!privateCarEntry(id))return publicProfile(id,mods,gearbox);
 const base=publicProfile('golf-mk1');
 return {...base,id,name:'BMW i8',factoryGearbox:'automatic',equippedGearbox:'factory',gearboxLabel:'6-SPEED HYBRID · PREVIEW',engine:{power:1.68},traction:{...base.traction,drivenAxle:'all',differential:'locked'},tach:{label:'BMW i8',maxRpm:8000,redline:6500},drivetrain:{gears:[0,62,101,148,191,231,250],idle:900,limiter:6500,rpmAtTop:6500,shiftAt:6250,maxSpeed:250,earlyRpm:3600,lateRpm:6400,shiftSeconds:.11},audio:{mode:'recorded',worldBikeLoop:true,cylinders:3,limiter:6500,baseRpm:4000,steady:{url:'./motorcycles/i8-layout-preview.wav',baseRpm:4000,role:'load'},recordingStatus:'generated-preview',label:'Generated turbo three-cylinder / hybrid preview · authentic BMW i8 recording pending'}};
}
