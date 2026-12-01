import assert from 'node:assert/strict';
import {TruckExhaustEngine} from '../web/truckExhaustCore.js';
import {EngineSoundPreview,PREVIEW_VOICES} from '../web/engineSoundVoices.js';
import {vehicleProfile} from '../web/vehicles.js';
for(const sr of [8000,24000,44100,48000]){
 const e=new EngineSoundPreview(sr,'raptor-truck');assert.ok(e.engine instanceof TruckExhaustEngine);
 const b=new Float32Array(128);let peak=0,energy=0,n=0;
 for(let k=0;k<Math.ceil(sr*3/128);k++){e.render(b,6500,1,.55);for(const x of b){assert.ok(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));energy+=x*x;n++;}}
 assert.ok(peak<.71&&energy/n>.000001);
}
const p=vehicleProfile('bmw-m3-e30');assert.equal(p.audio.synthesis.previewVoice,'bmw-grumpy');assert.equal(p.audio.synthesis.limiter,p.drivetrain.limiter);assert.deepEqual(p.audio.synthesis.exhaust,PREVIEW_VOICES['bmw-grumpy'].config.exhaust);
assert.equal(vehicleProfile('golf-mk1').audio.synthesis.previewVoice,undefined);
const e=new EngineSoundPreview(44100,'bmw-grumpy',p.drivetrain.limiter);assert.equal(e.voice.limiter,7300);
console.log('TRUCK_EXHAUST_OK separate low exhaust model; E30 approved tone/own limiter; Golf unchanged');

function trebleRatio(voice){const e=new EngineSoundPreview(44100,voice),b=new Float32Array(128);let energy=0,difference=0,previous=0;for(let k=0;k<700;k++){e.render(b,4000,1,.55);if(k>100)for(const x of b){energy+=x*x;difference+=(x-previous)**2;previous=x;}}return difference/energy;}
assert.ok(trebleRatio('raptor-truck')<trebleRatio('raptor-v8')*.6,'New truck voice must reduce the rejected high-frequency character');
