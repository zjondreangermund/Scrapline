import {applyModular} from '../web/modularGolf.js';
import {MODULAR_OPTIONS,stockSetup} from '../web/modularStyles.js';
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
  const rim=wheels[i].getObjectByName('ScraplineCustomRim');assert.ok(rim&&rim.children.length===(id==='stock-steel'?4:3));assert.ok(rim.scale.x>0);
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
const beforeInterior=[];car.traverse(o=>{if(o.isMesh)beforeInterior.push(o);});
const support=partSupport(car);assert.ok(support.bonnet,'factory bonnet not found');
assert.ok(support.interior,'authored Golf interior material not found');
for(const {id} of BONNET_STYLES){assert.ok(applyGolfParts(car,id,'original','#335577'));assert.equal(car.userData.bonnetStyle,id);}
assert.ok(bonnet.getObjectByName('RaisedBonnetScoop'));
for(const {id} of INTERIOR_STYLES){assert.ok(applyGolfParts(car,'original',id,'#335577'));assert.equal(car.userData.interiorStyle,id);}
assert.equal(bonnet.getObjectByName('GolfBonnetAccessories'),undefined);
assert.ok(applyGolfParts(car,'original','original'));assert.equal(car.getObjectByName('GolfSportInterior'),undefined);const afterInterior=[];car.traverse(o=>{if(o.isMesh)afterInterior.push(o);});assert.equal(beforeInterior.length,afterInterior.length,'interior geometry was added');const upholstery=car.getObjectByName('GolfMk1BlackSnow_Golf1inta');assert.ok(Array.isArray(upholstery.material)&&upholstery.geometry.groups.length===2);const originalMap=upholstery.material[1].map;applyGolfParts(car,'original','red');assert.equal(upholstery.material[1].color.getHexString(),'8d252d');assert.equal(upholstery.material[1].map,null,'dark atlas hides chosen colour');applyGolfParts(car,'original','original');assert.equal(upholstery.material[1].map,originalMap);
console.log('GOLF_PARTS_OK authored bonnet and interior, fitted accessory geometry, original restore');

const stock=stockSetup();assert.ok(applyRims(car,'stock-steel'));assert.ok(applyModular(car,stock));const chassis=car.getObjectByName('GolfMk1BlackSnow_BodyPaint');const high=chassis.getWorldPosition(new THREE.Vector3()).y;applyModular(car,{height:-15});assert.ok(Math.abs(high-chassis.getWorldPosition(new THREE.Vector3()).y-.05)<1e-5);assert.ok(Math.abs(Math.min(...wheels.map(w=>new THREE.Box3().setFromObject(w).min.y))-.006)<.00001);for(const [key,opts] of Object.entries(MODULAR_OPTIONS))for(const [id] of opts){assert.ok(applyModular(car,{[key]:id}));assert.equal(car.userData.modular[key],id);}applyModular(car,{roof:'double',height:0,front:'track',rear:'track',skirts:'track',exhaust:'twin',spoiler:'wing'});assert.equal(car.getObjectByName('GolfModularParts').children.filter(o=>o.name==='SunroofGlassPanel').length,2);assert.equal(car.getObjectByName('GolfModularParts').children.filter(o=>o.name==='MufflerTip').length,2);assert.ok(car.clone(true).getObjectByName('SunroofGlassPanel'));applyModular(car,{});assert.equal(car.getObjectByName('GolfModularParts').children.length,0);console.log('MODULAR_GOLF_OK stock wheels, ride height, factory restoration, original upholstery, roof panels and accessory variants');

const atlas=car.getObjectByName('GolfMk1BlackSnow_etk800');applyModular(car,{spoiler:'imported'});const originalCount=atlas.geometry.index?.count||atlas.geometry.attributes.position.count;applyModular(car,stockSetup());assert.ok(atlas.userData.removedSpoilerTriangles>0,'stock must remove original spoiler island');assert.ok(atlas.geometry.index.count<originalCount);assert.equal(atlas.userData.removedExhaustTriangles,0);applyModular(car,{spoiler:'wing',exhaust:'twin'});assert.ok(atlas.userData.removedExhaustTriangles>0,'replacement must remove original outlet');const tips=car.getObjectByName('GolfModularParts').children.filter(o=>o.name==='MufflerTip');assert.equal(tips.length,2);assert.ok(tips.every(o=>o.position.x>.32&&o.position.y<.24&&o.position.z< -1.80),'tips must attach to actual rear outlet');assert.ok(car.getObjectByName('MufflerConnector'));applyModular(car,stockSetup());assert.equal(car.getObjectByName('MufflerTip'),undefined);assert.equal(car.getObjectByName('HatchSpoiler'),undefined);assert.equal(atlas.userData.removedExhaustTriangles,0);applyModular(car,{spoiler:'imported'});assert.equal(atlas.geometry.index?.count||atlas.geometry.attributes.position.count,originalCount);console.log('GOLF_STOCK_OK original spoiler removed, re-fit restored, measured exhaust outlet replacement, original interior atlas restore');
