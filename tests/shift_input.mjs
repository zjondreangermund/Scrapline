import assert from 'node:assert/strict';
import {DragRace} from '../web/race.js';
import {newVehicle,beginLaunch} from '../web/racePhysics.js';
import {vehicleProfile} from '../web/vehicles.js';
class Control extends EventTarget {
  constructor(){super();const values=new Set();this.classList={add:x=>values.add(x),remove:x=>values.delete(x),contains:x=>values.has(x)};this.style={};}
}
const controls=new Map(),doc=new Control();doc.getElementById=id=>{if(!controls.has(id))controls.set(id,new Control());return controls.get(id);};
globalThis.document=doc;globalThis.window=new Control();
const r=Object.create(DragRace.prototype);let presses=0;
Object.assign(r,{ui:{},phase:'running',audio:{unlock(){}},contacts:new Map(),controls:{domElement:new Control()},shiftGear(){presses++}});
r.bindUI();
const event=(type,props={})=>{const e=new Event(type,{cancelable:true});for(const [key,value] of Object.entries(props))Object.defineProperty(e,key,{value});return e;};
const throttle=controls.get('throttle'),shift=controls.get('shift');
throttle.dispatchEvent(event('pointerdown',{button:0,pointerId:1,isPrimary:true,clientY:100}));
assert.equal(r.throttle,true);
shift.dispatchEvent(event('pointerdown',{button:0,pointerId:2,isPrimary:false,pointerType:'touch'}));
assert.equal(presses,1,'Second finger must shift before release');
assert.ok(shift.classList.contains('pressed'));
shift.dispatchEvent(event('click',{detail:1}));assert.equal(presses,1,'Touch click produced a duplicate shift');
shift.dispatchEvent(event('pointerup'));assert.equal(shift.classList.contains('pressed'),false);
assert.equal(r.throttle,true,'Shift released held throttle');
shift.dispatchEvent(event('pointerdown',{button:2}));assert.equal(presses,1,'Right mouse button shifted');
// Verify the state machine retains exactly one request made during the 100ms gear transition.
const race=Object.create(DragRace.prototype),p=newVehicle();beginLaunch(p,'perfect');p.rpm=6450;p.speed=14;
Object.assign(race,{phase:'running',manual:true,profile:vehicleProfile(),elapsed:1,playerVehicle:p,aiVehicle:newVehicle(),aiDelay:Infinity,
  throttle:true,throttleValue:1,finishTime:0,aiFinishTime:0,showSignal(){},notice(){},audio:{gearChange(){},tyreSqueal(){}},ui:{tachHint:{}}});
race.shiftGear();assert.equal(p.gear,2);race.shiftGear();assert.ok(race.queuedShiftUntil>race.elapsed);
for(let i=0;i<40;i++)race.simulate(1/120);
assert.equal(p.gear,3,'Buffered tap was lost or repeated more than once');assert.equal(race.queuedShiftUntil,0);
console.log('SCRAPLINE_SHIFT_INPUT_OK: immediate secondary touch, no duplicate click, held throttle and single buffered shift');
