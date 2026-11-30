import assert from 'node:assert/strict';
import * as THREE from 'three';
import { batchStaticScenery } from '../web/staticBatching.js';
import { DragRace } from '../web/race.js';
const root=new THREE.Group();root.position.set(3,1,-8);
const material=new THREE.MeshStandardMaterial();
for(let i=0;i<12;i++){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(1,2,3),material);
  mesh.position.set(i,0,-i*7);mesh.rotation.y=i*.12;root.add(mesh);
}
const before=new THREE.Box3().setFromObject(root);
assert.equal(batchStaticScenery(root),11);assert.equal(root.children.length,1);
const after=new THREE.Box3().setFromObject(root);
assert.ok(before.min.distanceTo(after.min)<1e-5&&before.max.distanceTo(after.max)<1e-5,'Batching moved scenery');
assert.equal(root.children[0].material,material,'Batching broke material updates');
const glass=new THREE.Mesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({transparent:true}));
root.add(glass);batchStaticScenery(root);assert.equal(glass.parent,root,'Transparent layers must stay separate');
// Generated sign/asphalt canvases are irrelevant to scene bounds and draw calls.
const context=new Proxy({}, {get:()=>()=>{}});
globalThis.document={createElement(){return {width:256,height:256,getContext(){return context}}}};
const race=Object.create(DragRace.prototype);race.track=new THREE.Group();race.makeTrack();
let drawCalls=0;race.track.traverse(o=>{if(o.isMesh)drawCalls++;});
assert.ok(drawCalls<150,`Static strip has too many drawable meshes: ${drawCalls}`);
const bounds=new THREE.Box3().setFromObject(race.track);
assert.ok(bounds.min.z<-500,'The full-size quarter-mile runs out of road');
assert.equal(race.treeBulbs.length,3);
// Check actual triangles in both lanes, not broad bounds of merged batches.
race.track.updateWorldMatrix(true,true);
const ray=new THREE.Raycaster();
for(const x of [-2.8,0,2.8])for(let z=0;z>=-400;z-=4){
  if(Math.abs(z-(4-402.336))<2)continue; // finish gantry is intentionally overhead
  ray.set(new THREE.Vector3(x,20,z),new THREE.Vector3(0,-1,0));ray.far=19.8;
  assert.equal(ray.intersectObject(race.track,true).length,0,`Road blocked at ${x},${z}`);
}
console.log('SCRAPLINE_BATCHING_OK: full strip static drawables',drawCalls);
