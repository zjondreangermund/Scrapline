import assert from 'node:assert/strict';
import {RaceAudio} from '../web/raceAudio.js';
import {vehicleProfile} from '../web/vehicles.js';
import {DragRace} from '../web/race.js';
import {newVehicle} from '../web/racePhysics.js';
const param=()=>({value:0,setTargetAtTime(v){this.value=v}});
for(const id of ['golf-mk1','supra-mk4','bmw-m3-e92','porsche-gt3-rs']){
 const p=vehicleProfile(id),audio=new RaceAudio();audio.profile=p.audio;audio.ctx={currentTime:2};
 audio.osc={frequency:param()};audio.gain={gain:param()};audio.engineBus={gain:param()};audio.engineFilter={frequency:param()};
 audio.engineVoices=p.audio.layers.map(layer=>({...layer,source:{playbackRate:param()},gain:{gain:param()}}));
 const rpm=(p.launch.min+p.launch.max)/2,throttle=.65;
 audio.tick(rpm,throttle,true);const before=audio.engineVoices.map(v=>v.gain.gain.value),cutoff=audio.engineFilter.frequency.value;
 audio.lockLaunchTone(rpm,throttle);
 const locked=audio.launchTone.weights;assert.equal(locked.filter(v=>v>0).length,1,'Two engine recordings would cause beating');
 assert.equal(audio.launchTone.selected,before.indexOf(Math.max(...before)));
 for(const revs of [1300,4300,p.shift.min,p.tach.redline]){
  audio.tick(revs,throttle,true,30);assert.deepEqual(audio.engineVoices.map(v=>v.gain.gain.value),locked,'Launch/driving changed the selected engine recordings');assert.equal(audio.engineFilter.frequency.value,cutoff);
 }
 audio.tick(p.shift.min,1,true,40);assert.deepEqual(audio.engineVoices.map(v=>v.gain.gain.value),locked);assert.equal(audio.engineFilter.frequency.value,cutoff,'Full throttle changed the held staging tone');
 const pitch=audio.engineVoices.map(v=>v.source.playbackRate.value);audio.gearChange(p.shift.min,4300,p.factoryGearbox==='dsg');audio.ctx.currentTime+=.04;audio.tick(4300,1,true,40);
 assert.deepEqual(audio.engineVoices.map(v=>v.gain.gain.value),locked);assert.ok(audio.engineBus.gain.value<.36);assert.ok(audio.engineVoices.some((v,i)=>v.source.playbackRate.value<pitch[i]));
 audio.beginStaging();assert.equal(audio.launchTone,null);audio.tick(1200,.2,true);assert.notDeepEqual(audio.engineVoices.map(v=>v.gain.gain.value),before,'Restart failed to restore normal staging audio');
 // Lock before decode completes too; source loading must not lose the selection.
 audio.engineVoices=[];audio.lockLaunchTone(rpm,throttle);assert.equal(audio.launchTone.weights.length,p.audio.layers.length);
}
const race=Object.create(DragRace.prototype),calls=[];Object.assign(race,{profile:vehicleProfile(),playerVehicle:newVehicle(),throttle:true,throttleValue:.65,elapsed:0,showSignal(){},notice(){},updateShiftButton(){},audio:{lockLaunchTone(...args){calls.push(args)},tyreSqueal(){}}});race.playerVehicle.rpm=3700;race.launch('perfect');assert.deepEqual(calls,[[3700,.65]]);
console.log('SCRAPLINE_LAUNCH_TONE_OK: single staging recording/EQ through launch/redline/gears, pitch dips, late loading and restart reset');
