import assert from 'node:assert/strict';
import * as THREE from 'three';
import {groundVehicle} from '../web/carDetails.js';
import {launchLampState} from '../web/launchLights.js';
import {buildStripBuildings,enhanceMaterials} from '../web/world.js';
const parent=new THREE.Group();parent.position.y=5;parent.scale.setScalar(1.2);
const car=new THREE.Group();parent.add(car);
const body=new THREE.Mesh(new THREE.BoxGeometry(1.6,.8,4),new THREE.MeshStandardMaterial({name:'BodyPaint'}));body.position.y=.8;car.add(body);
const exhaust=new THREE.Mesh(new THREE.BoxGeometry(.1,.1,.4));exhaust.position.y=-.4;car.add(exhaust);
for(let i=0;i<4;i++){
 const wheel=new THREE.Group();wheel.name='WheelSpin_'+i;
 const tyre=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.18,32));tyre.rotation.z=Math.PI/2;wheel.add(tyre);
 wheel.position.set(i%2?-.75:.75,.25,i<2?-1.2:1.2);car.add(wheel);
}
groundVehicle(car,.06);car.updateWorldMatrix(true,true);
let bottom=Infinity;car.traverse(o=>{if(o.name.startsWith('WheelSpin_'))bottom=Math.min(bottom,new THREE.Box3().setFromObject(o).min.y);});
assert.ok(Math.abs(bottom-.06)<1e-6,'Tyre contact must match raised road, not exhaust/body bounds');
assert.equal(launchLampState(3.2,'countdown'),'yellow1');assert.equal(launchLampState(1,'countdown'),'ready');
assert.equal(launchLampState(0,'running'),'green');assert.equal(launchLampState(0,'complete'),'off');
const seal=new THREE.Mesh(new THREE.BoxGeometry(.02,.5,1),body.material);seal.name='WindowSeal';car.add(seal);
enhanceMaterials(car);assert.equal(seal.material.color.getHexString(),'010102');assert.equal(seal.material.transparent,false);assert.notEqual(seal.material,body.material,'Shared paint material blackened the whole car');assert.ok(body.material.isMeshPhysicalMaterial);assert.equal(body.material.clearcoat,.32);
assert.ok(body.material.roughness>=.3&&body.material.clearcoatRoughness>=.2,'Paint still has mirror-like highlights');
const track=new THREE.Group();const buildings=buildStripBuildings(track);
let roofs=0,awnings=0,doors=0;buildings.traverse(o=>{if(o.name==='PitchedWarehouseRoof')roofs++;if(o.name==='ShopAwning')awnings++;if(o.name==='RecessedRollerDoor')doors++;});
assert.equal(roofs,20);assert.equal(awnings,40);assert.equal(doors,40);
console.log('SCRAPLINE_RACE_VISUALS_OK: transformed tyre contact, traffic-light timing, glossy paint and detailed building geometry');
