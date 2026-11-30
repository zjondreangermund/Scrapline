import {partSupport,applyGolfParts} from '../web/golfParts.js';
import {BONNET_STYLES,INTERIOR_STYLES} from '../web/golfPartStyles.js';
import {applyRims,buildRim,tintRims} from '../web/customRims.js';
import {WHEEL_STYLES} from '../web/wheelStyles.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {rigWheels,spinWheel,groundVehicle} from '../web/carDetails.js';
import {enhanceMaterials} from '../web/world.js';
// Decode actual shipped geometry/materials; bitmap pixels need a GPU for audition.
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const bytes=gunzipSync(readFileSync('game/assets/golf_mk1_black_snow.glb.gz'));
const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const car=gltf.scene,prepared=car.getObjectByName('GolfMk1BlackSnow');assert.ok(prepared);
Object.assign(car.userData,prepared.userData);
let meshes=0,triangles=0,textured=0;car.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;if(o.material.map)textured++;}});
assert.ok(meshes<=65&&triangles<100000&&textured>5,{meshes,triangles,textured});
const glass=[];car.traverse(o=>{if(o.isMesh&&o.material.name==='Golf1_glass')glass.push(o.material)});assert.ok(glass.length);
const tint=glass[0].color.getHexString(),opacity=glass[0].opacity;enhanceMaterials(car);assert.equal(glass[0].color.getHexString(),tint);assert.equal(glass[0].opacity,opacity);
const bounds=new THREE.Box3().setFromObject(car),size=bounds.getSize(new THREE.Vector3());car.scale.multiplyScalar(4.15/Math.max(size.x,size.z));car.updateWorldMatrix(true,true);
rigWheels(car);groundVehicle(car,.006);
const wheels=[];car.traverse(o=>{if(o.name.startsWith('WheelSpin_'))wheels.push(o);});assert.equal(wheels.length,4);
for(const w of wheels){
 const c=w.getWorldPosition(new THREE.Vector3());assert.ok(w.children[0].children.length>=4,'Rim and tyre assembly lost parts');
 for(let i=0;i<32;i++)spinWheel(w,0,w.userData.radius?Math.PI/16:0);
 car.updateWorldMatrix(true,true);assert.ok(c.distanceTo(w.getWorldPosition(new THREE.Vector3()))<1e-8);
 assert.ok(Math.abs(w.userData.spinAxis[0])>.98,'Wheel axle must be across the car');
}
groundVehicle(car,.006);const contacts=wheels.map(w=>new THREE.Box3().setFromObject(w).min.y);assert.ok(Math.abs(Math.min(...contacts)-.006)<1e-5);
const bonnet=car.getObjectByName('Bonnet');assert.ok(bonnet&&bonnet.children.length);const closed=new THREE.Box3().setFromObject(bonnet);bonnet.rotation.x=-.9;car.updateWorldMatrix(true,true);assert.ok(closed.max.distanceTo(new THREE.Box3().setFromObject(bonnet).max)>.2);
assert.ok(car.clone(true).getObjectByName('WheelSpin_0').userData.spinAxis);
const wav=readFileSync('game/assets/audio/tyre-skid.wav');assert.equal(wav.toString('ascii',0,4),'RIFF');assert.ok(wav.length>60000&&wav.length<100000);
console.log('SCRAPLINE_PREPARED_GOLF_OK', {meshes,triangles,textured,wheels:wheels.length});

// Fit every original design to the actual shipped Golf; tyres and pivots survive.
const wheelCentres=wheels.map(w=>w.getWorldPosition(new THREE.Vector3()));
const tyres=[];car.traverse(o=>{if(o.isMesh&&/tyrerubber/i.test(o.material?.name||''))tyres.push(o);});assert.ok(tyres.length>=4);
for(const {id} of WHEEL_STYLES.slice(1)){
 assert.ok(applyRims(car,id),id+' failed to fit existing rim assemblies');
 for(let i=0;i<4;i++){
  const rim=wheels[i].getObjectByName('ScraplineCustomRim');assert.ok(rim&&rim.children.length===3);assert.ok(rim.scale.x>0);
  assert.ok(wheelCentres[i].distanceTo(wheels[i].getWorldPosition(new THREE.Vector3()))<1e-8);
  assert.ok(rim.children.every(m=>m.geometry.attributes.position.array.every(Number.isFinite)));
 }
 assert.ok(tyres.every(t=>t.visible),'tyre hidden by rim swap');
 assert.ok(car.clone(true).getObjectByName('ScraplineCustomRim'));
}
tintRims(car,true);assert.equal(car.getObjectByName('CustomRimFace').material.color.getHexString(),'252c35');
assert.ok(applyRims(car,'original'));assert.equal(car.getObjectByName('ScraplineCustomRim'),undefined);
console.log('CUSTOM_RIMS_OK six original styles fitted to all four real Golf wheels');

bonnet.rotation.x=0;car.updateWorldMatrix(true,true);
const support=partSupport(car);assert.ok(support.bonnet,'factory bonnet not found');
assert.ok(support.interior,'authored Golf interior material not found');
for(const {id} of BONNET_STYLES){assert.ok(applyGolfParts(car,id,'original','#335577'));assert.equal(car.userData.bonnetStyle,id);}
assert.ok(bonnet.getObjectByName('RaisedBonnetScoop'));
for(const {id} of INTERIOR_STYLES){assert.ok(applyGolfParts(car,'original',id,'#335577'));assert.equal(car.userData.interiorStyle,id);}
assert.equal(bonnet.getObjectByName('GolfBonnetAccessories'),undefined);
assert.ok(applyGolfParts(car,'original','original'));
console.log('GOLF_PARTS_OK authored bonnet and interior, fitted accessory geometry, original restore');

car.updateWorldMatrix(true,true);car.traverse(o=>{if(o.isMesh){const b=new THREE.Box3().setFromObject(o);console.log('GOLF_PART',o.name,JSON.stringify((Array.isArray(o.material)?o.material:[o.material]).map(m=>m.name)),b.min.toArray().map(v=>+v.toFixed(3)),b.max.toArray().map(v=>+v.toFixed(3)));}});
