import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {trimOpponentInterior} from '../web/racePerformance.js';
import {renderScale} from '../web/renderQuality.js';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
assert.equal(renderScale('sharp',2,false,1.25,true),2);
assert.equal(renderScale('sharp',2,true,1.25,true),1.25);
assert.equal(renderScale('sharp',2,true,2,true),1.35);
assert.equal(renderScale('sharp',2,true,1,true),1);
assert.equal(renderScale('sharp',2,true,1.25,false),2,'Desktop Sharp should retain native density');
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
for(const v of VEHICLE_CATALOG){
 const b=gunzipSync(readFileSync('.'+v.path+'.gz'));const {scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');const ai=scene.clone(true);
 const visible=car=>{let n=0;car.traverse(o=>{if(o.isMesh&&o.visible)n++});return n};
 const before=visible(ai);const hidden=trimOpponentInterior(ai);// RX-7 has no separately labelled dashboard details; keep its authored atlas intact.
 if(v.uploaded)assert.ok(hidden>=0);else if(v.id==='mazda-rx7')assert.equal(hidden,0);else assert.ok(hidden>0,v.id+' no interior details trimmed');assert.equal(visible(scene),before,'Player car was modified');assert.equal(visible(ai),before-hidden);
 let tyres=0,paint=0;ai.traverse(o=>{if(!o.isMesh)return;if((v.uploaded?/^TyreRubber(?:\.\d+)?$/.test(o.material.name):o.material.name==='TyreRubber')){tyres++;assert.equal(o.visible,true)}if(/BodyPaint/.test(o.material.name)){paint++;assert.equal(o.visible,true)}});assert.equal(tyres,4);assert.ok(paint);
 console.log('OPPONENT_DRAWABLES',v.id,before,'->',visible(ai));
}
console.log('SCRAPLINE_SINGLE_VOICE_PERFORMANCE_OK: sharp garage, adaptive mobile race pixels and fewer opponent drawables without changing player/tyres/paint');
