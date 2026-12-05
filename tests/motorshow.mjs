import assert from 'node:assert/strict';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';
import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {startServer} from '../server.mjs';
// Import the browser data module via a data URL after replacing its absolute import.
const source=readFileSync('web/track-test/motorshowCatalog.js','utf8').replace("'/vehicleCatalog.js'",JSON.stringify(new URL('../web/vehicleCatalog.js',import.meta.url).href));
const {MOTORSHOW_CATALOG,MOTORSHOW_ADDITIONS}=await import('data:text/javascript,'+encodeURIComponent(source));
assert.equal(MOTORSHOW_ADDITIONS.length,11);assert.ok(MOTORSHOW_CATALOG.some(v=>v.kind==='Car'));assert.equal(new Set(MOTORSHOW_CATALOG.map(v=>v.id)).size,MOTORSHOW_CATALOG.length);
const provenance=JSON.parse(readFileSync('web/track-test/motorcycles/provenance.json'));
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco3d.createDecoderModule()});
for(const row of MOTORSHOW_ADDITIONS){
 const path='web/track-test/motorcycles/'+row.id+'.glb.gz',bytes=readFileSync(path),glb=gunzipSync(bytes);assert.equal(glb.readUInt32LE(0),0x46546c67);assert.equal(glb.readUInt32LE(8),glb.length);
 const doc=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString());assert.ok(doc.meshes.length);assert.ok(doc.extensionsRequired.includes('KHR_draco_mesh_compression'));assert.equal(createHash('sha256').update(bytes).digest('hex'),provenance.find(p=>p.id===row.id).hostedSha256);
 const decoded=await io.readBinary(glb);assert.equal(decoded.getRoot().listMeshes().length,doc.meshes.length);
 if(row.audio)assert.ok(existsSync(new URL(row.audio.url.replace('./','../web/track-test/'),import.meta.url)));
}
for(const id of ['suzuki_gsxr_750','yamaha_banshee_350','yamaha_yzf-r1_race'])assert.equal(MOTORSHOW_ADDITIONS.find(v=>v.id===id).audio,undefined,'Unverified bike sound must remain absent');
const key='a'.repeat(32),prior=process.env.CRANK_WORLD_PREVIEW_HASH;process.env.CRANK_WORLD_PREVIEW_HASH=createHash('sha256').update(key).digest('hex');
const server=await startServer({listenPort:0,hostname:'127.0.0.1',signals:false,garageDirectory:null});const base='http://127.0.0.1:'+server.port;
try{
 for(const file of ['motorshow.html','motorshow.js','motorshowCatalog.js',...MOTORSHOW_ADDITIONS.map(v=>'motorcycles/'+v.id+'.glb'),'motorcycles/hayabusa-recording.mp3','motorcycles/yamaha-r6-recording.mp3']){
  const r=await fetch(base+'/track-test/'+key+'/'+file,{method:'HEAD'});assert.equal(r.status,200,file);assert.equal(r.headers.get('cache-control'),'no-store');if(file.endsWith('.glb'))assert.equal(r.headers.get('content-encoding'),'gzip');
 }
 for(const file of ['motorshow.js','motorshowCatalog.js','motorcycles/suzuki_hayabusa.glb']){
  assert.equal((await fetch(base+'/track-test/'+file)).status,404);assert.equal((await fetch(base+'/track-test/'+'b'.repeat(32)+'/'+file)).status,404);
 }
 for(const file of ['build/three.module.js','examples/jsm/loaders/GLTFLoader.js','examples/jsm/libs/draco/gltf/draco_decoder.wasm'])assert.equal((await fetch(base+'/vendor/three/'+file,{method:'HEAD'})).status,200,file);
 assert.equal((await fetch(base+'/vendor/three/package.json')).status,404);
 console.log('MOTORSHOW_OK eleven hosted additions, unified cars/ATV catalogue, honest audio, protected routes, Draco assets');
}finally{await server.gameServer.gracefullyShutdown(false);if(prior===undefined)delete process.env.CRANK_WORLD_PREVIEW_HASH;else process.env.CRANK_WORLD_PREVIEW_HASH=prior;}
