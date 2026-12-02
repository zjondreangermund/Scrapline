
import assert from 'node:assert/strict';
import {tuningSetup,tunedDrivetrain,onlineTuning,tuningKey} from '../web/raceTuning.js';
import {newVehicle,advanceVehicle,beginLaunch,tuneVehicle} from '../web/racePhysics.js';
import {vehicleProfile} from '../web/vehicles.js';
import {selection} from '../multiplayer/RaceSimulation.js';
const p=vehicleProfile('golf-mk1'),stock=tuneVehicle(p.drivetrain),normal=tunedDrivetrain(stock,{});
assert.deepEqual(normal.gears,stock.gears);
assert.equal(tuningSetup({gearRatios:[NaN,Infinity,-100,20000]}).gearRatios.join(','),'5000,5000,0,10000,5000,5000,5000,5000,5000,5000');
const short=tunedDrivetrain(stock,{gearRatios:[10000]});assert.ok(short.gears[1]<stock.gears[1]);assert.ok(short.driveRatios[1]>1);assert.equal(short.gears[2],stock.gears[2]);
const extremes=tunedDrivetrain(stock,{gearRatios:[0,10000,0,10000,0,10000,0,10000,0,10000]});assert.ok(extremes.gears.every((g,i)=>i===0||g>extremes.gears[i-1]));
const hostile=selection({car:'golf-mk1',tuning:{gearRatios:[7777],finalDrive:4321}}).tuning;
assert.equal(hostile.gearRatios,undefined);assert.equal(hostile.finalDrive,4321);
assert.deepEqual(tunedDrivetrain(stock,hostile),tunedDrivetrain(stock,{finalDrive:4321}));
assert.equal(tuningKey({finalDrive:4321}),Object.values(onlineTuning({finalDrive:4321})).join('-'));
function run(distance,ratio){const v=newVehicle(p.engine.power,stock,{gearRatios:[ratio]},distance);v.rpm=(p.launch.min+p.launch.max)/2;beginLaunch(v,'perfect',p.traction,.15);for(let i=0;i<14400&&!v.stats.finished&&!v.engineBlown;i++)advanceVehicle(v,1/120,1,true);assert.ok(v.stats.finished);return v.stats.raceET;}
for(const distance of [402.336,800])assert.ok(Math.abs(run(distance,0)-run(distance,10000))>.001);
console.log('GEAR_RATIO_TUNING_OK');
