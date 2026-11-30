import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {disposeCar} from '../web/carResources.js';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';

// Real fleet geometry: the same cleanup runs when replacing the garage car,
// rejecting a superseded download, or releasing a multiplayer opponent.
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
for(const entry of VEHICLE_CATALOG){
  const bytes=gunzipSync(readFileSync('.'+entry.path+'.gz'));
  const {scene:model}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const build={intake:'test-build'};model.userData.engineMods=build;
  let disposed=0;model.traverse(o=>{if(o.isMesh)o.geometry.addEventListener('dispose',()=>disposed++);});
  assert.doesNotThrow(()=>disposeCar(model),entry.id+' cannot be replaced');
  assert.ok(disposed>0);assert.equal(model.userData.engineMods,build,'cleanup changed engine selection');
}
// Shared GPU resources and image bitmaps are released once, even when used by
// several meshes/textures. No multiplayer `config` exists in this test scope.
let g=0,m=0,t=0,closed=0;const image={close(){closed++;}},a=new T.Texture(image),b=new T.Texture(image),geometry=new T.BoxGeometry(),material=new T.MeshStandardMaterial({map:a,normalMap:b}),group=new T.Group();
geometry.addEventListener('dispose',()=>g++);material.addEventListener('dispose',()=>m++);for(const texture of [a,b])texture.addEventListener('dispose',()=>t++);
group.add(new T.Mesh(geometry,material),new T.Mesh(geometry,material));disposeCar(group);assert.deepEqual({g,m,t,closed},{g:1,m:1,t:2,closed:1});
console.log('CAR_RESOURCES_OK all eight real vehicles, garage/stale/friend cleanup, preserved build and shared resource release');
