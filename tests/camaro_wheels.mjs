import assert from 'node:assert/strict';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {rigWheels,groundVehicle,spinWheel,prepareFrontSteering,setFrontSteering} from '../web/carDetails.js';
import {DragRace} from '../web/race.js';
import {repairCamaroWheels} from '../web/camaroWheels.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const bytes=gunzipSync(readFileSync('game/assets/camaro_ss_1967.glb.gz'));
const triangleCount=car=>{let n=0;car.traverse(o=>{if(o.isMesh)n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});return n;};
for(const transformed of [false,true]){
 const {scene:car}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const parent=new T.Group();parent.add(car);if(transformed){parent.rotation.y=.57;parent.position.set(2,.4,-3);car.rotation.y=-.24;car.scale.setScalar(.85);}
 car.updateWorldMatrix(true,true);const triangles=triangleCount(car),before=new T.Box3().setFromObject(car,true);
 assert.equal(repairCamaroWheels(car),true);assert.equal(repairCamaroWheels(car),false);
 car.updateWorldMatrix(true,true);const repaired=new T.Box3().setFromObject(car,true);
 assert.ok(before.min.distanceTo(repaired.min)<1e-5&&before.max.distanceTo(repaired.max)<1e-5,'repair changes original model geometry');
 assert.equal(triangleCount(car),triangles,'wheel repair loses or duplicates triangles');
 rigWheels(car);groundVehicle(car,.006);car.updateWorldMatrix(true,true);
 const wheels=[];car.traverse(o=>{if(o.name.startsWith('WheelSpin_'))wheels.push(o);});assert.equal(wheels.length,4);
 const staticParts=[];car.traverse(o=>{if(o.userData.stationaryWheelDetail)staticParts.push({mesh:o,matrix:o.matrixWorld.clone()});});assert.ok(staticParts.length>0);
 const root=car.getObjectByName('ScraplinePreparedVehicle');
 for(const w of wheels){
  assert.ok(w.userData.radius>.27&&w.userData.radius<.37,'wheel radius includes chassis parts');
  const tyre=w.getObjectByProperty('isMesh',true);assert.ok(tyre);
  const materialNames=[];w.traverse(o=>{if(o.isMesh)materialNames.push(o.material.name);});
  assert.ok(materialNames.includes('TyreRubber')&&materialNames.includes('MachinedAlloy'),'missing tyre or actual rim');
  const hub=w.getWorldPosition(new T.Vector3()),axis=new T.Vector3(1,0,0).transformDirection(root.matrixWorld);
  let low=Infinity,high=-Infinity;
  for(let i=0;i<96;i++){
   spinWheel(w,0,Math.PI/24);car.updateWorldMatrix(true,true);
   assert.ok(w.getWorldPosition(new T.Vector3()).distanceTo(hub)<1e-8,'wheel hub orbits car');
   assert.ok(Math.abs(new T.Vector3().fromArray(w.userData.spinAxis).transformDirection(w.matrixWorld).dot(axis))>1-1e-9,'wheel face wobbles');
   const y=new T.Box3().setFromObject(w,true).min.y;low=Math.min(low,y);high=Math.max(high,y);
  }
  assert.ok(high-low<.045,'body or suspension parts rotate with tyre');
 }
 for(const {mesh,matrix} of staticParts)assert.ok(mesh.matrixWorld.elements.every((v,i)=>Math.abs(v-matrix.elements[i])<1e-8),'chassis chrome spins with wheel');
 const left=wheels.filter(w=>w.position.x<0).sort((a,b)=>a.position.z-b.position.z),right=wheels.filter(w=>w.position.x>0).sort((a,b)=>a.position.z-b.position.z);
 for(let i=0;i<2;i++){assert.ok(Math.abs(left[i].position.z-right[i].position.z)<.01,'left rear wheel at wrong axle');assert.ok(Math.abs(left[i].position.x)>.5);}
 const clone=car.clone(true);rigWheels(clone);assert.equal(triangleCount(clone),triangles);assert.ok(clone.getObjectByName('WheelSpin_3'));
 const race=Object.create(DragRace.prototype);race.track=new T.Group();
 const racer=race.cloneCar(car,-2.85),fronts=racer.frontSteeringPivots;
 assert.deepEqual(fronts.map(f=>f.pivot.children[0].name).sort(),['WheelSpin_0','WheelSpin_2'],'race steers rear wheels');
 const points=race.findWheels(racer).map(w=>w.getWorldPosition(new T.Vector3()));setFrontSteering(racer,.2);
 racer.updateWorldMatrix(true,true);race.findWheels(racer).forEach((w,i)=>assert.ok(w.getWorldPosition(new T.Vector3()).distanceTo(points[i])<1e-7,'steering moves hub'));

}
console.log('CAMARO_WHEELS_OK original GLB, restored rear tyre/rim, corrected four hubs, stationary chassis, preserved triangles/materials, four rotations, transformed car, steering and race clone');
