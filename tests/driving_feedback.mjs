import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DragRace} from '../web/race.js';
import {prepareBodyMotion,updateBodyMotion} from '../web/bodyMotion.js';
import {spinWheel} from '../web/carDetails.js';
import {newVehicle} from '../web/racePhysics.js';
import {vehicleProfile} from '../web/vehicles.js';
// A rotated/scaled wheel rig retains contact and axle/spin when the shell moves.
const car=new THREE.Group(),shell=new THREE.Group(),rig=new THREE.Group();car.add(shell);shell.rotation.y=Math.PI;shell.scale.setScalar(.8);rig.name='ScraplineWheelRig';shell.add(rig);const wheels=[];
for(const z of [-1.3,1.3])for(const x of [-.8,.8]){const w=new THREE.Group();w.name='WheelSpin_'+wheels.length;w.position.set(x,.35,z);w.userData={spinAxis:[1,0,0],radius:.3};rig.add(w);wheels.push(w);}
const front=new THREE.Object3D(),rear=new THREE.Object3D();front.position.set(0,.7,1.5);rear.position.set(0,.7,-1.5);shell.add(front,rear);
const before=wheels.map(w=>w.getWorldPosition(new THREE.Vector3()));const initialFront=front.getWorldPosition(new THREE.Vector3()).y,initialRear=rear.getWorldPosition(new THREE.Vector3()).y;
prepareBodyMotion(car,shell);for(let i=0;i<120;i++)updateBodyMotion(car,1/120,{throttle:1});
assert.ok(front.getWorldPosition(new THREE.Vector3()).y>initialFront);assert.ok(rear.getWorldPosition(new THREE.Vector3()).y<initialRear-.01);
for(let i=0;i<4;i++){assert.ok(wheels[i].getWorldPosition(new THREE.Vector3()).distanceTo(before[i])<1e-8);const q=wheels[i].quaternion.clone();spinWheel(wheels[i],.4);assert.ok(q.angleTo(wheels[i].quaternion)>.5);}
for(let i=0;i<360;i++)updateBodyMotion(car,1/120,{throttle:0});assert.ok(Math.abs(shell.rotation.x)<1e-5);
// Secondary touch rotates through a full circle without releasing the pedal.
class Control extends EventTarget{constructor(){super();const values=new Set();this.classList={add:x=>values.add(x),remove:x=>values.delete(x),toggle(){}};this.style={};}setAttribute(){}setPointerCapture(id){this.captured=id}}
const controls=new Map(),doc=new Control();doc.body=new Control();doc.getElementById=id=>{if(!controls.has(id))controls.set(id,new Control());return controls.get(id)};globalThis.document=doc;globalThis.window=new Control();
const r=Object.create(DragRace.prototype),canvas=new Control();Object.assign(r,{ui:{},phase:'running',audio:{unlock(){}},profile:vehicleProfile(),cameraMode:'chase',cameraYaw:0,cameraPitch:0,cameraDistance:6,contacts:new Map(),controls:{domElement:canvas}});r.bindUI();
const event=(type,props={})=>{const e=new Event(type,{cancelable:true});for(const [k,v] of Object.entries(props))Object.defineProperty(e,k,{value:v});return e};
controls.get('throttle').dispatchEvent(event('pointerdown',{pointerId:1,clientY:100}));canvas.dispatchEvent(event('pointerdown',{pointerId:2,isPrimary:false,clientX:10,clientY:100}));assert.equal(canvas.captured,2);
canvas.dispatchEvent(event('pointermove',{pointerId:2,clientX:500,clientY:100}));assert.ok(Math.abs(r.cameraYaw)>2,'camera still limited to rear angle');assert.equal(r.throttle,true);canvas.dispatchEvent(event('lostpointercapture',{pointerId:2}));assert.equal(r.contacts.size,0);
controls.get('camera-lock').dispatchEvent(event('click'));assert.equal(r.cameraLocked,true);controls.get('camera-lock').dispatchEvent(event('click'));assert.equal(r.cameraLocked,false);
r.phase='countdown';r.countdown=.001;r.playerVehicle=newVehicle();r.aiVehicle=newVehicle();r.throttle=false;r.showSignal=()=>{};r.updateShiftButton=()=>{};r.simulate(.01);assert.equal(r.phase,'running');assert.equal(r.cameraLocked,false,'green auto-locks the camera');
// The rival mix follows actual RPM/launch state and distance, not a canned sweep.
const calls=[],levels=[];Object.assign(r,{phase:'running',audio:{muted:false,pageActive:true,tyreBuffer:{}},playerVehicle:newVehicle(),aiVehicle:newVehicle(),rivalAudio:{ctx:{currentTime:1},outputBus:{gain:{setTargetAtTime(v){levels.push(v)}}},tick(...args){calls.push(args)}}});r.aiVehicle.rpm=4321;r.presentRivalAudio();r.aiVehicle.distance=100;r.presentRivalAudio();assert.equal(calls[0][0],4321);assert.ok(levels[1]<levels[0]/3);r.audio.muted=true;r.presentRivalAudio();assert.equal(r.rivalAudio.muted,true);
const cue=[];Object.assign(r,{elapsed:.4,aiDelay:.3,aiStageThrottle:1,finishTime:0,aiFinishTime:0,manual:true,queuedShiftUntil:0,playerVehicle:newVehicle(),aiVehicle:newVehicle(),rivalAudio:{tyreSqueal(x){cue.push(x)}}});r.aiVehicle.rpm=5200;r.simulate(.01);assert.equal(r.aiVehicle.launchKind,'spin');assert.equal(cue.length,1);assert.ok(cue[0].duration>.5);r.simulate(.01);assert.equal(cue.length,1,'rival launch cue repeats');
delete globalThis.document;delete globalThis.window;
console.log('DRIVING_FEEDBACK_OK grounded wheels, throttle squat/recovery, secondary-touch orbit, reversible lock, green unlock, rival RPM/distance/launch cues');
