import assert from 'node:assert/strict';
import { newVehicle,beginLaunch,advanceFreeRev,advanceVehicle,shift } from '../web/racePhysics.js';
import { canAutoShift,vehicleProfile,readGearbox } from '../web/vehicles.js';
import { DragRace } from '../web/race.js';
import { rpmAngle } from '../web/tachometer.js';
import { RaceAudio } from '../web/raceAudio.js';
import { readFileSync } from 'node:fs';
const profile=vehicleProfile();
assert.equal(canAutoShift(profile,'manual'),false);
assert.equal(canAutoShift(profile,'automatic-conversion'),true);
assert.equal(canAutoShift({...profile,factoryGearbox:'dsg'},'dsg'),true);
assert.equal(canAutoShift(vehicleProfile('unknown-car'),'manual'),false);
assert.equal(readGearbox(profile,{getItem(){return 'garbage'}}),'manual');
assert.equal(readGearbox(profile,{getItem(){throw Error('blocked')}}),'manual');
const v=newVehicle();let previous=v.rpm;
for(let i=0;i<120;i++){
  advanceFreeRev(v,1/120,2600/6100);
  assert.ok(v.rpm>=previous&&v.rpm-previous<=35.001,'Staging needle jumped');previous=v.rpm;
}
assert.ok(v.rpm>=profile.launch.min&&v.rpm<=profile.launch.max,'Cannot hold launch RPM');
advanceFreeRev(v,.1,0);assert.ok(v.rpm<3700,'Revs fail to fall on release');
let heard=0;
function staged(rpm,elapsed=0){
 const r=Object.create(DragRace.prototype);
 Object.assign(r,{phase:'running',manual:true,profile,elapsed,playerVehicle:newVehicle(),
   ui:{shift:{},signal:{style:{},dataset:{}},tachHint:{}},notice(){},audio:{lockLaunchTone(){},tyreSqueal(){},gearChange(){heard++}}});
 r.playerVehicle.rpm=rpm;return r;
}
for(const [rpm,time,kind] of [[3700,0,'perfect'],[4200,0,'spin'],[2000,0,'bog'],[3700,.5,'late']]){
 const r=staged(rpm,time);r.shiftGear();assert.equal(r.playerVehicle.launchKind,kind);
}
const early=staged(3700);early.phase='countdown';early.shiftGear();assert.equal(early.playerVehicle.started,false);
const driven=staged(3700);driven.shiftGear();
for(let i=0;i<1200;i++)advanceVehicle(driven.playerVehicle,1/120,1);
assert.equal(driven.playerVehicle.gear,1,'Manual car auto-shifted');
assert.ok(driven.playerVehicle.speed*3.6<62,'First gear bypassed rev limiter');
driven.playerVehicle.rpm=6450;driven.shiftGear();assert.equal(driven.playerVehicle.gear,2);assert.equal(heard,1);
driven.shiftGear();assert.equal(driven.playerVehicle.gear,2,'Repeated input skipped gears during shift');
for(const [rpm,perfect] of [[6374,false],[6375,true],[6450,true],[6525,true],[6526,false]]){
 const n=newVehicle();beginLaunch(n,'perfect');n.rpm=rpm;
 assert.equal(shift(n,true,profile.shift.min,profile.shift.max)==='perfect',perfect);
}
assert.ok(rpmAngle(profile.shift.max,8000)-rpmAngle(profile.shift.min,8000)<5,'Perfect band is not narrow');
const audio=new RaceAudio();let mutedTo=null,rate=null;
audio.ctx={currentTime:2};audio.osc={frequency:{setTargetAtTime(){}}};audio.gain={gain:{setTargetAtTime(v){mutedTo=v}}};
audio.profile=profile.audio;audio.sampleSource={playbackRate:{setTargetAtTime(v){rate=v}}};audio.sampleGain={gain:{setTargetAtTime(){}}};
audio.tick(6000,1,true,30);assert.equal(rate,2);assert.equal(mutedTo,0,'Synth still mixed over real recording');
audio.gearChange();assert.ok(audio.shiftUntil>2);audio.stop();
const wav=readFileSync('web/audio/golf-gti-loop.wav');assert.equal(wav.toString('ascii',0,4),'RIFF');assert.equal(wav.toString('ascii',8,12),'WAVE');
console.log('SCRAPLINE_MANUAL_LAUNCH_OK: gearbox gating, smooth staging, launch outcomes, narrow band and engine-buffer/shift audio');
