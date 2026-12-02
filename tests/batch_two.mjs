import assert from 'node:assert/strict';import {readFileSync,statSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import * as THREE from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {BATCH_TWO_FLEET} from '../web/batchTwoFleet.js';import {vehicleProfile} from '../web/vehicles.js';import {rigWheels,spinWheel} from '../web/carDetails.js';import {selection} from '../multiplayer/RaceSimulation.js';
import {JSDOM} from 'jsdom';import {manufacturerGroups} from '../web/manufacturers.js';import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});assert.equal(BATCH_TWO_FLEET.length,2);let total=0;
for(const c of BATCH_TWO_FLEET){const p=vehicleProfile(c.id),file='.'+c.path+'.gz',b=gunzipSync(readFileSync(file));total+=statSync(file).size;assert.ok(statSync(file).size<6*1024*1024);assert.equal(p.audio.synthesis.previewVoice,c.soundVoice);assert.equal(p.audio.synthesis.cylinders,({'ford-fiesta-st-2014':4,'jeep-wrangler-rubicon':6})[c.id]);assert.equal(p.audio.forcedInduction,c.id==='ford-fiesta-st-2014');assert.equal(selection({car:c.id}).car,c.id);const {scene:car}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');const root=car.getObjectByName('ScraplinePreparedVehicle');assert.equal(root.userData.source,c.source);const size=new THREE.Box3().setFromObject(car).getSize(new THREE.Vector3());assert.ok(Math.abs(size.z-c.length)<.08,c.id+' scale');rigWheels(car);const wheels=[];car.traverse(o=>{if(o.name.startsWith('WheelSpin_'))wheels.push(o)});assert.equal(wheels.length,4);for(const w of wheels){const before=new THREE.Box3().setFromObject(w,true),width=before.max.x-before.min.x,c0=w.getWorldPosition(new THREE.Vector3());for(let i=0;i<64;i++){spinWheel(w,0,Math.PI/32);car.updateWorldMatrix(true,true);const now=new THREE.Box3().setFromObject(w,true);assert.ok(Math.abs(now.max.x-now.min.x-width)<1e-6,c.id+' wheel wobble');assert.ok(w.getWorldPosition(new THREE.Vector3()).distanceTo(c0)<1e-8);}}}

console.log('BATCH_TWO_OK two models, scale, stable wheel axes, distinct engine layouts and multiplayer registration');
const {EngineSoundPreview}=await import('../web/engineSoundVoices.js');
const fingerprints=new Set();for(const c of BATCH_TWO_FLEET){const p=vehicleProfile(c.id),engine=new EngineSoundPreview(24000,c.soundVoice,p.drivetrain.limiter),pcm=new Float32Array(128);let energy=0;for(let i=0;i<1500;i++){engine.render(pcm,900+(p.drivetrain.limiter-1000)*i/1500,.8,.42);for(const x of pcm){assert.ok(Number.isFinite(x)&&Math.abs(x)<1,c.id+' invalid audio');energy+=x*x;}}assert.ok(energy>1);fingerprints.add(energy.toFixed(6));}assert.equal(fingerprints.size,2);console.log('BATCH_TWO_AUDIO_OK two finite distinct turbo-four and V6 voices');

import {REPLICA_CATALOG,normalizeReplica} from '../web/engineReplicas.js';
for(const [id,spec] of Object.entries(REPLICA_CATALOG)){
 const b=readFileSync('web/assets/workshop/'+spec.file),{scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 const replica=normalizeReplica(scene,spec),size=new THREE.Box3().setFromObject(replica).getSize(new THREE.Vector3());
 assert.ok(replica.children.length>0,id+' has real geometry');assert.ok(Math.abs(Math.max(size.x,size.y,size.z)-spec.length)<1e-5);
 assert.ok(replica.children.every(o=>o.geometry.attributes.uv),id+' preserves texture UVs');
}
console.log('SHIPPED_REPLICAS_OK three real textured engine binaries parse and fit the workshop');
