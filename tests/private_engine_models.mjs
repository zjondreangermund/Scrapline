import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import * as T from 'three';
import {normalizeReplica,REPLICA_CATALOG,loadEngineReplica,cloneEngineReplica} from '../web/track-test/customs/engineReplicas.js';
const root='web/track-test/customs/engine-assets/',manifest=JSON.parse(readFileSync(root+'manifest.json'));
assert.deepEqual(new Set(manifest.models.map(m=>m.id)),new Set(Object.entries(REPLICA_CATALOG).filter(([,s])=>s.modular&&s.privateFile).map(([id])=>id)));
for(const id of manifest.models.map(m=>m.id)){
 const compressed=readFileSync(root+id+'.glb.gz'),bytes=gunzipSync(compressed),report=manifest.models.find(m=>m.id===id);assert.equal(createHash('sha256').update(compressed).digest('hex'),report.sha256);assert.ok(compressed.length<550000);assert.equal(bytes.readUInt32LE(0),0x46546c67);
 const source=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');const model=normalizeReplica(source.scene,REPLICA_CATALOG[id]);assert.equal(model.userData.modularEngine,true);assert.equal(model.userData.layout,REPLICA_CATALOG[id].layout);let triangles=0;
 for(const name of (id==='mazda-13b'?['RotorHousing','RotorEndplate','Rotor','EccentricShaft','IntakePlenum','ExhaustHeader','ThrottleBody','Flywheel']:['EngineBlock','CylinderHead','ValveCover','IntakePlenum','ExhaustHeader','ThrottleBody','Piston','ConnectingRod','Crankshaft','Camshaft','HeadGasket','Flywheel']))assert.ok(model.getObjectByName(name),id+' '+name);
 model.traverse(o=>{if(o.isMesh){const p=o.geometry.attributes.position;for(const n of p.array)assert.ok(Number.isFinite(n));triangles+=(o.geometry.index?.count||p.count)/3;}});assert.equal(triangles,report.triangles);assert.ok(triangles<70000);assert.ok(model.children.length<=70);const size=new T.Box3().setFromObject(model).getSize(new T.Vector3());assert.ok(Math.abs(Math.max(size.x,size.y,size.z)-1.05)<1e-5);
 console.log('MODULAR_ENGINE_ASSET_OK',id,triangles,'triangles',model.children.length,'drawables',compressed.length,'bytes');
}
const realFetch=globalThis.fetch;
try{
 globalThis.fetch=async url=>({ok:true,headers:new Headers({'content-type':'model/gltf-binary'}),blob:async()=>new Blob([gunzipSync(readFileSync(root+new URL(url).pathname.split('/').at(-1)+'.gz'))])});
 const peers=await Promise.all(['bmw-s54','honda-k20','bmw-s65','honda-f20c'].map(async id=>{assert.equal(await loadEngineReplica(id),true);const clone=cloneEngineReplica(id);assert.ok(clone,'Concurrent peers retain their requested template');return clone.userData.layout;}));
 assert.deepEqual(peers,['inline-six','k20','v8','inline-four']);console.log('MODULAR_ENGINE_CONCURRENT_OK four overlapping peer requests, four engine architectures');
}finally{globalThis.fetch=realFetch;}
const key='m'.repeat(32);process.env.CRANK_WORLD_PREVIEW_HASH=createHash('sha256').update(key).digest('hex');const {startServer}=await import('../server.mjs'),app=await startServer({listenPort:0,hostname:'127.0.0.1',signals:false,garageDirectory:null}),origin='http://127.0.0.1:'+app.port,prefix='/track-test/'+key+'/garage/';
try{
 for(const id of manifest.models.map(m=>m.id)){const r=await fetch(origin+prefix+'engine-assets/'+id+'.glb?download=1');assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'model/gltf-binary');assert.match(r.headers.get('content-disposition'),new RegExp(id+'.glb'));assert.deepEqual(Buffer.from(await r.arrayBuffer()),gunzipSync(readFileSync(root+id+'.glb.gz')));const head=await fetch(origin+prefix+'engine-assets/'+id+'.glb',{method:'HEAD'});assert.equal(head.status,200);assert.equal((await head.arrayBuffer()).byteLength,0);}
 for(const id of manifest.models.map(m=>m.id)){const r=await fetch(origin+'/engine-assets/'+id+'.glb');assert.equal(r.status,200,id);assert.equal(r.headers.get('content-type'),'model/gltf-binary');assert.deepEqual(Buffer.from(await r.arrayBuffer()),gunzipSync(readFileSync(root+id+'.glb.gz')),id+' public and protected model must match');}
 assert.equal((await fetch(origin+'/engine-models.html')).status,200);
 assert.equal((await fetch(origin+prefix+'engine-models.html')).status,200);assert.equal((await fetch(origin+prefix+'engineReplicas.js')).status,200);
 for(const path of ['/track-test/customs/engine-assets/bmw-s54.glb.gz','/track-test/customs/engine-models.html','/track-test/'+'n'.repeat(32)+'/garage/engine-assets/bmw-s54.glb',prefix+'engine-assets/missing.glb',prefix+'engine-assets/%2e%2e%2fapp.js']){const r=await fetch(origin+path);assert.equal(r.status,404,path);}
 assert.equal(await(await fetch(origin+'/engineReplicas.js')).text(),readFileSync('web/engineReplicas.js','utf8'));console.log('PRIVATE_ENGINE_MODEL_HTTP_OK protected assets/viewer, gzip/download/HEAD, denied traversal and unchanged public module');
}finally{await app.gameServer.gracefullyShutdown(false);}
