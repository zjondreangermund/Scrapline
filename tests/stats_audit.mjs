import assert from 'node:assert/strict';
import {DragRace} from '../web/race.js';
import {newVehicle,tuneVehicle} from '../web/racePhysics.js';
import {vehicleProfile} from '../web/vehicles.js';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
import {JSDOM} from 'jsdom';
import {renderTimeSlip} from '../web/raceStats.js';
const dt=1/120;
// Exercise the real solo launch/controller with a screen stopwatch deliberately
// different from simulation elapsed. The old overwrite fails this assertion.
for(const car of VEHICLE_CATALOG)for(const limit of [402.336,800]){
 const profile=vehicleProfile(car.id),tune=tuneVehicle(profile.drivetrain),r=Object.create(DragRace.prototype),reaction=13/120;
 Object.assign(r,{phase:'running',elapsed:reaction,raceDistance:limit,profile,playerVehicle:newVehicle(profile.engine.power,profile.drivetrain,undefined,limit),aiVehicle:newVehicle(profile.engine.power,profile.drivetrain,undefined,limit),manual:true,throttle:true,throttleValue:1,aiDelay:.35,aiStageThrottle:((profile.launch.min+profile.launch.max)/2-tune.idle)/(tune.limiter-300-tune.idle),finishTime:0,aiFinishTime:0,greenShownAt:1000,ui:{shift:{},tachHint:{}},showSignal(){},notice(){},audio:{lockLaunchTone(){},tyreSqueal(){},gearChange(){}},finish(){this.phase='complete';}});
 r.playerVehicle.rpm=(profile.launch.min+profile.launch.max)/2;r.aiVehicle.rpm=r.playerVehicle.rpm;r.shiftGear(1095);assert.equal(r.playerVehicle.stats.reaction,reaction,'screen timer overwrote physics reaction');
 const gates={sixty:60*.3048,threeThirty:330*.3048,eighth:201.168,thousand:1000*.3048,quarter:402.336,eightHundred:800},observed={},speedTimes={};let steps=0,exit=null,shiftCount=0;
 while(r.phase!=='complete'&&steps<120*100){
  const p=r.playerVehicle,before={distance:p.distance,speed:p.speed,gear:p.gear,done:!!r.finishTime};
  if(!before.done&&p.rpm>=(profile.shift.min+profile.shift.max)/2&&p.shiftBlend<=0){r.shiftGear();if(p.gear!==before.gear)shiftCount++;}
  r.simulate(dt);steps++;
  if(before.done)continue;
  const travel=p.distance-before.distance;
  for(const [key,gate]of Object.entries(gates))if(gate<=limit&&observed[key]==null&&before.distance<gate&&p.distance>=gate)observed[key]=(steps-1)*dt+(gate-before.distance)/travel*dt;
  const finishFraction=p.distance>=limit?(limit-before.distance)/travel:1,endSpeed=before.speed+(p.speed-before.speed)*finishFraction;
  for(const kmh of [100,200])if(speedTimes[kmh]==null&&before.speed*3.6<kmh&&endSpeed*3.6>=kmh)speedTimes[kmh]=(steps-1)*dt+(kmh/3.6-before.speed)/(p.speed-before.speed)*dt;
  if(r.finishTime)exit=endSpeed*3.6;
 }
 assert.equal(r.phase,'complete',car.id);const s=r.playerVehicle.stats,a=r.aiVehicle.stats;
 for(const[key,value]of Object.entries(observed))assert.ok(Math.abs(s.splits[key]-value)<1e-8,car.id+' split '+key);
 for(const[key,kmh]of[['zero100',100],['zero200',200]])if(speedTimes[kmh]!=null)assert.ok(Math.abs(s[key]-speedTimes[kmh])<1e-8);else assert.equal(s[key],null);
 assert.equal(s.shifts.length,shiftCount);assert.ok(Math.abs(s.exitKmh-exit)<1e-8);assert.equal(s.raceET,r.finishTime);assert.equal(s.reaction+s.movingET,r.finishTime);assert.equal(a.raceET,r.aiFinishTime);assert.equal(a.reaction+a.movingET,r.aiFinishTime);assert.equal(s.splits[limit===800?'eightHundred':'quarter'],s.movingET);assert.equal(r.playerVehicle.speed,0);assert.ok(s.exitKmh>0,'braking replaced measured exit speed');
}
const dom=new JSDOM('<div id="slip"></div>'),root=dom.window.document.getElementById('slip');renderTimeSlip(root,null,null);assert.ok(root.firstElementChild.textContent.includes('RACE TIME = REACTION + ELAPSED'));const rows=[...root.querySelectorAll('tbody tr')];assert.equal(rows.find(r=>r.firstChild.textContent==='Perfect shifts').children[1].textContent,'—','missing data shown as invented zero');dom.window.close();
console.log('STATS_AUDIT_OK actual solo controllers for eight cars/both distances, independent gates/speed crossings, reaction-clock mismatch, shift counts, frozen exit speeds and exact ET identities');
