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
const p=vehicleProfile('bmw-m3-e30');assert.equal(p.audio.synthesis.previewVoice,'e30-exhaust');assert.equal(p.audio.synthesis.limiter,p.drivetrain.limiter);assert.deepEqual(p.audio.synthesis.exhaust,PREVIEW_VOICES['e30-exhaust'].config.exhaust);
assert.equal(vehicleProfile('golf-mk1').audio.synthesis.previewVoice,'golf-approved');
const e=new EngineSoundPreview(44100,'bmw-grumpy',p.drivetrain.limiter);assert.equal(e.voice.limiter,7300);
console.log('TRUCK_EXHAUST_OK separate low exhaust model; E30 approved tone/own limiter; Golf unchanged');

function trebleRatio(voice){const e=new EngineSoundPreview(44100,voice);if(voice==='raptor-truck')e.engine.exhaustRush=false;const b=new Float32Array(128);let energy=0,difference=0,previous=0;for(let k=0;k<700;k++){e.render(b,4000,1,.55);if(k>100)for(const x of b){energy+=x*x;difference+=(x-previous)**2;previous=x;}}return difference/energy;}
assert.ok(trebleRatio('raptor-truck')<trebleRatio('raptor-v8')*.6,'New truck voice must reduce the rejected high-frequency character');

// Compare otherwise identical engines: no new hiss at idle; audible flow under
// acceleration; the extra flow fades on lift rather than continuing as road wind.
for(const sr of [24000,44100,48000]){
 const wet=new TruckExhaustEngine(sr),dry=new TruckExhaustEngine(sr,{exhaustRush:false}),a=new Float32Array(128),b=new Float32Array(128);
 function compare(rpm,load,seconds){let delta=0,n=0;for(let block=0;block<Math.ceil(seconds*sr/128);block++){wet.render(a,rpm,load,.55);dry.render(b,rpm,load,.55);if(block>Math.ceil(seconds*sr/128)*.75)for(let i=0;i<a.length;i++){assert.ok(Number.isFinite(a[i])&&Math.abs(a[i])<.71);delta+=(a[i]-b[i])**2;n++;}}return Math.sqrt(delta/n);}
 assert.equal(compare(850,.1,1),0,'Exhaust rush should stay quiet at idle');
 const loaded=compare(5500,1,1);assert.ok(loaded>.002,'Exhaust flow missing under acceleration');
 assert.ok(compare(5500,0,1)<loaded*.01,'Exhaust flow should fade on throttle lift');
}
assert.equal(vehicleProfile('ford-raptor').audio.synthesis.previewVoice,'raptor-truck');
console.log('RAPTOR_PIPE_FLOW_OK active in car, quiet idle, load-responsive airflow and smooth lift fade');
// Exercise the actual audio-thread route, including shift messages and disposal.
let Processor;
globalThis.sampleRate=44100;
globalThis.AudioWorkletProcessor=class{constructor(){this.port={onmessage:null};}};
globalThis.registerProcessor=(name,constructor)=>{if(name==='scrapline-combustion')Processor=constructor;};
await import('../web/combustionWorklet.js');
const processor=new Processor({processorOptions:{config:vehicleProfile('ford-raptor').audio.synthesis}});
const left=new Float32Array(128),right=new Float32Array(128),params={rpm:new Float32Array([5500]),throttle:new Float32Array([1]),level:new Float32Array([.42])};
let peak=0;
for(let block=0;block<400;block++){assert.equal(processor.process([],[[left,right]],params),true);assert.deepEqual(left,right);for(const x of left){assert.ok(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));}}
assert.ok(peak>.01&&peak<.71);
processor.port.onmessage({data:{type:'shift',from:5500,to:3500,duration:.14}});
for(let block=0;block<70;block++){processor.process([],[[left,right]],params);assert.ok(left.every(Number.isFinite));}
processor.port.onmessage({data:{type:'dispose'}});assert.equal(processor.process([],[[left,right]],params),false);
delete globalThis.sampleRate;delete globalThis.AudioWorkletProcessor;delete globalThis.registerProcessor;
console.log('RAPTOR_AUDIO_THREAD_OK actual voice rendering, stereo copy, shift and cleanup');
