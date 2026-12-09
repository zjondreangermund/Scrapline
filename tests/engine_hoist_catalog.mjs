import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {JSDOM} from 'jsdom';
import {createEngineAssembly,applyEngineModel,engineBayStatus,engineStandMotor,beginEngineTransfer,stepEngineTransfer,finishEngineTransfer,transferWaypoint,setEngineCutaway,inspectEnginePart,stepEngineExplosion,closeEngineStand} from '../web/engineModels.js';
import {ENGINE_FAMILIES,enginePartPreview} from '../web/enginePartPreview.js';
import {INTERNAL_COMPONENTS} from '../web/engineInternals3D.js';
import {ENGINE_PARTS,INTERNAL_PART_KEYS,engineMultiplier,engineSetup,internalVariant} from '../web/engineUpgrades.js';
const release=root=>{const gs=new Set(),ms=new Set();root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());};
const finite=root=>{let n=0;root.traverse(o=>{if(o.isMesh){n++;assert.ok(o.geometry?.attributes.position.array.every(Number.isFinite));}});assert.ok(n>0);return n;};
const variants=['stock','sport','race'];
for(const id of ["vw-8v","vw-vr6","honda-b16","honda-k20","toyota-2jz","vw-20t"])assert.ok(Object.hasOwn(ENGINE_FAMILIES,id),id+' legacy engine family preserved');assert.equal(Object.keys(ENGINE_FAMILIES).length,11);
assert.equal(INTERNAL_PART_KEYS.length,9);
for(const [family,spec] of Object.entries(ENGINE_FAMILIES)){
 const root=createEngineAssembly({},spec);assert.ok(finite(root)<95);
 if(spec.layout==='rotary'){assert.ok(root.children.some(o=>/^RotorHousing/.test(o.name)));assert.ok(!root.children.some(o=>/^Piston/.test(o.name)));}else for(const key of INTERNAL_PART_KEYS)assert.ok(root.children.some(o=>INTERNAL_COMPONENTS[key].test(o.name)),family+' missing '+key);
 assert.equal(root.userData.layout,spec.layout);release(root);
}
// All nine part categories have three distinct geometry variants.
for(const key of INTERNAL_PART_KEYS){
 const signatures=[];
 for(const variant of variants){const root=enginePartPreview('engine-'+key,variant,'golf-mk1',{swap:'vw-32vr6'});assert.ok(root,key);finite(root);
  assert.ok(root.children.every(o=>INTERNAL_COMPONENTS[key].test(o.name)));const signature=createHash('sha256');root.traverse(o=>{if(o.isMesh){const a=o.geometry.attributes.position.array;signature.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));}});signatures.push(signature.digest('hex'));release(root);
 }
 assert.equal(new Set(signatures).size,3,key+' variants share geometry');
}
assert.equal(engineMultiplier({}),1);assert.ok(engineMultiplier({pistons:'race',camshafts:'race'})>1);
assert.equal(engineMultiplier({internals:'race',...Object.fromEntries(INTERNAL_PART_KEYS.map(k=>[k,'race']))}),engineMultiplier({internals:'race'}));
assert.equal(internalVariant(engineSetup({internals:'race'}),'pistons'),'race');
assert.equal(engineSetup({pistons:'arbitrary'}).pistons,'stock');
const dom=new JSDOM(readFileSync('web/index.html','utf8'));for(const key of INTERNAL_PART_KEYS)assert.ok(dom.window.document.getElementById('engine-'+key));assert.ok(dom.window.document.getElementById('engine-isolate'));dom.window.close();
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const b=gunzipSync(readFileSync('game/assets/golf_mk1_black_snow.glb.gz'));
const {scene:car}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');Object.assign(car.userData,car.getObjectByName('GolfMk1BlackSnow').userData);
car.scale.setScalar(1.15);car.position.set(.2,.1,-.3);car.getObjectByName('Bonnet').rotation.x=-.9;car.updateMatrixWorld(true);
applyEngineModel(car,{});const mount=car.getObjectByName('EngineBayMount'),stock=mount.children[0],start=stock.getWorldPosition(new T.Vector3());
assert.ok(beginEngineTransfer(car,false,{}));assert.equal(mount.children.length,0);assert.equal(stock.parent.name,'EngineHoistCarrier');assert.equal(car.userData.engineRemoved,true);assert.equal(engineBayStatus(car).transferring,true);
assert.ok(start.distanceTo(stock.getWorldPosition(new T.Vector3()))<1e-5,'engine jumps at transfer start');
assert.equal(applyEngineModel(car,{swap:'vw-20t'}),false);assert.equal(beginEngineTransfer(car,true,{}),null);
let mid;for(let i=0;i<25;i++)mid=stepEngineTransfer(car,.1);assert.equal(mid.stage,'Moving engine');assert.ok(stock.getWorldPosition(new T.Vector3()).y>start.y+.3);assert.ok(car.getObjectByName('TransferChain'));
for(let i=0;i<20&&engineBayStatus(car).transferring;i++)stepEngineTransfer(car,.1);
assert.equal(engineStandMotor(car),stock);assert.equal(mount.children.length,0);assert.equal(car.getObjectByName('AnimatedEngineHoist'),undefined);
applyEngineModel(car,{swap:'vw-32vr6',pistons:'race',rods:'race'});const motor=engineStandMotor(car);assert.notEqual(motor,stock);
const originalPositions=new Map(motor.children.map(o=>[o,o.position.clone()]));
assert.ok(setEngineCutaway(car,true));assert.ok(inspectEnginePart(car,'pistons'));for(let i=0;i<10;i++)stepEngineExplosion(car,.05);
assert.ok(motor.getObjectByName('EngineBlock').visible);assert.ok(motor.getObjectByName('ValveCover').visible);
assert.ok(motor.children.filter(o=>o.visible).length>20,'whole motor must stay visible');
assert.ok(motor.children.some(o=>INTERNAL_COMPONENTS.pistons.test(o.name)&&o.position.distanceTo(originalPositions.get(o))>.2));
assert.ok(inspectEnginePart(car,'timing'));assert.equal(motor.userData.inspectedPart,'timing');assert.ok(motor.getObjectByName('EngineBlock').visible);
assert.ok(inspectEnginePart(car,null));assert.equal(motor.getObjectByName('EngineBlock').visible,true);
assert.ok(setEngineCutaway(car,false));for(let i=0;i<10;i++)stepEngineExplosion(car,.05);
for(const o of motor.children)assert.ok(o.position.distanceTo(originalPositions.get(o))<1e-6,'reassembly must restore exact transforms');
assert.ok(setEngineCutaway(car,true));assert.ok(inspectEnginePart(car,'timing'));for(let i=0;i<10;i++)stepEngineExplosion(car,.05);
assert.ok(beginEngineTransfer(car,true,{swap:'vw-32vr6',pistons:'race',rods:'race'}));assert.equal(motor.getObjectByName('EngineBlock').visible,true);assert.equal(mount.children.length,0);for(const o of motor.children)assert.ok(o.position.distanceTo(originalPositions.get(o))<1e-6,'hoist must use fully assembled motor');
for(let i=0;i<45&&engineBayStatus(car).transferring;i++)stepEngineTransfer(car,.1);
assert.equal(mount.children[0],motor);assert.equal(car.userData.engineRemoved,false);assert.equal(car.getObjectByName('EngineStand'),undefined);
assert.ok(beginEngineTransfer(car,false));stepEngineTransfer(car,.1);closeEngineStand(car);assert.equal(car.userData.engineTransfer,false);assert.equal(car.userData.engineRemoved,true);assert.equal(motor.parent.name,'EngineStorage');
assert.ok(beginEngineTransfer(car,true));assert.ok(finishEngineTransfer(car));assert.equal(mount.children[0],motor);assert.equal(car.userData.engineRemoved,false);
const a=new T.Vector3(0,1,0),z=new T.Vector3(-3,1.2,1);assert.deepEqual(transferWaypoint(a,z,2.5,0).toArray(),a.toArray());assert.deepEqual(transferWaypoint(a,z,2.5,1).toArray(),z.toArray());assert.equal(transferWaypoint(a,z,2.5,.5).y,2.5);
console.log('ENGINE_HOIST_CATALOG_OK six families, nine 3D part categories, distinct variants, exact same assembly lift and reinstall, interrupted transfer cleanup, cutaway and bounded physics');
