import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
import {rigWheels} from '../web/carDetails.js';
import {buildE92Style260M} from '../web/track-test/customs/e92Style260M.js';
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const bmws=VEHICLE_CATALOG.filter(v=>/^BMW| BMW /i.test(v.title));
assert.equal(bmws.length,7,'BMW inventory must cover all seven catalogue cars');
const rounded=v=>v.map(x=>Math.round(x*1000)/1000);
const parts={body:/bumper|body|bonnet|hood|fender|wing|skirt|spoiler/i,lights:/lamp|light|indicator|reflector/i,trim:/grill|badge|trim|mould|rubber|mirror/i,interior:/seat|dash|steering|cabin|interior|console/i,suspension:/spring|shock|suspension|caliper|brake/i};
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
 const report={id:v.id,title:v.title,asset:v.path,source:v.source,dimensions,meshCount:gltf.meshes?.length||0,materials:gltf.materials?.map(m=>m.name).filter(Boolean).slice(0,35),candidates,wheels:measurements,fitVerified:false};
 if(v.id==='bmw-m3-e92'&&wheels.length===4){
  // Temporary candidate attached only to the test scene. Preserve source
  // meshes, axis, position and radius; do not set any runtime stock default.
  // carDetails uses -Z for front, +Z for rear.
  const fronts=new Set([...wheels].sort((a,b)=>a.position.z-b.position.z).slice(0,2));
  report.e92Candidate=[];
  for(const w of wheels){
   const axle=fronts.has(w)?'front':'rear',prototype=buildE92Style260M(axle);
   const side=Math.sign(w.position.x)||1;
   prototype.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(side,0,0));
   const scale=w.getWorldScale(new T.Vector3());
   if(Math.min(scale.x,scale.y,scale.z)<=0){dispose(prototype);continue;}
   prototype.scale.set(1/scale.x,1/scale.y,1/scale.z);
   // Offset is a provisional displacement from the source centre; exact
   // mounting face and source hub offset still need physical mesh inspection.
   prototype.position.x=-side*prototype.userData.offset/scale.x;
   w.add(prototype);car.updateWorldMatrix(true,true);
   const box=new T.Box3().setFromObject(prototype);
   report.e92Candidate.push({axle,sourceHub:rounded(w.position.toArray()),candidateMin:rounded(box.min.toArray()),candidateMax:rounded(box.max.toArray()),radius:prototype.userData.tyreRadius,requiresArchAndBrakeReview:true});
   w.remove(prototype);dispose(prototype);
  }
 }
 console.log('BMW_FACTORY_ASSET '+JSON.stringify(report));
 }finally{dispose(car);}
}
console.log('BMW_FACTORY_ASSET_AUDIT_OK seven actual catalogue GLBs inspected; measurements are not OEM certification');
