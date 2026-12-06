import assert from 'node:assert/strict';import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {applyModular} from '../web/modularGolf.js';import {restoreBodyBumpers} from '../web/bodyBumpers.js';import {createVehicleExploder} from '../web/vehicleExplode.js';import {rigWheels} from '../web/carDetails.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const bytes=gunzipSync(fs.readFileSync('game/assets/bmw_e36.glb.gz')),car=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;Object.assign(car.userData,car.getObjectByName('ScraplinePreparedVehicle').userData,{vehicleId:'bmw-e36'});rigWheels(car);car.position.set(38,.09,16);car.rotation.y=.72;car.scale.multiplyScalar(.93);
const originals=new Map();car.traverse(o=>{if(o.isMesh)originals.set(o,o.geometry);});const isBody=m=>m.userData.authoredBumperSource?.endsWith('_BodyPaint'),positions=new Map();
for(const style of ['original','sport','track','touring','circuit','original','circuit']){
 const previous=car.getObjectByName('VehicleReplacementBumpers')?.children.map(p=>({part:p,disposed:0}))||[];for(const old of previous)old.part.traverse(m=>{if(m.isMesh)m.geometry.addEventListener('dispose',()=>old.disposed++);});
 assert.ok(applyModular(car,{front:style,rear:style,height:35},'#408ace'));for(const old of previous){assert.equal(old.part.parent,null,'Previous bumper assembly removed');assert.ok(old.disposed>0,'Previous assembly resources released');}const root=car.getObjectByName('VehicleReplacementBumpers');assert.equal(root.children.length,2);assert.equal(car.getObjectByName('VehicleBodyKit').children.length,0,'E36 uses no generic floating splitter/diffuser');
 for(const part of root.children){
  assert.equal(part.userData.vehicleFit,'bmw-e36');assert.equal(part.userData.assembly,true);const slot=part.userData.slot,body=part.children.find(isBody);assert.ok(body);const p=body.geometry.attributes.position;if(style==='original'&&!positions.has(slot))positions.set(slot,p.array.slice());
  const stock=positions.get(slot);assert.equal(p.array.length,stock.length);let moved=0;
  for(let i=0;i<p.count;i++){
   const x=stock[i*3],y=stock[i*3+1],z=stock[i*3+2],d=Math.hypot(p.getX(i)-x,p.getY(i)-y,p.getZ(i)-z);assert.ok(Number.isFinite(d));
   if(slot==='front'?y>=.45||z<=1.70||Math.abs(x)>=.805:y>=.49||z>=-1.53||Math.abs(x)>=.825)assert.ok(d<1e-7,slot+' upper seam / wheel-arch return stays fixed');
   if(d>1e-6)moved++;
  }
  if(['touring','circuit'].includes(style))assert.ok(moved>50,slot+' replacement has its own sculpted lower face');if(style==='original')assert.deepEqual(p.array,stock,'Stock geometry is reproduced exactly');assert.ok(part.children.some(m=>m.name.endsWith('_Trim')),'Complete trim moves with bumper');
  const fins=part.children.filter(m=>m.name==='E36MountedDiffuserFin');assert.equal(fins.length,slot==='rear'&&['track','circuit'].includes(style)?4:0);
 }
 // A complete assembly replaces its exact triangles once, including black
 // trim. Exhaust, headlamps and the grille carrier must remain on the body.
 assert.ok(car.getObjectByName('ScraplinePreparedVehicle_BMWE36_black008').userData.replacedBodyBumperTriangles>500);
 const bodySource=car.getObjectByName('ScraplinePreparedVehicle_BodyPaint');assert.equal(bodySource.userData.replacedBodyBumperTriangles,1644+1218,'Do not remove the painted exhaust / unrelated islands');
 let triangleCount=0;root.traverse(m=>{if(m.isMesh)triangleCount+=(m.geometry.index?.count||m.geometry.attributes.position.count)/3;});assert.ok(triangleCount<6000,'Reuse the optimized source contours instead of dense generic shells');
 const geometries=new Map(),transforms=new Map();car.traverse(o=>{if(o.isMesh)geometries.set(o,o.geometry);transforms.set(o,o.position.clone());});const explode=await createVehicleExploder(car);assert.equal(explode.records.filter(r=>r.object.userData.assembly).length,2);assert.ok(!explode.records.some(r=>r.object.name.startsWith('Exploded_')),'No loose E36 trim fragments');explode.set(true);explode.update(1);for(const r of explode.records.filter(r=>r.object.userData.assembly))assert.ok(r.object.position.distanceTo(r.base)>.1);explode.restore();for(const [o,p] of transforms)assert.ok(o.position.distanceTo(p)<1e-8);for(const [o,g] of geometries)assert.equal(o.geometry,g);
 console.log('E36_ASSEMBLY_OK',style,triangleCount);
}
restoreBodyBumpers(car,{dispose:true});assert.equal(car.getObjectByName('VehicleReplacementBumpers'),undefined);for(const [o,g] of originals)assert.equal(o.geometry,g,'Dispose restores exact source geometry');
console.log('E36_FITTED_BUMPERS_OK fixed seams, complete removal incl trim, source exhaust/lights retained, stock restore, triangle budget, full assembly explosion and cleanup');
