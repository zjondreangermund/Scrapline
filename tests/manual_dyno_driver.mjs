import assert from 'node:assert/strict';
import * as T from 'three';
import {normalizeDriverGLB,upperBodyRacer} from '../web/workshopAssets.js';
import {createManualDyno,manualDynoStep,manualDynoShift} from '../web/workshopDyno.js';
import {vehicleProfile} from '../web/vehicles.js';
import {newVehicle} from '../web/racePhysics.js';
import {createEngineAssembly} from '../web/engineModels.js';
import {createEngineHighlights} from '../web/workshopTouch.js';
const data={asset:{version:'2.0'},extensionsUsed:['KHR_materials_pbrSpecularGlossiness'],materials:[{extensions:{KHR_materials_pbrSpecularGlossiness:{diffuseTexture:{index:2},diffuseFactor:[.9,.8,.7,1],glossinessFactor:.1}}}]};
const enc=new TextEncoder().encode(JSON.stringify(data)),n=(enc.length+3)&~3,bytes=new ArrayBuffer(20+n),dv=new DataView(bytes);dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,bytes.byteLength,true);dv.setUint32(12,n,true);dv.setUint32(16,0x4e4f534a,true);new Uint8Array(bytes,20).fill(32);new Uint8Array(bytes,20).set(enc);
const out=normalizeDriverGLB(bytes),j=JSON.parse(new TextDecoder().decode(new Uint8Array(out,20,new DataView(out).getUint32(12,true))));assert.equal(j.materials[0].pbrMetallicRoughness.baseColorTexture.index,2);assert.deepEqual(j.materials[0].pbrMetallicRoughness.baseColorFactor,[.9,.8,.7,1]);assert.equal(j.extensionsUsed.length,0);
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,1,0,1,1,0,0,2,0,0,-2,0,1,-2,0,0,-3,0],3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute([0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0],4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(Array.from({length:6},()=>[1,0,0,0]).flat(),4));g.setIndex([0,1,2,3,4,5]);g.computeVertexNormals();
const torso=new T.Bone(),leg=new T.Bone();torso.name='Hips';leg.name='LeftUpLeg';torso.add(leg);const mat=new T.MeshStandardMaterial({color:'red'}),sk=new T.SkinnedMesh(g,mat);sk.add(torso);sk.bind(new T.Skeleton([torso,leg]));const model=new T.Group();model.add(sk);
const cropped=upperBodyRacer(model);assert.equal(cropped.children[0].geometry.index.count,3);assert.ok(cropped.children[0].geometry.boundingBox.min.y>=1);assert.equal(cropped.children[0].isSkinnedMesh,undefined);assert.equal(cropped.children[0].material,mat);
for(const id of ['golf-mk1','supra-mk4','porsche-gt3-rs']){
 const p=vehicleProfile(id,{},'manual-6'),v=newVehicle(p.engine.power,p.drivetrain,{}),d=createManualDyno(v);let frame;
 for(let i=0;i<4000;i++){frame=manualDynoStep(d,.025,1);if(frame.phase==='REV LIMITER')break;}
 assert.equal(frame.phase,'REV LIMITER',id);assert.equal(v.rpm,v.tune.limiter);assert.equal(v.gear,1);
 frame=manualDynoStep(d,.025,0);assert.ok(frame.completed?.samples.length>=5,id+' measured pull');const previousSpeed=v.speed;
 assert.ok(manualDynoShift(d,p));assert.equal(v.gear,2);assert.equal(v.speed,previousSpeed);
 for(let i=0;i<20;i++)frame=manualDynoStep(d,.025,0);assert.ok(v.rpm<v.tune.limiter);assert.ok(v.speed<previousSpeed);
}
const motor=createEngineAssembly({}, {layout:'k20',name:'K20'});assert.ok(motor.getObjectByName('AlternatorBody'));assert.ok(motor.getObjectByName('WiringLoom'));const part=motor.getObjectByName('FuelRail'),original=part.material,high=createEngineHighlights();assert.ok(high.update(motor));assert.notEqual(part.material,original);assert.equal(part.material.emissiveIntensity,.12);motor.userData.inspectedPart='fuel';assert.ok(high.update(motor));assert.equal(part.material.emissiveIntensity,.65);assert.equal(motor.getObjectByName('ValveCover').material.emissiveIntensity,.035);high.clear();assert.equal(part.material,original);assert.ok(motor.getObjectByName('ValveCover').geometry.attributes.color);
console.log('MANUAL_DYNO_DRIVER_DETAIL_OK driver material conversion, upper body mesh, manual limiter and gear shifts, measured pull, engine hardware and selection highlights');
