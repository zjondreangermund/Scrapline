import assert from 'node:assert/strict';
import fs from 'node:fs';
import {steadyEngineLoop} from '../web/engineLoop.js';
const sr=24000,n=sr,source=Float32Array.from({length:n},(_,i)=>(.3+.17*Math.sin(2*Math.PI*4*i/sr))*Math.sin(2*Math.PI*160*i/sr));
const rms=a=>Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length);
const spread=a=>{const levels=[];for(let i=0;i+720<=a.length;i+=720)levels.push(rms(a.slice(i,i+720)));return Math.max(...levels)/Math.min(...levels);};
const result=steadyEngineLoop(source,sr);assert.ok(spread(result)<spread(source)*.55,'Repeating four-Hz swell was not reduced');
for(const file of fs.readdirSync('game/assets/audio/rpm-banks')){
 const wav=fs.readFileSync('game/assets/audio/rpm-banks/'+file);let pcm,sampleRate;
 for(let at=12;at+8<=wav.length;){const kind=wav.toString('ascii',at,at+4),size=wav.readUInt32LE(at+4);if(kind==='fmt ')sampleRate=wav.readUInt32LE(at+12);if(kind==='data')pcm=wav.subarray(at+8,at+8+size);at+=8+size+(size%2);}
 const input=Float32Array.from({length:pcm.length/2},(_,i)=>pcm.readInt16LE(i*2)/32768),copy=input.slice(),out=steadyEngineLoop(input,sampleRate);
 assert.deepEqual(input,copy,'Decoder input mutated');assert.ok(out.every(Number.isFinite));assert.ok(Math.max(...out.map(Math.abs))<=.90001);
 assert.ok(spread(out)<spread(input),file+' envelope failed to improve');
 console.log(file,spread(input).toFixed(2),'->',spread(out).toFixed(2));
}
console.log('SCRAPLINE_STEADY_LOOP_OK: reduced repeating volume modulation in all 16 shipped loops without clipping');
