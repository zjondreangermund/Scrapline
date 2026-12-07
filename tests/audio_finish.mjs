import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {tunePreparedFinish} from '../web/materialFinish.js';
import {engineLayerMix,shiftEnvelope} from '../web/engineMix.js';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
import {vehicleProfile} from '../web/vehicles.js';
import {RaceAudio} from '../web/raceAudio.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
for(const entry of VEHICLE_CATALOG){
 const p=vehicleProfile(entry.id);if(p.audio.synthesis?.rs3Roar){assert.equal(p.audio.synthesis.cylinders,10);assert.deepEqual(p.audio.layers,[]);}else{
assert.equal(p.audio.layers.length,4);
 for(const layer of p.audio.layers){
  const wav=readFileSync('.'+layer.url);assert.equal(wav.toString('ascii',0,4),'RIFF');const pos=wav.indexOf(Buffer.from('data'));const pcm=wav.subarray(pos+8);let energy=0,peak=0;
  for(let i=0;i<pcm.length;i+=2){const x=pcm.readInt16LE(i)/32768;peak=Math.max(peak,Math.abs(x));energy+=x*x;}
  assert.ok(peak<.8&&Math.sqrt(energy/(pcm.length/2))>.08,layer.url);assert.ok(Math.abs(pcm.readInt16LE(0)-pcm.readInt16LE(pcm.length-2))<8,'Engine seam clicks');
 }
 let previous=null;
 for(let rpm=900;rpm<=p.tach.redline;rpm+=10){
  const mix=engineLayerMix(rpm,1,p.audio.layers);assert.ok(mix.filter(v=>v.weight>0).length<=2);assert.ok(mix.some(v=>v.weight>.4));
  assert.ok(mix.every(v=>Number.isFinite(v.rate)&&v.rate>=.5&&v.rate<=2.1));
  if(previous)assert.ok(mix.every((v,i)=>Math.abs(v.weight-previous[i].weight)<.03),'Timbre jumps between RPM layers');previous=mix;
 }
 }
 const raw=gunzipSync(readFileSync('.'+entry.path+'.gz'));const {scene}=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
 const original=[];scene.traverse(o=>{if(o.isMesh)original.push({m:o.material,map:o.material.map,normal:o.material.normalMap,color:o.material.color.getHexString(),opacity:o.material.opacity})});
 tunePreparedFinish(scene);
 for(const before of original){assert.equal(before.m.map,before.map);assert.equal(before.m.normalMap,before.normal);assert.equal(before.m.color.getHexString(),before.color);assert.equal(before.m.opacity,before.opacity);}
 const paint=original.find(v=>v.m.name==='BodyPaint')?.m;assert.ok(paint&&paint.roughness>=.34&&paint.metalness<=.2&&(paint.clearcoat??0)<=.32&&paint.envMapIntensity<=.55);
 const rubber=original.find(v=>/tyrerubber/i.test(v.m.name))?.m;assert.ok(rubber&&rubber.roughness>=.9&&rubber.metalness===0);
}
const shift={start:1,end:1.14,from:7000,to:4400};
assert.ok(shiftEnvelope(1.03,shift).torque<.1);assert.ok(shiftEnvelope(1.11,shift).torque>.4);assert.equal(shiftEnvelope(1.14,shift).torque,1);
assert.ok(shiftEnvelope(1.07,shift).rpm<6000&&shiftEnvelope(1.07,shift).rpm>4400);
const audio=new RaceAudio();audio.ctx={currentTime:3};audio.gearChange(7000,4400,false);const manual=audio.shiftUntil;audio.gearChange(7000,4400,true);assert.ok(audio.shiftUntil<manual);
console.log('SCRAPLINE_AUDIO_FINISH_OK: recorded banks, smooth RPM mixing, clean PCM seams, clutch cut/RPM drop, PDK timing, preserved maps/alpha and restrained material finishes');
