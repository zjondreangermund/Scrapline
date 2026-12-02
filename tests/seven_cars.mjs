import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';import {gunzipSync} from 'node:zlib';
import * as THREE from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {SEVEN_CAR_FLEET} from '../web/sevenCarFleet.js';import {SEVEN_CAR_VOICES} from '../web/sevenCarSounds.js';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';import {vehicleProfile} from '../web/vehicles.js';
import {rigWheels,spinWheel,groundVehicle} from '../web/carDetails.js';import {selection,RaceSimulation} from '../multiplayer/RaceSimulation.js';import {PredictedCar} from '../web/networkMotion.js';
import {EngineSoundPreview,PREVIEW_VOICES} from '../web/engineSoundVoices.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
assert.equal(SEVEN_CAR_FLEET.length,7);assert.equal(VEHICLE_CATALOG.length,42);const voices=new Set();let bytes=0;
for(const spec of SEVEN_CAR_FLEET){
 const p=vehicleProfile(spec.id);assert.equal(p.id,spec.id);assert.equal(p.audio.synthesis.previewVoice,spec.soundVoice);voices.add(spec.soundVoice);assert.ok(SEVEN_CAR_VOICES[spec.soundVoice]);
 const expectedCyl=spec.id==='camaro-ss-1967'?8:spec.id==='golf-r32-mk4'?6:4;assert.equal(p.audio.synthesis.cylinders,expectedCyl);assert.equal(p.audio.forcedInduction,['golf-r-2025','golf-clubsport-mk7','golf-gti-mk5'].includes(spec.id));assert.equal(p.audio.limiter,p.drivetrain.limiter);
 const file='.'+spec.path+'.gz';bytes+=statSync(file).size;assert.ok(statSync(file).size<3.5*1024*1024);const b=gunzipSync(readFileSync(file)),{scene:car,animations}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');assert.equal(animations.length,0,'racing car retains opening animation');
 const root=car.getObjectByName('ScraplinePreparedVehicle');assert.equal(root.userData.vehicleId,spec.id);assert.equal(root.userData.source,spec.source);const bounds=new THREE.Box3().setFromObject(car);assert.ok(Math.abs(bounds.getSize(new THREE.Vector3()).z-spec.length)<.08,'car length');
 rigWheels(car);groundVehicle(car,.006);const wheels=[];car.traverse(o=>{if(o.name.startsWith('WheelSpin_'))wheels.push(o);});assert.equal(wheels.length,4);assert.equal(wheels.filter(w=>w.position.x<0).length,2);
 for(const w of wheels){const c=w.getWorldPosition(new THREE.Vector3()),a=new THREE.Vector3().fromArray(w.userData.spinAxis);assert.ok(a.distanceTo(new THREE.Vector3(1,0,0))<1e-6);const before=new THREE.Box3().setFromObject(w,true),width=before.max.x-before.min.x;for(let i=0;i<64;i++){spinWheel(w,0,Math.PI/32);car.updateWorldMatrix(true,true);assert.ok(w.getWorldPosition(new THREE.Vector3()).distanceTo(c)<1e-8);const box=new THREE.Box3().setFromObject(w,true);assert.ok(Math.abs(box.max.x-box.min.x-width)<1e-6,'wheel face wobbles');}}
 const conf=selection({car:spec.id,tuning:{finalDrive:4532}}),sim=new RaceSimulation(402.336);sim.add('self',conf);sim.add('other',{car:'golf-mk1'});sim.start();const predicted=new PredictedCar(conf,402.336);assert.deepEqual(sim.players[0].vehicle.tune,predicted.vehicle.tune);
 const clone=car.clone(true);rigWheels(clone);assert.ok(clone.getObjectByName('WheelSpin_3'));
 const engine=new EngineSoundPreview(24000,spec.soundVoice,p.drivetrain.limiter),pcm=new Float32Array(128);for(let i=0;i<300;i++){engine.render(pcm,3500,.8,.42);assert.ok(pcm.every(x=>Number.isFinite(x)&&Math.abs(x)<.71));}
 console.log('SEVEN_CAR_OK',spec.id,statSync(file).size,'bytes',expectedCyl,'cylinders');
}
assert.equal(voices.size,7);assert.ok(bytes<16*1024*1024);console.log('SEVEN_CARS_OK seven real GLBs, fixed wheel axes, closed panels, distinct engine layouts, multiplayer prediction and bounded lazy-load assets');
