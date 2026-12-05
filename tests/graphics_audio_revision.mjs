import assert from 'node:assert/strict';
import {renderScale,nextAdaptiveScale} from '../web/renderQuality.js';
import {tunePreparedFinish} from '../web/materialFinish.js';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
assert.equal(renderScale('auto',2,true,.75),1,'Auto may not render below CSS resolution');
assert.equal(renderScale('auto',2,false,.75),1.75,'Garage should render a sharper model');
assert.equal(renderScale('sharp',2,true,1),2);assert.equal(renderScale('smooth',2,false,1),1);
assert.equal(nextAdaptiveScale(1.25,16.7),1.25,'steady 60 FPS must not trigger resize churn');assert.equal(nextAdaptiveScale(1.25,30),1.1,'respond before sustained frames fall to 30 FPS');assert.equal(nextAdaptiveScale(1,80),1);assert.equal(nextAdaptiveScale(1.25,10),1.35);
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const b=gunzipSync(readFileSync('game/assets/bmw_m3_e92.glb.gz'));const {scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
let before=0;scene.traverse(o=>{if(o.isMesh&&/^e92_paint(?:\.\d+)?$/i.test(o.material.name))before++});assert.ok(before>0,'Regression fixture missing secondary paint');
tunePreparedFinish(scene);let paints=0;scene.traverse(o=>{if(!o.isMesh)return;assert.ok(!/^e92_paint(?:\.\d+)?$/i.test(o.material.name),'A door/bonnet surface still escapes painting');if(o.material.name.startsWith('BodyPaint')){assert.ok(o.material.isMeshPhysicalMaterial);o.material.color.set('#dfded8');paints++;}});assert.ok(paints>=3);
console.log('SCRAPLINE_GRAPHICS_AUDIO_REVISION_OK: native-scale floor, sharp garage/quality control and consistent BMW paint across bonnet/doors/body');

assert.equal(renderScale('auto',2,true,.65,true),.65);assert.equal(renderScale('auto',2,false,.8,true),.8);assert.equal(renderScale('sharp',2,true,.7,true),.7);assert.equal(renderScale('smooth',2,true,.6,true),.6);assert.equal(nextAdaptiveScale(.85,36,true),.75);assert.equal(nextAdaptiveScale(.6,80,true),.6);assert.equal(nextAdaptiveScale(.8,16.7,true),.85);console.log('MOBILE_ADAPTIVE_SCALE_OK sub-CSS fallback, sharp-race guard, stable recovery');
