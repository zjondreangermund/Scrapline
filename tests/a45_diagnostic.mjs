import assert from 'node:assert/strict';
import {rigWheels,spinWheel} from '../web/carDetails.js';
import {readFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const b=gunzipSync(readFileSync('game/assets/mercedes_a45_2018.glb.gz'));const {scene:car}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');car.updateMatrixWorld(true);
const root=car.getObjectByName('ScraplinePreparedVehicle'),alloys=[];root.traverse(o=>{if(o.isMesh&&/^MachinedAlloy/.test(o.material?.name||''))alloys.push(o);});
const body=root.children.find(o=>o.isMesh&&/^BodyPaint/.test(o.material?.name||''));
const originalAlloys=alloys.map(o=>new T.Box3().setFromObject(o,true).getCenter(new T.Vector3()));
rigWheels(car);assert.equal(root.userData.a45VisualRepair,1);assert.equal(body.material.side,T.DoubleSide);
for(let i=0;i<alloys.length;i++)assert.ok(new T.Box3().setFromObject(alloys[i],true).getCenter(new T.Vector3()).distanceTo(originalAlloys[i])<1e-6);
const wheels=[];car.traverse(o=>{if(/^WheelSpin_/.test(o.name))wheels.push(o);});assert.equal(wheels.length,4);
for(const w of wheels){let rubber;w.traverse(o=>{if(o.isMesh&&/^TyreRubber/.test(o.material?.name||''))rubber=o;});assert.ok(rubber.geometry.index.count/3>=1000);assert.equal(rubber.material.map,null);const before=new T.Box3().setFromObject(w,true);for(let i=0;i<32;i++)spinWheel(w,0,Math.PI/16);car.updateMatrixWorld(true);const after=new T.Box3().setFromObject(w,true);assert.ok(before.getCenter(new T.Vector3()).distanceTo(after.getCenter(new T.Vector3()))<1e-5);}
console.log('A45_VISUAL_REPAIR_OK',root.userData.a45PatchedTriangles,'door patch triangles; round tyres, retained alloy mesh, two-sided paint');
