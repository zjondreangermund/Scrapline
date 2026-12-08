import {readdir,copyFile,mkdtemp,mkdir,rm} from 'node:fs/promises';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
import {tunePreparedFinish} from '../web/materialFinish.js';
import {rigWheels} from '../web/carDetails.js';
import {applyBMWPreview,restoreE92Preview} from '../web/track-test/customs/e92Style260M.js';
import {worldSelection} from '../multiplayer/PrivateWorldRoom.js';
import {selection} from '../multiplayer/RaceSimulation.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
async function load(id){const v=VEHICLE_CATALOG.find(v=>v.id===id),b=gunzipSync(readFileSync(v.path.slice(1)+'.gz')),car=(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;Object.assign(car.userData,car.getObjectByName('ScraplinePreparedVehicle').userData);car.updateWorldMatrix(true,true);return car;}
await mkdir('builds',{recursive:true});const dir=await mkdtemp(resolve('builds/bmw-surface-modules-'));for(const from of ['web','web/track-test/customs'])for(const name of await readdir(from))if(name.endsWith('.js'))await copyFile(from+'/'+name,dir+'/'+name);
try{
const {applyBMWFactorySurfaces,restoreBMWFactorySurfaces}=await import(pathToFileURL(dir+'/bmwFactorySurfaces.js')),{createVehicleExploder}=await import(pathToFileURL(dir+'/vehicleExplode.js'));
const e30=await load('bmw-m3-e30'),sources=new Map();e30.traverse(o=>{if(o.isMesh)sources.set(o,{geometry:o.geometry,positions:o.geometry.attributes.position.array.slice(),material:o.material});});
for(let cycle=0;cycle<3;cycle++){
 assert.ok(applyBMWFactorySurfaces(e30,{}));const root=e30.getObjectByName('BMWFactorySurfaceParts');assert.equal(root.children.length,2);
 for(const lamp of root.children){const mesh=lamp.children[0];assert.equal(mesh.geometry.index.count,442*3);assert.ok(mesh.geometry.boundingBox.max.z< -2);assert.ok(mesh.geometry.boundingBox.getSize(new T.Vector3()).x<.5);const data=mesh.material.map.image.data,redAt=x=>data[(32*512+x)*4],greenAt=x=>data[(32*512+x)*4+1];assert.ok(greenAt(20)>greenAt(250),'White inner reverse strip');assert.ok(redAt(250)>greenAt(250)*3,'Red middle lens');assert.ok(greenAt(480)>greenAt(250)*2,'Amber outer indicator');assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));}
 const exploder=await createVehicleExploder(e30);assert.equal(exploder.records.filter(r=>r.key==='tails').length,2);exploder.set(true);exploder.update(1);assert.ok(root.children.every(l=>l.position.z<0));exploder.restore();assert.ok(root.children.every(l=>l.position.length()===0));
 assert.ok(applyBMWFactorySurfaces(e30,{tails:'smoke'}));assert.equal(root.children.length,2);assert.ok(applyBMWFactorySurfaces(e30,{tails:'imported'}));assert.equal(root.children.length,0);
 for(const [o,s]of sources){assert.equal(o.geometry,s.geometry,'Imported mode restores exact source geometry');assert.deepEqual(o.geometry.attributes.position.array,s.positions);assert.equal(o.material,s.material);}
}
assert.equal(worldSelection({car:'bmw-m3-e30',modular:{tails:'imported'}}).modular.tails,'imported');assert.equal(selection({car:'bmw-m3-e30',modular:{tails:'imported'}}).modular.tails,'original');
const e92=await load('bmw-m3-e92'),subpanels=[];tunePreparedFinish(e92);e92.traverse(o=>{if(['Bonnet_e92_paint001','ScraplinePreparedVehicle_e92_paint001'].includes(o.name))subpanels.push({mesh:o,geometry:o.geometry,material:o.material});});assert.equal(subpanels.length,2);const bodyMaterial=e92.getObjectByName('ScraplinePreparedVehicle_BodyPaint').material;assert.equal(bodyMaterial.vertexColors,true,'Source contains the baked colour mask');
for(const paint of ['#dfded8','#315785']){assert.ok(applyBMWFactorySurfaces(e92,{},paint));assert.equal(bodyMaterial.vertexColors,false);for(const s of subpanels){assert.equal(s.mesh.geometry,s.geometry);assert.equal(s.mesh.material.color.getHexString(),paint.slice(1));assert.equal(s.mesh.material.vertexColors,false);}assert.ok(applyBMWFactorySurfaces(e92,{mouldings:'paint'},paint));assert.equal(bodyMaterial.vertexColors,true);for(const s of subpanels)assert.equal(s.mesh.material,s.material);}
for(const [car,style,frontWidth,rearWidth]of [[e92,'e92-260m-preview',.245,.265],[await load('bmw-m4-f82'),'f82-513m-preview',.255,.275],[await load('bmw-z4-35is'),'z4-style295-preview',.225,.255]]){
 rigWheels(car);assert.ok(applyBMWPreview(car,style));car.traverse(o=>{if(o.name.startsWith('WheelSpin_')){const wheel=o.getObjectByName('ScraplineCustomRim');assert.equal(wheel.userData.axle,o.position.z>0?'front':'rear','Prepared headlamp and bonnet geometry faces +Z');assert.equal(wheel.userData.tyreWidth,o.position.z>0?frontWidth:rearWidth);}});restoreE92Preview(car);
}
assert.equal(worldSelection({car:'bmw-m3-e92',modular:{mouldings:'paint'}}).modular.mouldings,'paint');assert.equal(selection({car:'bmw-m3-e92',modular:{mouldings:'paint'}}).modular.mouldings,undefined);
restoreBMWFactorySurfaces(e30);assert.ok(!e30.getObjectByName('BMWFactorySurfaceParts'));for(const [o,s]of sources)assert.equal(o.geometry,s.geometry);restoreBMWFactorySurfaces(e92);assert.equal(bodyMaterial.vertexColors,true);for(const s of subpanels)assert.equal(s.mesh.material,s.material);
console.log('PRIVATE_BMW_SURFACES_OK E30 curved production-pattern rear lenses, reversible import, two separated light assemblies, untouched front/body; E92 matching subpanel paint and imported finish; correct front/rear wheel widths and public isolation');
}finally{await rm(dir,{recursive:true,force:true});}
process.exit();
