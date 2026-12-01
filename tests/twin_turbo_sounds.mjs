import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {readFileSync} from 'node:fs';
import {EngineSoundPreview,PREVIEW_VOICES} from '../web/engineSoundVoices.js';
import {TwinTurboSoundEngine,TwinTurboFlow,Rotary13BEngine} from '../web/twinTurboSoundCore.js';
for(const [id,kind,limit] of [['rx7-13b','rotary-13b',8000],['supra-2jz','six-2jz',7200]])for(const sr of [8000,24000,44100,48000]){
 const e=new EngineSoundPreview(sr,id),b=new Float32Array(128);assert.equal(e.voice.limiter,limit);assert.equal(e.engine.kind,kind);let peak=0,energy=0,n=0;
 for(let k=0;k<Math.ceil(sr*3/128);k++){e.render(b,limit,1,.55);for(const x of b){assert.ok(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));energy+=x*x;n++;}}
 assert.ok(peak<.71&&energy/n>.000001,id+' invalid signal');
}
// Rotary pulse count remains tied to shaft RPM, not a repitched piston sample.
const rotor=new Rotary13BEngine(24000),b=new Float32Array(128);rotor.rpm=6000;for(let i=0;i<24000/128;i++)rotor.render(b,6000,1,.55);assert.ok(Math.abs(rotor.fires-200)<=2);
const sr=24000,flow=new TwinTurboFlow(sr),pcm=new Float32Array(128);
for(let i=0;i<200;i++){pcm.fill(0);flow.render(pcm,2700,1,.55);}assert.ok(flow.primary>.45);assert.equal(flow.secondary,0);
for(let i=0;i<200;i++){pcm.fill(0);flow.render(pcm,6000,1,.55);}assert.ok(flow.secondary>.9);
pcm.fill(0);flow.render(pcm,5000,0,.55);const release=flow.release;assert.ok(release>.5);assert.ok(pcm.some(x=>Math.abs(x)>.001));
for(let i=0;i<400;i++){pcm.fill(0);flow.render(pcm,850,0,.55);}assert.ok(flow.release<release*.001,'Pressure release should decay, not loop');
for(const kind of ['rotary-13b','six-2jz']){
 const wet=new TwinTurboSoundEngine(sr,kind),dry=new TwinTurboSoundEngine(sr,kind,{turbo:false}),a=new Float32Array(128),b=new Float32Array(128);
 for(let i=0;i<100;i++){wet.render(a,850,.05,.55);dry.render(b,850,.05,.55);assert.deepEqual(a,b,'No turbo hiss at idle');}
 let delta=0;for(let k=0;k<200;k++){wet.render(a,6000,1,.55);dry.render(b,6000,1,.55);for(let i=0;i<a.length;i++)delta+=Math.abs(a[i]-b[i]);}assert.ok(delta>1,'Turbo layer must be audible under load');
}
// Controller adapts its range and limiter label to each car, not 6,500 RPM.
const src=readFileSync('web/engineSoundPreview.js','utf8').replace(/^import .*;\n/,'').replace('import.meta.url',"'https://example.invalid/engineSoundPreview.js'");
for(const [kind,id] of [['rx7','rx7-13b'],['supra','supra-2jz'],['bmw','bmw-grumpy'],['raptor','raptor-truck']]){
 const dom=new JSDOM(readFileSync('web/'+(kind==='bmw'?'bmw-e30':kind)+'-sound.html','utf8'));let stopped=0;
 dom.window.cancelAnimationFrame=()=>stopped++;
 new Function('PREVIEW_VOICES','limiterIgnition','document','window','cancelAnimationFrame',src)(PREVIEW_VOICES,()=>1,dom.window.document,dom.window,dom.window.cancelAnimationFrame);
 assert.equal(dom.window.document.getElementById('voice').value,id);assert.equal(Number(dom.window.document.getElementById('target').max),PREVIEW_VOICES[id].limiter);
 dom.window.dispatchEvent(new dom.window.Event('pagehide'));assert.ok(stopped>0);dom.window.close();
}
console.log('TWIN_TURBO_PREVIEWS_OK rotary/six voices, staged boost, lift release, idle silence, four sample rates and per-car UI limits');
// Validate the real preview worklet can reach each car's redline and dispose.
let Processor;globalThis.sampleRate=44100;globalThis.AudioWorkletProcessor=class{constructor(){this.port={onmessage:null};}};globalThis.registerProcessor=(name,C)=>{if(name==='scrapline-raptor-preview')Processor=C;};
await import('../web/raptorPreviewWorklet.js');
for(const id of ['rx7-13b','supra-2jz']){
 const p=new Processor({processorOptions:{voice:id}}),limit=PREVIEW_VOICES[id].limiter;assert.ok(Processor.parameterDescriptors.find(d=>d.name==='rpm').maxValue>=limit);
 const a=new Float32Array(128),b=new Float32Array(128),params={rpm:new Float32Array([limit]),throttle:new Float32Array([1]),level:new Float32Array([.55])};
 for(let n=0;n<400;n++){assert.equal(p.process([],[[a,b]],params),true);assert.deepEqual(a,b);assert.ok(a.every(Number.isFinite));}
 p.port.onmessage({data:{type:'dispose'}});assert.equal(p.process([],[[a,b]],params),false);
}
delete globalThis.sampleRate;delete globalThis.AudioWorkletProcessor;delete globalThis.registerProcessor;
console.log('TWIN_TURBO_AUDIO_THREAD_OK real preview routing, full redlines and disposal');
