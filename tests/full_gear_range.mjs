import assert from 'node:assert/strict';
import {VEHICLES} from '../web/vehicles.js';
import {newVehicle,advanceVehicle,beginLaunch,shift,tuneVehicle} from '../web/racePhysics.js';
for(const p of Object.values(VEHICLES)){
 if(p.id==='generic')continue;
 const t=tuneVehicle(p.drivetrain),v=newVehicle(p.engine.power,p.drivetrain);
 v.rpm=(p.launch.min+p.launch.max)/2;beginLaunch(v,'perfect',p.traction);
 let elapsed=0;const transitions=[];
 // Real acceleration to the green band in each gear; never inject RPM or speed.
 while(v.gear<t.gears.length-1&&elapsed<120){
  if(v.rpm>=p.shift.min&&v.shiftBlend<=0){
   const from=v.gear,rpm=v.rpm;
   assert.equal(shift(v,true,p.shift.min,p.shift.max,p.traction),'perfect',p.id+' gear '+from);
   transitions.push({from,rpm:Math.round(rpm),speed:Math.round(v.speed*3.6)});
  }
  advanceVehicle(v,1/120,1,false);elapsed+=1/120;
 }
 assert.equal(v.gear,t.gears.length-1,p.id+' could not reach the green band in gear '+v.gear);
 assert.equal(transitions.length,t.gears.length-2);
 assert.ok(transitions.every((r,i)=>i===0||r.speed>transitions[i-1].speed),p.id+' gear ratios not progressive');
 console.log('FULL_GEAR_RANGE_OK',p.id,transitions);
}
