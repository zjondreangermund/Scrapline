import assert from 'node:assert/strict';
import {RaceAudio} from '../web/raceAudio.js';
import {vehicleProfile} from '../web/vehicles.js';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
import {DragRace} from '../web/race.js';
import {newVehicle} from '../web/racePhysics.js';
const param=()=>({value:0,setTargetAtTime(v){this.value=v}});
for(const {id} of VEHICLE_CATALOG){
 const p=vehicleProfile(id);if(!p.audio.steady)continue; // Recorded banks have independent single-bank tests in r8_recorded.mjs.
 const audio=new RaceAudio();audio.profile=p.audio;audio.ctx={currentTime:2};
 audio.osc={frequency:param()};audio.gain={gain:param()};audio.engineBus={gain:param()};audio.engineFilter={frequency:param()};
 const layers=[p.audio.steady];
 audio.engineVoices=layers.map(layer=>({...layer,source:{playbackRate:param()},gain:{gain:param()}}));
 const rpm=(p.launch.min+p.launch.max)/2,throttle=.65;
 audio.tick(rpm,throttle,true);const before=audio.engineVoices.map(v=>v.gain.gain.value),cutoff=audio.engineFilter.frequency.value;
 audio.lockLaunchTone(rpm,throttle);
 const locked=audio.launchTone.weights;assert.equal(locked.filter(v=>v>0).length,1,'Two engine recordings would cause beating');
 assert.equal(audio.launchTone.selected,before.indexOf(Math.max(...before)));
 for(const revs of [1300,4300,p.shift.min,p.tach.redline]){
  audio.tick(revs,throttle,true,30);assert.deepEqual(audio.engineVoices.map(v=>v.gain.gain.value),locked,'Launch/driving changed the selected engine recordings');assert.equal(audio.engineFilter.frequency.value,cutoff);
 }
 audio.tick(p.shift.min,1,true,40);assert.deepEqual(audio.engineVoices.map(v=>v.gain.gain.value),locked);assert.equal(audio.engineFilter.frequency.value,cutoff,'Full throttle changed the held staging tone');
 const pitch=audio.engineVoices.map(v=>v.source.playbackRate.value),afterShift=Math.min(4300,p.shift.min*.68);audio.gearChange(p.shift.min,afterShift,p.factoryGearbox==='dsg');audio.ctx.currentTime+=.04;audio.tick(afterShift,1,true,40);
 assert.deepEqual(audio.engineVoices.map(v=>v.gain.gain.value),locked);assert.ok(audio.engineBus.gain.value<.36);assert.ok(audio.engineVoices.some((v,i)=>v.source.playbackRate.value<pitch[i]));
 audio.beginStaging();assert.equal(audio.launchTone,null);audio.tick(1200,.2,true);assert.deepEqual(audio.engineVoices.map(v=>v.gain.gain.value),before,'Restart switched the steady recording');
 // Lock before decode completes too; source loading must not lose the selection.
 audio.engineVoices=[];audio.lockLaunchTone(rpm,throttle);assert.equal(audio.launchTone.weights.length,1);
}
const race=Object.create(DragRace.prototype),calls=[];Object.assign(race,{profile:vehicleProfile(),playerVehicle:newVehicle(),throttle:true,throttleValue:.65,elapsed:0,showSignal(){},notice(){},updateShiftButton(){},audio:{lockLaunchTone(...args){calls.push(args)},tyreSqueal(){}}});race.playerVehicle.rpm=3700;race.launch('perfect');assert.deepEqual(calls,[[3700,.65]]);
console.log('SCRAPLINE_LAUNCH_TONE_OK: single staging recording/EQ through launch/redline/gears, pitch dips, late loading and restart reset');

// Rapid A -> B -> A switches must reject the first A decode, despite identity matching.
const originalFetch=globalThis.fetch,pending=[],starts=[];
globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)});
const audio=new RaceAudio();
const node=()=>({connect(){},disconnect(){}});
audio.ctx={currentTime:1,decodeAudioData:()=>new Promise(resolve=>pending.push(resolve)),
 createBiquadFilter:()=>({...node(),frequency:{value:0},Q:{value:0}}),
 createGain:()=>({...node(),gain:{value:0}}),
 createBufferSource:()=>({...node(),playbackRate:{value:0},start(t){starts.push(t)},stop(){}})};
const a=vehicleProfile('bmw-e39').audio,b=vehicleProfile('bmw-e36').audio;
audio.setProfile(a);const first=audio.sampleLoading;
audio.setProfile(b);const second=audio.sampleLoading;
audio.setProfile(a);const latest=audio.sampleLoading;
await new Promise(resolve=>setImmediate(resolve));assert.equal(pending.length,3);
for(const resolve of pending)resolve({numberOfChannels:0});
await Promise.all([first,second,latest]);
assert.equal(audio.engineVoices.length,1,'Stale A decode created overlapping engines');
assert.equal(starts.length,1);assert.ok(starts.every(t=>t===starts[0]),'Engine layers started out of phase');
globalThis.fetch=originalFetch;
console.log('SCRAPLINE_AUDIO_SWITCH_OK: stale same-car decodes rejected and layer starts synchronized');
