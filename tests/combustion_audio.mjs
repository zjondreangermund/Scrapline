import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {CombustionEngine} from '../web/combustionCore.js';
import {COMBUSTION_PROFILES} from '../web/combustionProfiles.js';
import {vehicleProfile} from '../web/vehicles.js';
import {RaceAudio} from '../web/raceAudio.js';
const fingerprints=[];
for(const [id,config] of Object.entries(COMBUSTION_PROFILES)){
 const sr=48000,engine=new CombustionEngine(sr,config),block=new Float32Array(128);let peak=0,energy=0;
 const begin=performance.now();
 for(let t=0;t<sr*4;t+=128){engine.render(block,t<sr?850:t<sr*3?3000:6500,.8,.42);for(const x of block){assert.ok(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));energy+=x*x;}}
 assert.ok(peak<.3&&energy>1,'silent/clipped '+id);
 engine.render(new Float32Array(sr),3000,.8,.42);const before=engine.fires;
 const hold=new Float32Array(sr);engine.render(hold,3000,.8,.42);assert.ok(Math.abs(engine.fires-before-3000*config.cylinders/120)<=2,'wrong firing rate '+id);
 const spectrum=[];
 for(const hz of [100,150,200,300,450,600,900,1400,2000]){let re=0,im=0;for(let i=0;i<hold.length;i++){const angle=i*hz*2*Math.PI/sr;re+=hold[i]*Math.cos(angle);im+=hold[i]*Math.sin(angle);}spectrum.push(Math.log10(1+re*re+im*im));}
 fingerprints.push({id,spectrum});
 engine.render(new Float32Array(sr),3000,.8,0);const silent=new Float32Array(128);engine.render(silent,3000,.8,0);assert.ok(silent.every(x=>Math.abs(x)<1e-12),'stop failed '+id);
 console.log('COMBUSTION_CORE_OK',id,{peak:peak.toFixed(3),fourSecondsMs:Math.round(performance.now()-begin)});
}
for(let a=0;a<fingerprints.length;a++)for(let b=a+1;b<fingerprints.length;b++){
 const distance=Math.sqrt(fingerprints[a].spectrum.reduce((sum,x,i)=>sum+(x-fingerprints[b].spectrum[i])**2,0));assert.ok(distance>.2,'indistinguishable presets '+fingerprints[a].id+' / '+fingerprints[b].id);
}
// Exercise the actual processor, including variable render quantum sizes and disposal.
let Processor;globalThis.sampleRate=48000;
globalThis.AudioWorkletProcessor=class{constructor(){this.port={}}};
globalThis.registerProcessor=(name,klass)=>{assert.equal(name,'scrapline-combustion');Processor=klass};
await import('../web/combustionWorklet.js');
const processor=new Processor({processorOptions:{config:COMBUSTION_PROFILES['golf-mk1']}});
for(const size of [96,128,256,64]){const data=new Float32Array(size);assert.equal(processor.process([],[[data]],{rpm:[4500],throttle:[1],level:[.42]}),true);assert.ok(data.every(Number.isFinite));}
processor.port.onmessage({data:{type:'dispose'}});assert.equal(processor.process([],[],{}),false);
delete globalThis.sampleRate;delete globalThis.registerProcessor;delete globalThis.AudioWorkletProcessor;
// Default production path: no WAV requests, one worklet and per-car configuration.
const oldFetch=globalThis.fetch;globalThis.fetch=()=>{throw Error('Default sound fetched old recording')};
const nodes=[],param=()=>({value:0,setTargetAtTime(v){this.value=v}});
globalThis.AudioWorkletNode=class{constructor(ctx,name,options){this.config=options.processorOptions.config;this.parameters=new Map(['rpm','throttle','level'].map(k=>[k,param()]));this.port={postMessage:m=>{this.message=m},close:()=>{this.closed=true}};nodes.push(this)}connect(){}disconnect(){this.disconnected=true}};
let modules=0;const audio=new RaceAudio();audio.ctx={currentTime:2,destination:{},audioWorklet:{addModule(){modules++;return Promise.resolve()}},suspend(){return Promise.resolve()}};
for(const id of Object.keys(COMBUSTION_PROFILES)){
 const p=vehicleProfile(id);audio.setProfile(p.audio);await audio.loadSample();assert.equal(audio.synthNode.config,p.audio.synthesis);assert.equal(audio.engineVoices.length,0);
 audio.tick(p.shift.min,1,true);const node=audio.synthNode;assert.ok(node.parameters.get('level').value>0);
 audio.gearChange(p.shift.min,p.shift.min*.65);audio.ctx.currentTime+=.08;audio.tick(p.shift.min*.65,1,true);assert.ok(node.parameters.get('rpm').value<p.shift.min);assert.equal(node.parameters.get('level').value,.42,'render frames must not apply a second cut');assert.equal(node.message.type,'shift');assert.equal(node.message.to,p.shift.min*.65);
 audio.stop();assert.equal(node.parameters.get('level').value,0);
}
assert.equal(modules,1);assert.ok(nodes.slice(0,-1).every(n=>n.closed&&n.disconnected&&n.message.type==='dispose'));
audio.setPageActive(false);assert.equal(audio.synthNode.parameters.get('level').value,0);
// Deferred module load cannot install stale A/B/A processors.
let resolveModule;const rapid=new RaceAudio();rapid.ctx={destination:{},audioWorklet:{addModule(){return new Promise(r=>{resolveModule=r})}}};
const startCount=nodes.length,a=vehicleProfile('golf-mk1').audio,b=vehicleProfile('supra-mk4').audio;
rapid.setProfile(a);const first=rapid.loadSample();rapid.setProfile(b);const second=rapid.loadSample();rapid.setProfile(a);const last=rapid.loadSample();resolveModule();await Promise.all([first,second,last]);assert.equal(nodes.length,startCount+1);assert.equal(rapid.synthNode.config,a.synthesis);
globalThis.fetch=oldFetch;delete globalThis.AudioWorkletNode;
console.log('COMBUSTION_WORKLET_OK: eight distinct presets, firing rate, finite output, variable blocks, shifts, stop, single module, disposal, stale-load rejection and no recording requests');
