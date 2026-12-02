import assert from 'node:assert/strict';
import {TUNING_PARTS,tuningSetup} from '../web/raceTuning.js';
import {newVehicle,beginLaunch,advanceVehicle,shift} from '../web/racePhysics.js';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
import {vehicleProfile} from '../web/vehicles.js';
import {RaceSimulation,selection} from '../multiplayer/RaceSimulation.js';
import {PredictedCar} from '../web/networkMotion.js';
function measure(car,key,value,distance,manual=false,kind='perfect'){
 const p=vehicleProfile(car),v=newVehicle(p.engine.power,p.drivetrain,{[key]:value},distance);v.rpm=(p.launch.min+p.launch.max)/2;beginLaunch(v,kind,p.traction,.15);
 for(let i=0;i<14400&&v.distance<distance&&!v.engineBlown;i++){if(manual&&v.rpm>=p.shift.min&&v.shiftBlend<=0)shift(v,true,p.shift.min,p.shift.max,p.traction);advanceVehicle(v,1/120,1,!manual);}
 assert.ok(v.stats.finished&&!v.engineBlown,car+'/'+key+'/'+value+'/'+distance+' did not finish');return v;
}
let runs=0;const minDelta={};
for(const {id} of VEHICLE_CATALOG)for(const distance of [402.336,800])for(const key of Object.keys(TUNING_PARTS)){
 const low=measure(id,key,0,distance),high=measure(id,key,10000,distance);runs+=2;const delta=Math.abs(high.stats.raceET-low.stats.raceET);assert.ok(delta>.001,`${id} ${distance} ${key} has no measurable ET effect: ${delta}`);minDelta[key]=Math.min(minDelta[key]??Infinity,delta);
}
for(const id of ['golf-mk1','supra-mk4','ford-raptor','porsche-gt3-rs'])for(const distance of [402.336,800])for(const key of Object.keys(TUNING_PARTS)){
 const low=measure(id,key,0,distance,true),high=measure(id,key,10000,distance,true);runs+=2;assert.ok(Math.abs(high.stats.raceET-low.stats.raceET)>.001,`${id} manual ${key} has no measurable ET effect`);
}
const hot=measure('golf-mk1','ignition',10000,800),cool=measure('golf-mk1','ignition',0,800);assert.ok(hot.enginePeakHeat>cool.enginePeakHeat+10);assert.ok(hot.engineHealth<cool.engineHealth);
const lean=measure('golf-mk1','mixture',0,800),rich=measure('golf-mk1','mixture',10000,800);assert.ok(lean.enginePeakHeat>rich.enginePeakHeat+10);
const shortRun=measure('golf-mk1','launchPreload',10000,402.336),gentle=measure('golf-mk1','launchPreload',0,402.336);assert.ok(shortRun.stats.splits.sixty<gentle.stats.splits.sixty);assert.ok(shortRun.stats.exitKmh<gentle.stats.exitKmh);
const config=selection({car:'golf-mk1',tuning:{ignition:1234,mixture:7654,launchPreload:8000,aero:2500}}),sim=new RaceSimulation(800);sim.add('a',config);sim.add('b',{car:'golf-mk1'});sim.start();const prediction=new PredictedCar(config,800);assert.deepEqual(sim.player('a').vehicle.setup,prediction.vehicle.setup);assert.deepEqual(sim.player('a').vehicle.tune,prediction.vehicle.tune);assert.equal(tuningSetup({ignition:Infinity,aero:'bad'}).ignition,5000);assert.equal(tuningSetup({aero:900000}).aero,10000);
console.log('TUNING_EFFECTS_OK',runs,'real physics runs; all',Object.keys(TUNING_PARTS).length,'controls affect quarter-mile and 800m across',VEHICLE_CATALOG.length,'cars; minimum ET differences',minDelta);
