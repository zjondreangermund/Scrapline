import assert from 'node:assert/strict';
import * as THREE from 'three';
import {newVehicle,beginLaunch,advanceVehicle,advanceFreeRev,pedalThrottle,shift} from '../web/racePhysics.js';
import {tyreFeedback} from '../web/tyreFeedback.js';
import {vehicleProfile} from '../web/vehicles.js';
import {DragRace} from '../web/race.js';
import {RaceAudio} from '../web/raceAudio.js';
const profile=vehicleProfile();
const centre=(profile.launch.min+profile.launch.max)/2;
for(const raw of [.30,.38,.45,.55,.60]){const v=newVehicle();for(let i=0;i<500;i++)advanceFreeRev(v,1/120,pedalThrottle(raw,true,profile));assert.ok(Math.abs(v.rpm-centre)<1e-8,'Cannot hold launch detent');}
assert.equal(pedalThrottle(1,true,profile),1);assert.equal(pedalThrottle(.45,false,profile),.45);
function staged(rpm=3700){
 const race=Object.create(DragRace.prototype);const heard=[];
 Object.assign(race,{phase:'running',manual:true,profile,elapsed:4,greenShownAt:null,playerVehicle:newVehicle(),
  ui:{shift:{},signal:{style:{},dataset:{}},tachHint:{}},notice(){},audio:{lockLaunchTone(){},tyreSqueal(effect){if(effect)heard.push(effect)},gearChange(){}}});
 race.playerVehicle.rpm=rpm;return {race,heard};
}
const {race,heard}=staged();race.markFramePresented(1000);race.markFramePresented(1100);assert.equal(race.greenShownAt,1000);
race.shiftGear(1300);assert.equal(race.playerVehicle.launchKind,'perfect','Rendering latency stole a perfect launch');
assert.equal(heard.length,1);assert.ok(heard[0].duration<.2);assert.ok(race.playerVehicle.tyreSpinLeft>0);assert.equal(race.playerVehicle.smokeLeft,0);
const late=staged();late.race.markFramePresented(1000);late.race.shiftGear(1451);
assert.equal(late.race.playerVehicle.launchKind,'late');assert.ok(late.heard[0].duration>.8);assert.ok(late.race.playerVehicle.spinLeft>0&&late.race.playerVehicle.smokeLeft>0);
const spin=newVehicle();beginLaunch(spin,'spin');assert.ok(spin.smokeLeft>1);const before=spin.smokeLeft;advanceVehicle(spin,.02,1,false);assert.ok(spin.smokeLeft<before);
for(const [power,gear,audible] of [[1,2,true],[1,3,false],[1.3,3,true],[2,4,false]])assert.equal(!!tyreFeedback('perfect-shift',power,gear,profile.traction),audible);
for(const [power,initial,audible] of [[1,1,true],[1,2,false],[1.3,2,true],[2,3,false]]){
 const v=newVehicle(power);beginLaunch(v,'perfect');v.gear=initial;v.rpm=6450;v.shiftBlend=0;
 assert.equal(shift(v,true,6375,6525,profile.traction),'perfect');assert.equal(!!v.lastTyreFeedback,audible);
}
// Tyre envelopes start/end at zero and use a soft attack, not a noise impulse.
const envelope=[],stopTimes=[];
const param={cancelScheduledValues(){},setTargetAtTime(){},setValueAtTime(v,t){envelope.push([v,t])},linearRampToValueAtTime(v,t){envelope.push([v,t])},value:0};
const oscillator=()=>({frequency:{...param},connect(){},disconnect(){},start(){},stop(t){stopTimes.push(t)}});
const audio=new RaceAudio();audio.ctx={currentTime:2,createBufferSource:()=>({...oscillator(),playbackRate:{value:1}}),createGain(){return {gain:{...param},connect(){},disconnect(){}}}};
audio.tyreBuffer={duration:1.65};audio.tyreSqueal(tyreFeedback('perfect'));assert.ok(stopTimes.every(t=>t>2.1&&t<2.2));assert.ok(envelope.some(([v,t])=>v===0&&t===2));assert.ok(envelope.some(([v,t])=>v===0&&t>2.1));
audio.stop();assert.ok(stopTimes.some(t=>Math.abs(t-2.05)<1e-8),'Leaving the race failed to stop tyre sound');
const ctx={createRadialGradient(){return {addColorStop(){}}},fillRect(){}};
globalThis.document={createElement(){return {width:64,height:64,getContext(){return ctx}}}};
const smoke=Object.create(DragRace.prototype);Object.assign(smoke,{profile,track:new THREE.Group(),player:new THREE.Group(),smoke:[],playerWheels:[]});smoke.track.add(smoke.player);smoke.player.position.z=-20;
for(const z of [-1.2,1.2])for(const x of [-.8,.8]){const w=new THREE.Group();w.position.set(x,.35,z);smoke.player.add(w);smoke.playerWheels.push(w);}
smoke.makeSmoke();assert.ok(smoke.smoke[0].mesh.isSprite);assert.ok(smoke.smoke[0].mesh.position.z<-20,'Golf smoke is not at the driven front tyres');
console.log('SCRAPLINE_TRACTION_FEEDBACK_OK: displayed-green launch, holdable revs, grip/sound/smoke connection, power-gated shifts and soft tyre attack');
