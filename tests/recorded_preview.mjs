import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {RECORDED_BANKS} from '../web/recordedBanks.js';
import {recordedSample} from '../web/recordedResampler.js';
import {recordedTone} from '../web/recordedTone.js';
import {RecordedEngine} from '../web/recordedEngineCore.js';
import {RaceAudio} from '../web/raceAudio.js';
import {vehicleProfile} from '../web/vehicles.js';
function wav(path){const b=readFileSync('.'+path);let pcm,sampleRate;for(let at=12;at+8<=b.length;){const id=b.toString('ascii',at,at+4),n=b.readUInt32LE(at+4);if(id==='fmt ')sampleRate=b.readUInt32LE(at+12);if(id==='data')pcm=Float32Array.from({length:n/2},(_,i)=>b.readInt16LE(at+8+i*2)/32768);at+=8+n+(n%2);}return {pcm,sampleRate};}
const actual={};
for(const [id,bank] of Object.entries(RECORDED_BANKS)){
 const p=vehicleProfile(id),layers=bank.map(d=>({...d,...wav(d.url)}));actual[id]=layers;
 for(const l of layers){assert.ok(l.pcm.length>5000);assert.ok(l.pcm.every(Number.isFinite));assert.ok(Math.max(...l.pcm.map(Math.abs))<=.751);assert.ok(Math.sqrt(l.pcm.reduce((s,x)=>s+x*x,0)/l.pcm.length)>.1);}
 const engine=new RecordedEngine(48000,layers,p.audio.cylinders),block=new Float32Array(128);let peak=0,energy=0;
 for(let i=0;i<48000*8;i+=128){const t=i/48000,rpm=t<2?850:t<5?850+(t-2)/3*(p.tach.redline-850):p.tach.redline*.65;engine.render(block,rpm,t<2?.15:1,.42);for(const x of block){assert.ok(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));energy+=x*x;}}
 assert.ok(peak<.35&&energy>1,'silent/clipped recorded playback '+id);
 // A held RPM settles to one real recording instead of two beating loops.
 for(let i=0;i<1200;i++)engine.render(block,p.tach.redline,1,.42);
 const active=engine.active;assert.equal(engine.previous,-1);
 for(let i=0;i<1200;i++){engine.render(block,p.tach.redline,1,.42);assert.equal(engine.active,active);assert.equal(engine.previous,-1);}
 assert.ok(engine.rpm/layers[active].baseRpm<4,'high RPM would hit playback clamp');
 engine.render(new Float32Array(48000),850,0,0);engine.render(block,850,0,0);assert.ok(block.every(x=>Math.abs(x)<1e-10));
 console.log('RECORDED_PCM_OK',id,{ranges:layers.length,peak:peak.toFixed(3)});
}
// Exercise the actual audio-thread processor on the real samples.
let Processor;globalThis.sampleRate=48000;globalThis.AudioWorkletProcessor=class{constructor(){this.port={}}};globalThis.registerProcessor=(id,p)=>{assert.equal(id,'scrapline-recorded-engine');Processor=p};await import('../web/recordedEngineWorklet.js');
const processor=new Processor({processorOptions:{layers:actual['golf-mk1'],cylinders:4}});
for(const n of [96,128,256]){const block=new Float32Array(n);assert.equal(processor.process([],[[block]],{rpm:[4000],throttle:[1],level:[.42]}),true);assert.ok(block.every(Number.isFinite));}
processor.port.onmessage({data:{type:'dispose'}});assert.equal(processor.process([],[],{}),false);delete globalThis.sampleRate;delete globalThis.AudioWorkletProcessor;delete globalThis.registerProcessor;
// Default preview wiring loads real WAV data and never installs the combustion processor.
const originalFetch=globalThis.fetch,requests=[],nodes=[],param=()=>({value:0,setTargetAtTime(v){this.value=v}});
globalThis.fetch=async url=>{requests.push(url);const b=readFileSync('.'+url);return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}};
globalThis.AudioWorkletNode=class{constructor(ctx,name,options){assert.equal(name,'scrapline-recorded-engine');this.layers=options.processorOptions.layers;this.parameters=new Map(['rpm','throttle','level'].map(k=>[k,param()]));this.port={postMessage:m=>{this.message=m},close:()=>{this.closed=true}};nodes.push(this)}connect(){}disconnect(){this.disconnected=true}};
let modules=0;const ctx={currentTime:1,destination:{},audioWorklet:{addModule(url){assert.ok(String(url).endsWith('recordedEngineWorklet.js'));modules++;return Promise.resolve()}},async decodeAudioData(bytes){const b=Buffer.from(bytes);let at=12;while(b.toString('ascii',at,at+4)!=='data')at+=8+b.readUInt32LE(at+4);const pcm=Float32Array.from({length:b.readUInt32LE(at+4)/2},(_,i)=>b.readInt16LE(at+8+i*2)/32768);return {sampleRate:24000,getChannelData:()=>pcm}}};
const audio=new RaceAudio();audio.ctx=ctx;
for(const [id,recordedBank] of Object.entries(RECORDED_BANKS)){const p=vehicleProfile(id);audio.setProfile({...p.audio,recordedBank});await audio.loadSample();assert.equal(audio.sample.recorded,true);assert.equal(audio.engineVoices.length,0);assert.equal(audio.synthNode.layers.length,recordedBank.length);audio.tick(p.shift.min,1,true);const node=audio.synthNode;audio.gearChange(p.shift.min,p.shift.min*.65);ctx.currentTime+=.06;audio.tick(p.shift.min*.65,1,true);assert.ok(node.parameters.get('rpm').value<p.shift.min);assert.ok(node.parameters.get('level').value<.42);audio.stop();assert.equal(node.parameters.get('level').value,0);}
assert.equal(modules,1);assert.ok(nodes[0].closed&&nodes[0].disconnected);assert.equal(requests.length,Object.values(RECORDED_BANKS).reduce((n,b)=>n+b.length,0));
// Module-load races still obey the generation lease.
let resolve;const rapid=new RaceAudio();rapid.ctx={...ctx,audioWorklet:{addModule:()=>new Promise(r=>{resolve=r})}};const a={...vehicleProfile().audio,recordedBank:RECORDED_BANKS['golf-mk1']},b={...vehicleProfile('bmw-m4-f82').audio,recordedBank:RECORDED_BANKS['bmw-m4-f82']};const count=nodes.length;rapid.setProfile(a);const first=rapid.loadSample();rapid.setProfile(b);const second=rapid.loadSample();rapid.setProfile(a);const last=rapid.loadSample();resolve();await Promise.all([first,second,last]);assert.equal(nodes.length,count+1);
globalThis.fetch=originalFetch;delete globalThis.AudioWorkletNode;
assert.equal(readFileSync('game/assets/audio/references/m4-original.mp3').length,4740576,'M4 reference was truncated again');
console.log('RECORDED_PREVIEW_OK: real PCM, steady single-bank playback, variable blocks, recorded node wiring, shift/stop, module reuse and stale-load rejection');

