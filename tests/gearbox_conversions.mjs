import assert from 'node:assert/strict';
import {VEHICLES,vehicleProfile,GEARBOX_OPTIONS,gearboxSelection,canAutoShift,readGearbox} from '../web/vehicles.js';
import {newVehicle,shift,engineRpm,tuneVehicle} from '../web/racePhysics.js';
import {RaceSimulation,selection} from '../multiplayer/RaceSimulation.js';
import {PredictedCar} from '../web/networkMotion.js';
for(const id of Object.keys(VEHICLES).filter(k=>k!=='generic')){
 const base=vehicleProfile(id),stock=tuneVehicle(base.drivetrain);
 for(const [key,option] of Object.entries(GEARBOX_OPTIONS)){
  if(!option.count)continue;
  const profile=vehicleProfile(id,{},key),t=profile.drivetrain;
  assert.equal(t.gears.length,option.count+1);
  assert.equal(t.gears[1],stock.gears[1]);
  assert.ok(Math.abs(t.gears.at(-1)-stock.gears.at(-1))<1e-8);
  assert.ok(t.gears.every((g,i)=>i===0||g>t.gears[i-1]));
  assert.equal(profile.engine.power,base.engine.power);
  assert.equal(canAutoShift(profile,key),option.type!=='manual');
  const v=newVehicle(1,t);v.started=true;v.speed=t.gears[1]/3.6;
  for(let i=1;i<option.count;i++){v.shiftBlend=0;v.rpm=engineRpm(v.speed,v.gear,1,t);assert.notEqual(shift(v,false),'max');}
  assert.equal(v.gear,option.count);v.shiftBlend=0;assert.equal(shift(v,false),'max');
 }
}
assert.equal(gearboxSelection({count:99}),'factory');
assert.equal(selection({car:'golf-mk1',gearbox:'invalid'}).gearbox,'factory');
assert.equal(readGearbox(vehicleProfile('golf-mk1'),{getItem:()=> 'automatic-conversion'}),'automatic-conversion');
assert.equal(canAutoShift(vehicleProfile('porsche-gt3-rs',{},'manual-6'),'manual-6'),false);
for(const key of ['manual-6','sequential-7','dsg-7','automatic-8']){
 const config={car:'golf-mk1',gearbox:key},sim=new RaceSimulation(800);sim.add('player',config);
 const pred=new PredictedCar(sim.players[0].config,800);
 assert.deepEqual(sim.players[0].vehicle.tune,pred.vehicle.tune);
 assert.equal(sim.players[0].vehicle.tune.gears.length,GEARBOX_OPTIONS[key].count+1);
}
console.log('GEARBOX_CONVERSIONS_OK gear counts, real ratio spacing, stock power, shift limit, factory/legacy compatibility and server/client parity');
