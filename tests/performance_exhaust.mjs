import assert from 'node:assert/strict';
import {EngineSoundPreview,PREVIEW_VOICES} from '../web/engineSoundVoices.js';
import {PerformanceExhaustBody} from '../web/performanceSoundCore.js';
const ids=Object.keys(PREVIEW_VOICES).filter(id=>PREVIEW_VOICES[id].engine==='performance');
assert.equal(ids.filter(id=>!id.startsWith('swap-')).length,39);assert.equal(ids.filter(id=>id.startsWith('swap-')).length,15);
for(const sr of [16000,44100,48000])for(const id of ids){
 const e=new EngineSoundPreview(sr,id,10000),b=new Float32Array(128);assert.ok(e.engine.body instanceof PerformanceExhaustBody);
 const quiet=new EngineSoundPreview(sr,id);quiet.render(b,850,0,0);assert.ok(b.every(x=>x===0));
 for(const rpm of [850,2500,4500,7000,9000]){let energy=0,peak=0;for(let j=0;j<140;j++){e.render(b,rpm,.85,.42);for(const x of b){assert.ok(Number.isFinite(x));energy+=x*x;peak=Math.max(peak,Math.abs(x));}}assert.ok(energy>1e-5,id+' silent');assert.ok(peak<.71,id+' output clipped');}
}
// Outlet filtering must retain body while reducing sharp high-frequency energy.
for(const id of ids){const e=new EngineSoundPreview(16000,id,10000),b=new Float32Array(128);for(let i=0;i<250;i++)e.render(b,4500,.9,.42);const pcm=new Float32Array(4096);e.render(pcm,4500,.9,.42);let low=0,high=0;for(let k=10;k<1900;k++){let re=0,im=0;for(let j=0;j<pcm.length;j++){const w=.5-.5*Math.cos(2*Math.PI*j/(pcm.length-1));const a=2*Math.PI*k*j/pcm.length;re+=pcm[j]*w*Math.cos(a);im+=pcm[j]*w*Math.sin(a);}const hz=k*16000/4096,power=re*re+im*im;if(hz<1000)low+=power;if(hz>2500)high+=power;}assert.ok(low>high*4,id+' lost its low exhaust body');}
console.log('PERFORMANCE_EXHAUST_OK thirty-four individual bodies; silence, finite levels, high RPM, three sample rates and low exhaust dominance');