// Downsampling must suppress frequencies that would fold back as harsh aliases.
function resampledEnergy(hz){const pcm=Float32Array.from({length:48000},(_,i)=>Math.sin(2*Math.PI*hz*i/48000));let sum=0;for(let i=0;i<16000;i++){const x=recordedSample(pcm,(i*3)%pcm.length,3);sum+=x*x;}return sum/16000;}
const aliasDb=10*Math.log10(resampledEnergy(10000)/resampledEnergy(1000));
assert.ok(aliasDb < -25,'high-rev alias rejection '+aliasDb);
function toneEnergy(hz){const tone=recordedTone(48000);let sum=0;for(let i=0;i<48000;i++){const x=tone.tick(Math.sin(2*Math.PI*hz*i/48000));if(i>24000)sum+=x*x;}return sum/23999;}
assert.ok(toneEnergy(30)<toneEnergy(1000)*.1,'sub-bass obscures engine');
assert.ok(toneEnergy(4000)>toneEnergy(1000),'clarity shelf absent');
assert.ok(toneEnergy(4000)<1,'excessive tone gain');
console.log('RECORDED_CLARITY_OK alias rejection',aliasDb.toFixed(1),'dB');

// New M4 banks keep loaded high revs near their prepared native pitch.
const m4p=vehicleProfile('bmw-m4-f82'),m4engine=new RecordedEngine(48000,actual[m4p.id],6);
for(let rpm=2400;rpm<=7600;rpm+=50){m4engine.active=m4engine.choose(rpm);assert.ok(rpm/actual[m4p.id][m4engine.active].baseRpm<1.4,'M4 high revs require excessive runtime speed-up');}

// The race's M4 body EQ remains bounded across a full loaded RPM sweep.
const {drivingAudioProfile}=await import('../web/drivingAudio.js');
const m4tone=drivingAudioProfile(m4p).recordedTone,m4body=new RecordedEngine(48000,actual[m4p.id],6,m4tone);let bodyPeak=0;
for(let i=0;i<48000*5;i+=128){const out=new Float32Array(128);m4body.render(out,850+(i/(48000*5))*6750,1,.42);for(const x of out){assert.ok(Number.isFinite(x));bodyPeak=Math.max(bodyPeak,Math.abs(x));}}
assert.ok(bodyPeak<.65,'M4 body EQ clips');console.log('M4_BODY_EQ_OK peak',bodyPeak.toFixed(3));
