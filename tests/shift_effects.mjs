import assert from 'node:assert/strict';
import {RaceAudio} from '../web/raceAudio.js';
import {shiftEffectPcm} from '../web/shiftEffects.js';
import {drivingAudioProfile} from '../web/drivingAudio.js';
import {vehicleProfile} from '../web/vehicles.js';
for(const kind of ['shift','turbo']){const p=shiftEffectPcm(48000,kind);assert.ok(p.every(Number.isFinite));assert.ok(Math.max(...p.map(Math.abs))<.8);assert.ok(p.length<=48000*.3);assert.ok(Math.abs(p[0])<1e-8&&Math.abs(p.at(-1))<.001);}
const voices=[],ctx={state:'running',currentTime:1,sampleRate:48000,destination:{},createBuffer(c,n,sr){const pcm=new Float32Array(n);return {duration:n/sr,getChannelData:()=>pcm}},createGain(){return {gain:{value:0},connect(d){this.to=d},disconnect(){}}},createBufferSource(){const s={connect(d){this.to=d},disconnect(){this.disconnected=true},start(t){this.at=t},stop(){this.stopped=true}};voices.push(s);return s}};
const a=new RaceAudio({ownership:false});a.ctx=ctx;a.profile=drivingAudioProfile(vehicleProfile('supra-mk4'));a.setMix(.24,.55);assert.equal(a.outputBus.gain.value,.24);
for(let i=0;i<30;i++){ctx.currentTime+=.05;a.tick(5500,1,true);}a.gearChange(6500,4100);assert.equal(a.fxVoices.size,2);assert.ok([...a.fxVoices].some(v=>v.kind==='turbo'));assert.ok([...a.fxVoices].every(v=>v.gain.to===a.outputBus));a.gearChange(6500,4100);assert.ok(a.fxVoices.size<=2);a.stop();assert.equal(a.fxVoices.size,0);
const n=voices.length;a.profile=drivingAudioProfile(vehicleProfile('golf-mk1'));a.turboCharge=1;a.gearChange(6500,4100);assert.equal(voices.length,n+1,'Golf got turbo release');a.stop();a.muted=true;a.gearChange(6500,4100);assert.equal(a.fxVoices.size,0);a.muted=false;a.pageActive=false;a.gearChange(6500,4100);assert.equal(a.fxVoices.size,0);
a.pageActive=true;a.profile=drivingAudioProfile(vehicleProfile('supra-mk4'));a.turboCharge=1;a.lastThrottle=1;a.tick(5000,0,true);assert.equal(a.fxVoices.size,1,'throttle lift missing pressure release');a.stop();assert.equal(a.fxVoices.size,0);
assert.ok(drivingAudioProfile(vehicleProfile('golf-mk1')).recordedBank);assert.equal(drivingAudioProfile(vehicleProfile('golf-mk1')).recordedTone,undefined);assert.equal(drivingAudioProfile(vehicleProfile('bmw-m4-f82')).recordedTone,undefined);assert.equal(a.ownerChannel,null);
console.log('SHIFT_EFFECTS_OK bounded dry effects, boosted turbo release, no turbo Golf, output mix, mute/background/stop, recorded race selection');

// Rival cues must not fetch, synthesize or render a second continuous engine.
const oldFetch=globalThis.fetch;globalThis.fetch=()=>{throw Error('Rival fetched an engine bank')};
const cues=new RaceAudio({ownership:false});cues.ctx={...ctx,audioWorklet:{addModule(){throw Error('Rival installed an engine worklet')}}};
cues.setProfile({...drivingAudioProfile(vehicleProfile('golf-mk1')),effectsOnly:true});await cues.loadSample();assert.equal(cues.sample.effectsOnly,true);assert.equal(cues.synthNode,null);assert.equal(cues.engineVoices.length,0);
cues.tick(5500,1,true);assert.equal(cues.lastPitch,5500);assert.equal(cues.lastThrottle,1);const beforeCues=voices.length;cues.gearChange(6500,4100);assert.equal(voices.length,beforeCues+1,'gear cue was silenced with the rival engine');cues.stop();globalThis.fetch=oldFetch;
console.log('RIVAL_CUES_ONLY_OK no engine worklet/bank, gear cues retained');
