import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {BIKES,bikeProfile} from '../web/track-test/world-bike-catalog.js';
import {PRIVATE_CARS} from '../web/track-test/world-private-catalog.js';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
import {worldSelection} from '../multiplayer/PrivateWorldRoom.js';
import {selection} from '../multiplayer/RaceSimulation.js';
import {startServer} from '../server.mjs';
const next=['bmw-s1000rr','ninja-zx6r','ninja-zx10r-2008','ninja-h2'],entries=[...next.map(id=>BIKES.find(b=>b.id===id)),...PRIVATE_CARS],provenance=JSON.parse(readFileSync('web/track-test/motorcycles/provenance.json'));
assert.equal(BIKES.length,10);assert.equal(VEHICLE_CATALOG.length,43);
for(const e of entries){assert.equal(worldSelection({car:e.id}).car,e.id);assert.throws(()=>selection({car:e.id}),/supported/);assert.throws(()=>worldSelection({car:e.id},()=>false),/not deployed/);const bytes=readFileSync('web/track-test/motorcycles/'+e.file+'.gz'),entry=provenance.find(p=>p.id===e.file.slice(0,-4)),glb=gunzipSync(bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.hostedSha256);const doc=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));assert.ok(doc.meshes.length>10);assert.equal(doc.asset.extras.license,entry.license);assert.ok(bytes.length<entry.originalBytes*.4);for(const [i,size] of entry.imageDimensions.entries())assert.deepEqual(size,entry.originalImageDimensions[i].map(v=>Math.min(v,2048)));}
const audio=JSON.parse(readFileSync('web/track-test/motorcycles/world-audio-provenance.json'));
for(const id of ['gsxr750','r1-race','banshee350',...next]){const p=bikeProfile(BIKES.find(b=>b.id===id)).audio;assert.equal(p.recordingStatus,id==='ninja-zx6r'?'recorded-family':id==='bmw-s1000rr'?'recorded-related':'generated-preview');for(const d of p.layers||[p.steady]){const bytes=readFileSync('web/track-test/'+d.url.slice(2)),a=audio.find(a=>a.file===d.url.split('/').at(-1));assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha256);let peak=0,energy=0;for(let i=44;i<bytes.length;i+=2){const v=bytes.readInt16LE(i)/32768;peak=Math.max(peak,Math.abs(v));energy+=v*v;}assert.ok(peak<.9&&energy>1);}}
assert.deepEqual(audio.find(a=>a.file==='r1-crossplane-preview.wav').firingsPerTwoRevolutions,[0,.375,.625,.75]);
assert.deepEqual(audio.find(a=>a.file==='banshee-two-stroke-preview.wav').firingsPerTwoRevolutions,[0,.25,.5,.75]);
const key='a'.repeat(32);process.env.CRANK_WORLD_PREVIEW_HASH=createHash('sha256').update(key).digest('hex');const app=await startServer({listenPort:0,hostname:'127.0.0.1',signals:false,garageDirectory:null}),base='http://127.0.0.1:'+app.port;
try{for(const file of [...entries.map(e=>'motorcycles/'+e.file),'world-vehicles.js','world-private-catalog.js','world-private-cars.js',...audio.filter(a=>/layout-preview|crossplane-preview|supercharged-preview|zx6r-/.test(a.file)).map(a=>'motorcycles/'+a.file)]){assert.equal((await fetch(base+'/track-test/'+key+'/'+file,{method:'HEAD'})).status,200,file);assert.equal((await fetch(base+'/track-test/'+file,{method:'HEAD'})).status,404,file);assert.equal((await fetch(base+'/track-test/'+'b'.repeat(32)+'/'+file,{method:'HEAD'})).status,404,file);}}finally{await app.gameServer.gracefullyShutdown(false);}
console.log('PRIVATE_WORLD_NEXT_OK five optimized original assets, licences, ten bikes, public exclusion, protected model/audio/module routes and distinct honestly labelled voices');
