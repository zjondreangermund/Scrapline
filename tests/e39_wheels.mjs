import assert from 'node:assert/strict';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {rigWheels,spinWheel,groundVehicle,prepareFrontSteering,setFrontSteering,burnoutCountersteer} from '../web/carDetails.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const bytes=gunzipSync(readFileSync('game/assets/bmw_e39.glb.gz'));
for(const transformed of [false,true]){
 const {scene:car}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const parent=new THREE.Group();parent.add(car);if(transformed){parent.rotation.y=.63;parent.position.set(3,.5,-2);car.scale.setScalar(.83);car.rotation.y=-.27;}
 car.updateWorldMatrix(true,true);const hubs=[];for(let i=0;i<4;i++)hubs.push(car.getObjectByName('Tire'+i).getWorldPosition(new THREE.Vector3()));
 rigWheels(car);car.updateWorldMatrix(true,true);for(let i=0;i<4;i++)assert.ok(car.getObjectByName('Tire'+i).getWorldPosition(new THREE.Vector3()).distanceTo(hubs[i])<1e-8,'rigging changed fitment');groundVehicle(car,.006);const wheels=[];car.traverse(o=>{if(o.name.startsWith('WheelSpin_'))wheels.push(o);});assert.equal(wheels.length,4);
 const expected=new THREE.Vector3(1,0,0).transformDirection(car.matrixWorld);
 for(const wheel of wheels){
  const rim=wheel.children[0].children.find(o=>/MachinedAlloy/.test(o.name));assert.ok(rim,'real E39 rim missing');
  const axle=new THREE.Vector3(1,0,0).transformDirection(rim.matrixWorld),hub=wheel.getWorldPosition(new THREE.Vector3());assert.ok(Math.abs(axle.dot(expected))>1-1e-10);
  const centre=new THREE.Box3().setFromObject(rim,true).getCenter(new THREE.Vector3());
  for(let i=0;i<128;i++){
   spinWheel(wheel,wheel.userData.radius*Math.PI/32);car.updateWorldMatrix(true,true);
   const faceAxis=new THREE.Vector3(1,0,0).transformDirection(rim.matrixWorld);assert.ok(Math.abs(faceAxis.dot(axle))>1-1e-10,'rim face tilts during spin');
   assert.ok(wheel.getWorldPosition(new THREE.Vector3()).distanceTo(hub)<1e-8,'hub moves');
   const current=new THREE.Box3().setFromObject(rim,true).getCenter(new THREE.Vector3());assert.ok(current.distanceTo(centre)<.0005,'rim centre orbits hub');
  }
 }
 // Real model, both directions: front hubs stay fixed and wheel spin remains
 // perpendicular to the steered wheel face. Rear wheel pose is untouched.
 const steeringCar=new THREE.Group();parent.add(steeringCar);steeringCar.attach(car);steeringCar.updateWorldMatrix(true,true);
 const front=prepareFrontSteering(steeringCar,wheels);assert.equal(front.length,2);
 const points=wheels.map(w=>w.getWorldPosition(new THREE.Vector3())),rear=wheels.filter(w=>!front.some(s=>s.pivot===w.parent));
 const rearPose=rear.map(w=>w.getWorldQuaternion(new THREE.Quaternion()));
 for(const yaw of [.22,-.22,0]){const angle=burnoutCountersteer(yaw);assert.ok(yaw===0?angle===0:angle*yaw<0);setFrontSteering(steeringCar,angle);steeringCar.updateWorldMatrix(true,true);
  for(const [i,w] of wheels.entries())assert.ok(w.getWorldPosition(new THREE.Vector3()).distanceTo(points[i])<1e-7);
  for(const [i,w] of rear.entries())assert.ok(w.getWorldQuaternion(new THREE.Quaternion()).angleTo(rearPose[i])<1e-6);
  for(const {pivot} of front){const w=pivot.children[0],axis=new THREE.Vector3().fromArray(w.userData.spinAxis).transformDirection(w.matrixWorld);for(let i=0;i<32;i++){spinWheel(w,0,Math.PI/16);steeringCar.updateWorldMatrix(true,true);assert.ok(Math.abs(new THREE.Vector3().fromArray(w.userData.spinAxis).transformDirection(w.matrixWorld).dot(axis))>1-1e-8);}}
 }
 const clone=car.clone(true);rigWheels(clone);let count=0;clone.traverse(o=>{if(o.name.startsWith('WheelSpin_')){count++;assert.ok(new THREE.Vector3().fromArray(o.userData.spinAxis).distanceTo(new THREE.Vector3(1,0,0))<1e-10);}});assert.equal(count,4,'race clone lost rig');
}
console.log('E39_WHEELS_OK real GLB, four fixed axle planes, stable rim/hub centres, two revolutions, transformed car and race clone');
