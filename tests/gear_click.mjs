import assert from 'node:assert/strict';
import {gearClickPcm,shiftEffectPcm} from '../web/gearClick.js';
import {RaceAudio} from '../web/raceAudio.js';
for(const sr of [44100,48000]){
 const pcm=gearClickPcm(sr),peak=Math.max(...pcm.map(Math.abs));assert.ok(pcm.every(Number.isFinite));assert.ok(peak>.75&&peak<.9);assert.equal(pcm.length,Math.ceil(sr*.11));assert.ok(pcm[0]===0);assert.ok(pcm.slice(-Math.round(sr*.01)).every(x=>x===0));assert.deepEqual(pcm,gearClickPcm(sr));const energy=(from,to)=>{const a=pcm.slice(Math.round(sr*from),Math.round(sr*to));return Math.sqrt(a.reduce((sum,x)=>sum+x*x,0)/a.length);};assert.ok(energy(.027,.045)>energy(0,.020)*2,'engagement must dominate selector release');assert.ok(energy(.027,.045)>energy(.065,.085)*5,'metallic tail must be short and damped');assert.ok(energy(.006,.025)>.008,'missing textured selector travel');
}
const sources=[],ctx={state:'running',sampleRate:48000,currentTime:2,destination:{},createBuffer(ch,n,sr){const data=new Float32Array(n);return {duration:n/sr,getChannelData:()=>data}},createBufferSource(){const s={connect(){},disconnect(){this.disconnected=true},start(t){this.started=t},stop(t){this.stopped=t??0}};sources.push(s);return s},createGain(){return {gain:{value:0},connect(){},disconnect(){}}}};
const a=new RaceAudio();a.ctx=ctx;a.profile={gearClick:true};a.gearChange(6500,4100);assert.equal(sources.length,1);assert.equal(sources[0].loop,false);assert.equal(sources[0].started,2);assert.ok(sources[0].stopped<sources[0].started+.29);assert.equal(a.shiftVoices.size,1);
a.gearChange(6400,4000);assert.equal(a.shiftVoices.size,1);assert.ok(sources[0].disconnected);assert.equal(sources[0].stopped,0);
a.stop();assert.equal(a.shiftVoices.size,0);a.muted=true;a.gearChange(6400,4000);assert.equal(sources.length,2);a.muted=false;a.pageActive=false;a.gearChange(6400,4000);assert.equal(sources.length,2);a.pageActive=true;a.profile={};a.gearChange(6400,4000);assert.equal(sources.length,2);
a.profile={gearClick:true};a.gearChange(4000,6400);assert.equal(sources.length,2);a.gearChange(6400,4000);a.clearEngine();assert.equal(a.shiftVoices.size,0);
console.log('GEAR_CLICK_OK short dry one-shot, engagement timing, no overlap, stop/profile cleanup, mute/background guards');

// Turbo cars have a single combined clunk and air release, NA cars do not.
for(const sr of [44100,48000]){
 const na=shiftEffectPcm(sr,0),boosted=shiftEffectPcm(sr,.65);
 assert.notDeepEqual(na,gearClickPcm(sr));
 assert.equal(boosted.length,Math.ceil(sr*.28));assert.ok(boosted.every(Number.isFinite));
 assert.ok(Math.max(...boosted.map(Math.abs))<=.931);
 assert.ok(boosted.slice(Math.round(sr*.12),Math.round(sr*.2)).some(x=>Math.abs(x)>.002));
 assert.ok(boosted.slice(-Math.round(sr*.02)).every(x=>x===0));
}
const turbo=new RaceAudio();turbo.ctx=ctx;turbo.profile={gearClick:true,synthesis:{turbo:.65}};
turbo.gearChange(6500,4200);assert.equal(turbo.shiftVoices.size,1);assert.ok(turbo.shiftClickBuffer.duration>.25);
turbo.stop();turbo.profile={gearClick:true,synthesis:{turbo:0}};turbo.gearChange(6500,4200);
assert.deepEqual(turbo.shiftClickBuffer.getChannelData(0),shiftEffectPcm(ctx.sampleRate,0,{toRpm:4200,cylinders:4,duration:.17}),'turbo burst persisted in NA car');turbo.stop();
console.log('TURBO_SHIFT_OK single pressure release, naturally aspirated exclusion, cached variant changes, cleanup');
