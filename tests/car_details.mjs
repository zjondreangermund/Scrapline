import assert from 'node:assert/strict';
import * as THREE from 'three';
import {rigWheels,spinWheel} from '../web/carDetails.js';
import {installWindowSeals,windowContours} from '../web/windowSeals.js';
import {dryInlineFourWave} from '../web/engineWave.js';
import {readFileSync} from 'node:fs';
const car=new THREE.Group();car.position.set(-.1,.3,.2);car.rotation.y=.4;car.scale.setScalar(.85);
const body=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.2,4),new THREE.MeshStandardMaterial({name:'BodyPaint',color:'white'}));
body.position.y=.8;car.add(body);
const tyre=new THREE.Group();tyre.name='Tire';tyre.position.set(2,0,0);tyre.rotation.set(.08,.28,.04);car.add(tyre);
const mesh=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,.18,48),new THREE.MeshStandardMaterial());
mesh.rotation.z=Math.PI/2;mesh.position.set(-1,.4,-1);tyre.add(mesh);car.updateWorldMatrix(true,true);
const centre=mesh.getWorldPosition(new THREE.Vector3()),axle=new THREE.Vector3(0,1,0).applyQuaternion(mesh.getWorldQuaternion(new THREE.Quaternion()));
const before=new THREE.Box3().setFromObject(mesh);rigWheels(car);car.updateWorldMatrix(true,true);
assert.ok(centre.distanceTo(mesh.getWorldPosition(new THREE.Vector3()))<1e-7,'Rigging moved the wheel');
assert.ok(before.min.distanceTo(new THREE.Box3().setFromObject(mesh).min)<1e-6,'Rigging changed fitment');
const pivot=car.getObjectByName('WheelSpin_0');assert.ok(pivot);
for(let i=0;i<64;i++){
  spinWheel(pivot,pivot.userData.radius*Math.PI/32);car.updateWorldMatrix(true,true);
  assert.ok(centre.distanceTo(mesh.getWorldPosition(new THREE.Vector3()))<1e-6,'Wheel centre wobbles while spinning');
  const current=new THREE.Vector3(0,1,0).applyQuaternion(mesh.getWorldQuaternion(new THREE.Quaternion()));
  assert.ok(Math.abs(current.dot(axle))>.99999,'Wheel axle wobbles while spinning');
}
const clone=car.clone(true);assert.ok(clone.getObjectByName('WheelSpin_0').userData.spinAxis,'Race clone lost rig metadata');
const pane=new THREE.Mesh(new THREE.PlaneGeometry(.8,.45),new THREE.MeshStandardMaterial({name:'WindowGlass'}));
pane.position.set(0,1.25,1);car.add(pane);car.updateWorldMatrix(true,true);
assert.equal(windowContours(pane).length,1);
installWindowSeals(car);assert.equal(body.material.color.getHexString(),'ffffff','Trim recoloured body paint');
const trim=car.getObjectByName('ScraplineWindowSeals');assert.equal(trim.children.length,1);
assert.ok(trim.children.every(o=>o.material.color.getHexString()==='010102'));
assert.equal(car.getObjectByName('BlackBumperStrip'),undefined);assert.equal(car.getObjectByName('BlackDoorMoulding'),undefined);
rigWheels(car);installWindowSeals(car);assert.equal(car.children.filter(o=>o.name==='ScraplineWheelRig').length,1);
const wave=dryInlineFourWave(48000);assert.ok(wave.length>20000);
assert.ok(wave.every(Number.isFinite));assert.ok(Math.max(...wave)<.66&&Math.min(...wave)>-.66,'Engine signal clips');
let energy=0,mean=0;for(const x of wave){energy+=x*x;mean+=x;}
assert.ok(Math.sqrt(energy/wave.length)>.1);assert.ok(Math.abs(mean/wave.length)<.01,'Engine waveform has DC offset');
assert.ok(Math.abs(wave[0]-wave.at(-1))<.05,'Engine loop boundary clicks');
console.log('SCRAPLINE_CAR_DETAILS_OK: centred/tilted axle, full rotation, clone, trim and dry engine signal');
// Exercise the shipped GLB too: its tyre/spoke parts are flat sibling nodes.
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const bytes=readFileSync('game/assets/scrapline_hatch.glb');
const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const model=gltf.scene;const bounds=new THREE.Box3().setFromObject(model),dimensions=bounds.getSize(new THREE.Vector3());
model.scale.multiplyScalar(4.15/Math.max(dimensions.x,dimensions.z));model.updateWorldMatrix(true,true);
rigWheels(model);let actualWheels=0;model.traverse(o=>{if(o.name.startsWith('WheelSpin_')){actualWheels++;assert.ok(o.children.length>2,'Included rim/tread detached from tyre');}});
assert.equal(actualWheels,4,'Included car must have four centred wheel assemblies');
installWindowSeals(model);assert.ok(model.getObjectByName('ScraplineWindowSeals').children.length>=4,'Included window contours missing');
console.log('SCRAPLINE_INCLUDED_WHEELS_OK: four wheel assemblies with spokes/tread');
