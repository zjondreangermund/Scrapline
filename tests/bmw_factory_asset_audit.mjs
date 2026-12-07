import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
import {rigWheels} from '../web/carDetails.js';
import {buildE92Style260M,applyE92Preview,applyBMWPreview,restoreE92Preview} from '../web/track-test/customs/e92Style260M.js';
import {BMW_WHEEL_PREVIEWS,buildBMWWheelPreview} from '../web/track-test/customs/bmwFactoryWheelPreviews.js';
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const bmws=VEHICLE_CATALOG.filter(v=>/^BMW| BMW /i.test(v.title));
assert.equal(bmws.length,7,'BMW inventory must cover all seven catalogue cars');
const rounded=v=>v.map(x=>Math.round(x*1000)/1000);
const parts={body:/bumper|body|bonnet|hood|fender|wing|skirt|spoiler/i,lights:/lamp|light|indicator|reflector/i,trim:/grill|badge|trim|mould|rubber|mirror/i,interior:/seat|dash|steering|cabin|interior|console/i,suspension:/spring|shock|suspension|caliper|brake/i};
// Use authored paint vertices, not the entire vehicle's bounding box, to
// record arch sections at the real wheel hubs. A candidate overlapping a
// paint vertex is flagged for visual/mesh review, not certified as clear.
function archSections(car,wheels){
 car.updateWorldMatrix(true,true);
 const inverse=car.matrixWorld.clone().invert(),p=new T.Vector3(),paint=[];
 car.traverse(o=>{if(o.isMesh&&/^BodyPaint/i.test(o.material?.name||'')&&!o.name.startsWith('Bonnet')){const m=inverse.clone().multiply(o.matrixWorld),a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(m);paint.push(p.clone());}}});
 return wheels.map(w=>{
  const hub=car.worldToLocal(w.getWorldPosition(new T.Vector3())),side=Math.sign(hub.x)||1,r=w.userData.radius,points=paint.filter(p=>side*p.x>Math.abs(hub.x)-.13&&Math.abs(p.z-hub.z)<r+.10&&p.y>hub.y-.15&&p.y<hub.y+r+.16);
  const rail=Array.from({length:9},(_,i)=>{const z=hub.z-r+i*r/4,near=points.filter(p=>Math.abs(p.z-z)<.025&&p.y>=hub.y);return near.length?{z:Math.round(z*1000),lowestPaintY:Math.round(Math.min(...near.map(p=>p.y))*1000),outerX:Math.round(Math.max(...near.map(p=>side*p.x))*1000)}:null;});
  return {hub:rounded(hub.toArray()),sourceRadius:r,sampledVertices:points.length,rail,visualClearanceVerified:false};
 });
}
function bodySnapshot(car){
 const result=new Map();
 car.traverse(o=>{if(!o.isMesh||!/^BodyPaint/i.test(o.material?.name||''))return;result.set(o,{geometry:o.geometry,position:o.geometry.attributes.position.array.slice(),visible:o.visible});});
 return result;
}
function assertBodyPreserved(snapshot){
 for(const [o,s] of snapshot){assert.equal(o.geometry,s.geometry,'Wheel trial must not replace connected fenders or bumper paint');assert.equal(o.visible,s.visible);assert.deepEqual(o.geometry.attributes.position.array,s.position,'Wheel trial must not move body or wheel arch vertices');}
}
function dispose(root){const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of [].concat(o.material||[])){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v);}});ts.forEach(t=>t.dispose());ms.forEach(m=>m.dispose());gs.forEach(g=>g.dispose());}
for(const v of bmws){
 const path=v.path.slice(1),bytes=existsSync(path)?readFileSync(path):gunzipSync(readFileSync(path+'.gz'));
 assert.equal(bytes.readUInt32LE(0),0x46546c67);const gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
 const car=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;
 try{
 const prepared=car.getObjectByName('ScraplinePreparedVehicle');Object.assign(car.userData,prepared?.userData||{},{vehicleId:v.id});car.updateWorldMatrix(true,true);
 const dimensions=rounded(new T.Box3().setFromObject(car).getSize(new T.Vector3()).toArray());
 const candidates={};for(const [key,re] of Object.entries(parts)){const found=[];car.traverse(o=>{if(!o.isMesh)return;const names=[o.name,...[].concat(o.material||[]).map(m=>m.name)];if(names.some(n=>re.test(n||'')))found.push(o.name);});candidates[key]={count:found.length,samples:found.slice(0,8)};}
 rigWheels(car);car.updateWorldMatrix(true,true);
 const wheels=[];car.traverse(o=>{if(o.name.startsWith('WheelSpin_'))wheels.push(o);});
 const measurements=wheels.map(w=>({hub:rounded(car.worldToLocal(w.getWorldPosition(new T.Vector3())).toArray()),axis:rounded(w.userData.spinAxis),radius:w.userData.radius,sourceBounds:rounded(new T.Box3().setFromObject(w).getSize(new T.Vector3()).toArray())}));
 const originalBody=bodySnapshot(car);const archMountingSections=archSections(car,wheels);
 const report={archMountingSections,id:v.id,title:v.title,asset:v.path,source:v.source,dimensions,meshCount:gltf.meshes?.length||0,materials:gltf.materials?.map(m=>m.name).filter(Boolean).slice(0,35),candidates,wheels:measurements,fitVerified:false};
 if(v.id==='bmw-m3-e92'&&wheels.length===4){
  // Test-only, reversible fitting of the real model. Keep original brake
  // discs and stationary calipers, hide only the imported rolling surfaces.
  const fronts=new Set([...wheels].sort((a,b)=>a.position.z-b.position.z).slice(0,2));
  report.e92Candidate=[];
  for(const w of wheels){
   const axle=fronts.has(w)?'front':'rear',prototype=buildE92Style260M(axle);
   const side=Math.sign(w.position.x)||1,baseline={axis:[...w.userData.spinAxis],radius:w.userData.radius,meshes:new Map()};
   w.traverse(o=>{if(o.isMesh)baseline.meshes.set(o,o.visible);});
   const rolling=[...baseline.meshes.keys()].filter(o=>/alloy|wheelout|wheelhub|tyre|tire|lugbolt|treadgroove/i.test(o.name+' '+[].concat(o.material||[]).map(m=>m.name).join(' '))&&!/brake|caliper/i.test(o.name+' '+[].concat(o.material||[]).map(m=>m.name).join(' ')));
   assert.ok(rolling.length>0,'E92 imported rolling surfaces must be identifiable');
   const scale=w.getWorldScale(new T.Vector3());
   assert.ok(Math.min(scale.x,scale.y,scale.z)>0);
   prototype.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(side,0,0));
   prototype.scale.set(1/scale.x,1/scale.y,1/scale.z);
   prototype.position.x=-side*prototype.userData.offset/scale.x;
   try{
    rolling.forEach(o=>o.visible=false);w.userData.spinAxis=[1,0,0];w.userData.radius=prototype.userData.tyreRadius;
    w.add(prototype);car.updateWorldMatrix(true,true);
    const box=new T.Box3().setFromObject(prototype),axis=new T.Vector3(0,0,1).transformDirection(prototype.matrixWorld);
    assert.ok(Math.abs(axis.dot(new T.Vector3(1,0,0)))>.999,'Candidate camber corrected');
    assert.ok(rolling.every(o=>!o.visible));for(const [o,visible] of baseline.meshes)if(!rolling.includes(o))assert.equal(o.visible,visible,'Keep brake and other source details');
    const before=w.getWorldPosition(new T.Vector3());w.rotateOnAxis(new T.Vector3(1,0,0),Math.PI/2);car.updateWorldMatrix(true,true);
    assert.ok(w.getWorldPosition(new T.Vector3()).distanceTo(before)<1e-8,'Hub remains fixed during spin');
    w.rotateOnAxis(new T.Vector3(1,0,0),-Math.PI/2);
    report.e92Candidate.push({axle,sourceHub:rounded(w.position.toArray()),candidateMin:rounded(box.min.toArray()),candidateMax:rounded(box.max.toArray()),radius:prototype.userData.tyreRadius,hiddenRollingMeshes:rolling.length,requiresArchAndBrakeReview:true});
   }finally{w.remove(prototype);dispose(prototype);for(const [o,visible] of baseline.meshes)o.visible=visible;w.userData.spinAxis=baseline.axis;w.userData.radius=baseline.radius;}
   for(const [o,visible] of baseline.meshes)assert.equal(o.visible,visible,'Exact source visibility restored');
   assert.deepEqual(w.userData.spinAxis,baseline.axis);assert.equal(w.userData.radius,baseline.radius);
  }
  assert.equal(report.e92Candidate.length,4);
  const before=wheels.map(w=>({axis:[...w.userData.spinAxis],radius:w.userData.radius,visible:new Map()}));
  wheels.forEach((w,i)=>w.traverse(o=>{if(o.isMesh)before[i].visible.set(o,o.visible);}));
  for(let cycle=0;cycle<3;cycle++){
   assert.ok(applyE92Preview(car));assert.ok(applyE92Preview(car,true));
   assert.equal(car.userData.wheelStyle,'e92-260m-preview');
   assert.ok(wheels.every(w=>w.children.filter(o=>o.name==='ScraplineCustomRim').length===1));
   assert.ok(wheels.every(w=>w.userData.spinAxis[1]===0));
   restoreE92Preview(car);
   wheels.forEach((w,i)=>{assert.ok(!w.getObjectByName('ScraplineCustomRim'));assert.deepEqual(w.userData.spinAxis,before[i].axis);assert.equal(w.userData.radius,before[i].radius);for(const [o,v] of before[i].visible)assert.equal(o.visible,v);});
  }
  console.log('BMW_E92_PRIVATE_PREVIEW_OK repeated selection, no stacked wheels, exact source restoration');
  console.log('BMW_E92_REVERSIBLE_FIT_TEST_OK test scene only; camber and spin checked, no live visual certification');
 }
 const style=Object.keys(BMW_WHEEL_PREVIEWS).find(k=>BMW_WHEEL_PREVIEWS[k].car===v.id);
 if(style){
  assert.equal(wheels.length,4);
  for(const axle of ['front','rear']){
   const trial=buildBMWWheelPreview(style,axle),tyre=trial.getObjectByName('BMWFactoryPreviewTyre');
   tyre.geometry.computeBoundingBox();const size=tyre.geometry.boundingBox.getSize(new T.Vector3());
   assert.ok(Math.abs(size.x-trial.userData.tyreRadius*2)<.0001);
   assert.ok(Math.abs(size.z-trial.userData.tyreWidth)<.0001);
   let triangles=0;trial.traverse(o=>{if(!o.isMesh)return;assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite));triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});
   assert.ok(triangles>1000&&triangles<65000,'Wheel geometry budget');dispose(trial);
  }
  const before=wheels.map(w=>({axis:[...w.userData.spinAxis],radius:w.userData.radius,visible:new Map()}));
  wheels.forEach((w,i)=>w.traverse(o=>{if(o.isMesh)before[i].visible.set(o,o.visible);}));
  for(let cycle=0;cycle<2;cycle++){
   assert.ok(applyBMWPreview(car,style));assert.ok(applyBMWPreview(car,style,true));
   assert.ok(wheels.every(w=>w.children.filter(o=>o.name==='ScraplineCustomRim').length===1));
   assert.ok(wheels.every(w=>w.userData.spinAxis[1]===0));
   restoreE92Preview(car);
   wheels.forEach((w,i)=>{assert.ok(!w.getObjectByName('ScraplineCustomRim'));assert.deepEqual(w.userData.spinAxis,before[i].axis);assert.equal(w.userData.radius,before[i].radius);for(const [o,v] of before[i].visible)assert.equal(o.visible,v);});
  }
  assertBodyPreserved(originalBody);
  console.log('BMW_WHEEL_TRIAL_RESTORE_OK '+v.id+' '+style);
 }
 assertBodyPreserved(originalBody);
 console.log('BMW_FACTORY_ASSET '+JSON.stringify(report));
 }finally{dispose(car);}
}
console.log('BMW_FACTORY_ASSET_AUDIT_OK seven actual catalogue GLBs inspected; measurements are not OEM certification');
