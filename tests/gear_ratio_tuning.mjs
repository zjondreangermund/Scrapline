
import assert from 'node:assert/strict';
import {tuningSetup,tunedDrivetrain,onlineTuning,tuningKey,TUNING_PARTS} from '../web/raceTuning.js';
import {newVehicle,advanceVehicle,beginLaunch,tuneVehicle} from '../web/racePhysics.js';
import {vehicleProfile} from '../web/vehicles.js';
import {selection,RaceSimulation} from '../multiplayer/RaceSimulation.js';
const p=vehicleProfile('golf-mk1'),stock=tuneVehicle(p.drivetrain),normal=tunedDrivetrain(stock,{});
assert.deepEqual(normal.gears,stock.gears);
assert.equal(tuningSetup({gearRatios:[NaN,Infinity,-100,20000]}).gearRatios.join(','),'5000,5000,0,10000,5000,5000,5000,5000,5000,5000');
const short=tunedDrivetrain(stock,{gearRatios:[10000]});assert.ok(short.gears[1]<stock.gears[1]);assert.ok(short.driveRatios[1]>1);assert.equal(short.gears[2],stock.gears[2]);
const extremes=tunedDrivetrain(stock,{gearRatios:[0,10000,0,10000,0,10000,0,10000,0,10000]});assert.ok(extremes.gears.every((g,i)=>i===0||g>extremes.gears[i-1]));
const hostile=selection({car:'golf-mk1',tuning:{gearRatios:[7777,999999,-100,NaN],finalDrive:4321,driveRatios:[999],maxSpeed:9999}}).tuning;
assert.deepEqual(hostile.gearRatios.slice(0,4),[7777,10000,0,5000]);assert.equal(hostile.finalDrive,4321);assert.equal(hostile.driveRatios,undefined);assert.equal(hostile.maxSpeed,undefined);
assert.deepEqual(tunedDrivetrain(stock,hostile),tunedDrivetrain(stock,onlineTuning(hostile)));
assert.equal(tuningKey({finalDrive:4321}),Object.keys(TUNING_PARTS).map(k=>tuningSetup({finalDrive:4321})[k]).join('-'));
assert.notEqual(tuningKey(hostile),tuningKey({finalDrive:4321}));
const {PredictedCar}=await import('../web/networkMotion.js'),{enginePower}=await import('../web/engineUpgrades.js');
for(const car of ['golf-mk1','supra-mk4','porsche-gt3-rs'])for(const distance of [402.336,800]){
 const cfg=selection({car,tuning:{gearRatios:[10000,0,7000,2500,8500,6200],finalDrive:4321}}),profile=vehicleProfile(car,cfg.engineMods,cfg.gearbox),solo=newVehicle(enginePower(profile,cfg.engineMods),profile.drivetrain,cfg.tuning,distance),sim=new RaceSimulation(distance);sim.add('a',cfg);sim.add('b',{car});sim.start();const authoritative=sim.player('a').vehicle,predicted=new PredictedCar(cfg,distance).vehicle;
 for(const v of [authoritative,predicted]){assert.deepEqual(v.setup,solo.setup);assert.deepEqual(v.tune,solo.tune);}
 for(const v of [solo,authoritative,predicted]){v.rpm=(profile.launch.min+profile.launch.max)/2;beginLaunch(v,'perfect',profile.traction,.15);for(let i=0;i<14400&&!v.stats.finished&&!v.engineBlown;i++)advanceVehicle(v,1/120,1,true);assert.ok(v.stats.finished);}
 assert.deepEqual(authoritative.stats,solo.stats);assert.deepEqual(predicted.stats,solo.stats);
}
function run(distance,ratio){const v=newVehicle(p.engine.power,stock,{gearRatios:[ratio]},distance);v.rpm=(p.launch.min+p.launch.max)/2;beginLaunch(v,'perfect',p.traction,.15);for(let i=0;i<14400&&!v.stats.finished&&!v.engineBlown;i++)advanceVehicle(v,1/120,1,true);assert.ok(v.stats.finished);return v.stats.raceET;}
for(const distance of [402.336,800])assert.ok(Math.abs(run(distance,0)-run(distance,10000))>.001);
console.log('GEAR_RATIO_TUNING_OK');
