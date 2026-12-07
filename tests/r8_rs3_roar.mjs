import assert from 'node:assert/strict';import {vehicleProfile} from '../web/vehicles.js';import {EngineSoundPreview,PREVIEW_VOICES} from '../web/engineSoundVoices.js';import {engineStartPcm} from '../web/engineStart.js';
const r8=vehicleProfile('audi-r8-gt-2011'),rs3=vehicleProfile('audi-rs3-2018'),a=r8.audio,b=rs3.audio;assert.equal(a.recordedBank,null);assert.equal(a.synthesis.previewVoice,'r8-v10');assert.equal(a.synthesis.rs3Roar,true);assert.equal(a.synthesis.cylinders,10);assert.equal(a.forcedInduction,false);assert.equal(a.limiter,r8.drivetrain.limiter);assert.match(a.label,/RS3-inspired/);assert.equal(b.synthesis.previewVoice,'rs3-i5');assert.equal(b.synthesis.cylinders,5);assert.equal(b.forcedInduction,true);
// Keep the existing RS3 preset intact while adding a separate R8 exhaust body.
assert.deepEqual(PREVIEW_VOICES['rs3-i5'].config.exhaust,[89,238,700]);assert.equal(PREVIEW_VOICES['rs3-i5'].config.body,1.96);assert.ok(a.synthesis.exhaust[0]<b.synthesis.exhaust[0]);assert.ok(a.synthesis.body>b.synthesis.body);
for(const sr of [16000,24000,48000]){
 const engine=new EngineSoundPreview(sr,'r8-v10',a.limiter),other=new EngineSoundPreview(sr,'rs3-i5',b.limiter),out=new Float32Array(128),compare=new Float32Array(128);let energy=0,diff=0,peak=0;
 for(let block=0;block<1200;block++){const rpm=900+Math.min(1,block/900)*7500;engine.render(out,rpm,.85,.42);other.render(compare,rpm,.85,.42);for(let j=0;j<out.length;j++){const x=out[j];assert.ok(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));energy+=x*x;diff+=(x-compare[j])**2;}}assert.ok(energy>1&&peak<.7);assert.ok(diff>1,'R8 must retain its own tone');
 let min=1,max=0;for(let j=0;j<500;j++){engine.render(out,a.limiter,1,.42);min=Math.min(min,engine.gate);max=Math.max(max,engine.gate);}assert.ok(min<.02&&max>.98);
 const start=engineStartPcm(sr,a.synthesis,900);assert.ok(start.every(Number.isFinite)&&start.some(x=>Math.abs(x)>.005));
}
console.log('R8_RS3_ROAR_OK deeper independent V10 profile, RS3 intact, correct limiter/startup, three sample rates and no recording override');
