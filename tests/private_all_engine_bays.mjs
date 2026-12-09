import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {readdir,copyFile,mkdtemp,mkdir,rm} from 'node:fs/promises';import {gunzipSync} from 'node:zlib';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';import {STOCK_ENGINES} from '../web/track-test/customs/stockEngineCatalog.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
await mkdir('builds',{recursive:true});const dir=await mkdtemp(resolve('builds/all-engine-bays-'));for(const from of ['web','web/track-test/customs'])for(const name of await readdir(from))if(name.endsWith('.js'))await copyFile(from+'/'+name,dir+'/'+name);
const dispose=car=>{const gs=new Set(),ms=new Set();car.traverse(o=>{if(o.isMesh){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());};
try{
 const api=await import(pathToFileURL(dir+'/engineModels.js'));const {createStockEngine}=await import(pathToFileURL(dir+'/stockEngineGeometry.js'));assert.equal(Object.keys(STOCK_ENGINES).length,VEHICLE_CATALOG.length);let count=0,generated=0,extracted=0;
 // A low bonnet must constrain the whole installed engine even under a rotated,
 // translated and scaled car root. Do not use world AABB height as the limit.
 const fixture=new T.Group();fixture.userData.vehicleId='bmw-e36';
 const paint=new T.MeshStandardMaterial({name:'BodyPaint'});
 const chassis=new T.Mesh(new T.BoxGeometry(1.8,.10,4.4),new T.MeshStandardMaterial());chassis.position.y=.05;fixture.add(chassis);
 const lid=new T.Mesh(new T.BoxGeometry(1.5,.04,1.6),paint);lid.name='Bonnet';lid.position.set(0,.67,1.18);fixture.add(lid);
 const cabin=new T.Mesh(new T.BoxGeometry(1.3,1.25,1.6),paint);cabin.position.set(0,.725,-.55);fixture.add(cabin);
 fixture.rotation.y=.47;fixture.position.set(2,.1,-3);fixture.scale.setScalar(1.1);fixture.updateWorldMatrix(true,true);
 const {vehicleEngineFrame,engineBayClearance}=await import(pathToFileURL(dir+'/vehicleEngineBays.js'));
 const frame=vehicleEngineFrame(fixture),limit=engineBayClearance(fixture,frame);
 assert.ok(limit.size.y>0);assert.ok(frame.point.y+(limit.centerY+limit.size.y/2)/frame.scale.y<.67,'Measured clearance must stay below the low bonnet');
 assert.ok(api.applyEngineModel(fixture,{}));
 const fitted=fixture.getObjectByName('EngineBayMount').children[0];fixture.updateWorldMatrix(true,true);
 const inverse=fixture.matrixWorld.clone().invert(),local=new T.Box3();
 fitted.traverse(o=>{if(o.isMesh&&o.visible){o.geometry.computeBoundingBox();local.union(o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld)));}});
 assert.ok(local.max.y<.67,'Fitted stock engine cannot protrude above the bonnet');dispose(fixture);
 for(const entry of VEHICLE_CATALOG){
  const spec=STOCK_ENGINES[entry.id];assert.ok(spec,entry.id);const bytes=gunzipSync(readFileSync(entry.path.slice(1)+'.gz')),car=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;car.userData.vehicleId=entry.id;
  const b=new T.Box3().setFromObject(car),s=b.getSize(new T.Vector3());car.scale.multiplyScalar(entry.length/Math.max(s.x,s.z));car.rotation.y=.27;car.position.set(.3,.06,-.2);car.updateWorldMatrix(true,true);
  const sources=[];car.traverse(o=>{if(o.isMesh)sources.push({o,triangles:(o.geometry.index?.count||o.geometry.attributes.position.count)/3});});
  assert.ok(api.supportsEngineBay(car),entry.id);assert.ok(api.applyEngineModel(car,{}),entry.id);const mount=car.getObjectByName('EngineBayMount'),stock=mount.children[0],box=new T.Box3().setFromObject(stock);assert.equal(mount.children.length,1);assert.ok(Number.isFinite(box.getSize(new T.Vector3()).length()));
  if(stock.userData.generatedStock){generated++;assert.equal(stock.userData.layout,spec.layout);assert.ok(stock.children.length>=15&&stock.children.length<75,entry.id);}
  const storage=car.getObjectByName('EngineStorage');for(const source of sources){const moved=[];storage.traverse(o=>{if(o.userData.sourceMesh===source.o.name)moved.push(o);});if(moved.length){extracted++;assert.equal((source.o.geometry.index?.count||0)/3+moved.reduce((n,o)=>n+o.geometry.index.count/3,0),source.triangles,'No triangles deleted while separating engine islands');}}
  const visibility=sources.map(s=>s.o.visible);api.setEngineAccessView(car,true);api.setEngineAccessView(car,false);assert.deepEqual(sources.map(s=>s.o.visible),visibility,'Temporary access restores body visibility');
  for(let cycle=0;cycle<2;cycle++){
   assert.ok(api.setEngineInstalled(car,false));assert.equal(mount.children.length,0);assert.equal(car.userData.engineRemoved,true);api.openEngineStand(car);assert.equal(api.engineStandMotor(car),stock);const base=stock.children.map(o=>o.position.clone());
   if(stock.userData.layout!=='authored-stock'){assert.equal(api.setEngineCutaway(car,true),true);for(let i=0;i<20;i++)api.stepEngineExplosion(car,.1);assert.ok(stock.children.some((o,i)=>o.position.distanceTo(base[i])>.1));api.setEngineCutaway(car,false);for(let i=0;i<20;i++)api.stepEngineExplosion(car,.1);assert.ok(stock.children.every((o,i)=>o.position.distanceTo(base[i])<1e-8));}
   assert.ok(api.beginEngineTransfer(car,true));for(let i=0;i<45;i++)api.stepEngineTransfer(car,.1);assert.equal(api.engineBayStatus(car).installed,true);assert.equal(mount.children.length,1);assert.equal(mount.children[0],stock);assert.ok(new T.Box3().setFromObject(stock).min.distanceTo(box.min)<1e-5);
  }
  assert.ok(api.setEngineInstalled(car,false));assert.ok(api.beginEngineTransfer(car,true));api.finishEngineTransfer(car);assert.equal(car.getObjectByName('EngineHoistCarrier'),undefined);assert.equal(mount.children.length,1);count++;dispose(car);console.log('PRIVATE_VEHICLE_ENGINE_OK',entry.id,spec.layout);
 }
 for(const [id,spec] of Object.entries(STOCK_ENGINES)){const engine=createStockEngine(spec);let tris=0;engine.traverse(o=>{if(o.isMesh){tris+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));}});assert.ok(tris<150000,id+' geometry budget '+tris);if(spec.layout==='rotary'){assert.equal(engine.userData.rotors,2);assert.ok(engine.getObjectByName('Rotor'));assert.equal(engine.getObjectByName('Piston'),undefined);}if(spec.layout==='v10')assert.equal(engine.userData.cylinders,10);dispose(engine);}
 assert.equal(api.supportsEngineBay(new T.Group()),false);console.log('PRIVATE_ALL_ENGINE_BAYS_OK',count,'actual cars;',generated,'new stock assemblies;',extracted,'separated source atlases; removal, access restoration, cutaway, hoist and repeated reinstall');
}finally{await rm(dir,{recursive:true,force:true});}
