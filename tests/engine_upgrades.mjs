import assert from 'node:assert/strict';
import {engineSetup,enginePower,engineMultiplier,ENGINE_PARTS,engineBuildKey} from '../web/engineUpgrades.js';
import {vehicleProfile,VEHICLES} from '../web/vehicles.js';
import {newVehicle,advanceVehicle,beginLaunch,QUARTER_MILE,LONG_RACE} from '../web/racePhysics.js';
import {RaceSimulation,selection} from '../multiplayer/RaceSimulation.js';
import {PredictedCar} from '../web/networkMotion.js';
const stock=engineSetup({}),tuned=Object.fromEntries(Object.keys(ENGINE_PARTS).map(k=>[k,'race']));
assert.equal(engineMultiplier(stock),1);assert.ok(engineMultiplier(tuned)>1.3&&engineMultiplier(tuned)<1.4);
assert.deepEqual(engineSetup({intake:'invalid',ecu:9999,power:99999}),stock);
assert.notEqual(engineBuildKey(tuned),engineBuildKey(stock));
function run(profile,mods,distance){profile=vehicleProfile(profile.id,mods);const v=newVehicle(enginePower(profile,mods),profile.drivetrain);v.rpm=(profile.launch.min+profile.launch.max)/2;beginLaunch(v,'perfect',profile.traction);let t=0;while(v.distance<distance&&t<100){advanceVehicle(v,1/120,1,true);t+=1/120;}assert.ok(v.distance>=distance);return {et:t,speed:v.speed};}
for(const p of Object.values(VEHICLES).filter(p=>p.id!=='generic'))for(const distance of [QUARTER_MILE,LONG_RACE]){const a=run(p,stock,distance),b=run(p,tuned,distance);assert.ok(b.et<a.et,p.id+' upgrades did not improve elapsed time');assert.ok(b.speed>=a.speed-.5);console.log('ENGINE_UPGRADE_ET',p.id,distance,a.et.toFixed(3),b.et.toFixed(3));}
const options={car:'golf-mk1',engineMods:tuned,power:99999};const c=selection(options);assert.deepEqual(c.engineMods,tuned);assert.equal(c.power,undefined);const sim=new RaceSimulation();sim.add('a',options);sim.add('b',{car:'golf-mk1'});sim.start();const prediction=new PredictedCar(c);assert.equal(sim.player('a').vehicle.power,prediction.vehicle.power);assert.equal(sim.player('b').vehicle.power,1);assert.equal(sim.input('a',{seq:1,throttle:1,shift:false,power:999}),false);assert.deepEqual(sim.snapshot().players[0].config.engineMods,tuned);
console.log('ENGINE_UPGRADES_OK all cars both distances, stock/reset, validated catalog and authoritative prediction');
