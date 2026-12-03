import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startServer} from '../server.mjs';
import {CloudGarageClient} from '../web/cloudGarage.js';
import {emptyLivery} from '../web/liverySchema.js';
const directory=await mkdtemp(join(tmpdir(),'crank-garage-'));let server;
try{
 server=await startServer({listenPort:0,hostname:'127.0.0.1',signals:false,garageDirectory:directory});let base='http://127.0.0.1:'+server.port;
 async function request(path,method='GET',body,cookie,headers={}){const response=await fetch(base+path,{method,headers:{...(body?{'Content-Type':'application/json','X-CRANK-Garage':'1'}:{}),...(cookie?{Cookie:cookie}:{}),...headers},body:body?JSON.stringify(body):undefined});return {status:response.status,cookie:response.headers.get('set-cookie')?.split(';')[0],data:await response.json()};}
 const a=await request('/api/garage/session','POST',{}),b=await request('/api/garage/session','POST',{});assert.equal(a.status,200);assert.notEqual(a.data.recoveryCode,b.data.recoveryCode);assert.match(a.cookie,/crank_garage=[a-f0-9]{40}/);
 assert.equal((await request('/api/garage')).status,401);
 const setup=await request('/api/garage/setup','POST',{},a.cookie);assert.equal(setup.data.setupComplete,true);const setupCookies=await fetch(base+'/api/garage/setup',{method:'POST',headers:{Cookie:a.cookie,'Content-Type':'application/json','X-CRANK-Garage':'1'},body:'{}'});const remembered=setupCookies.headers.getSetCookie().map(v=>v.split(';')[0]).join('; ');assert.equal((await request('/api/garage','GET',undefined,remembered)).data.setupComplete,true);assert.equal((await request('/api/garage','GET',undefined,a.cookie)).data.setupComplete,false,'setup belongs to the signed-in device, not every other app');

 const cloudRequest=cookie=>async(path,options={})=>{const r=await request(path,options.method||'GET',options.body,cookie);if(r.status===409)return {...r.data,conflict:true};if(r.status!==200)throw Error(r.data.error);return r.data;};
 const client=new CloudGarageClient({...a.data,request:cloudRequest(a.cookie)});
 client.setItem('scrapline-garage-preferences-golf-mk1',JSON.stringify({paintColor:'#fbc123',engineMods:{swap:'toyota-2jz'},tuning:{finalDrive:6900},garageService:{credits:1200}}));client.setItem('crank-tune-presets-v1','[{"name":"800m"}]');await client.saveLivery(emptyLivery());
 const restored=await request('/api/garage/session','POST',{code:a.data.recoveryCode});assert.equal(restored.status,200);assert.equal(restored.cookie,a.cookie);assert.equal(restored.data.profile.saves['scrapline-garage-preferences-golf-mk1'],client.getItem('scrapline-garage-preferences-golf-mk1'));assert.ok(restored.data.profile.liveries['golf-mk1']);assert.deepEqual((await request('/api/garage','GET',undefined,b.cookie)).data.profile.saves,{});
 const second=new CloudGarageClient({...restored.data,request:cloudRequest(a.cookie)});client.setItem('scrapline-best-golf-mk1','12.4');await client.flush();second.setItem('scrapline-racer-name','Cloud racer');await second.flush();assert.equal(second.getItem('scrapline-best-golf-mk1'),'12.4','conflict must preserve another device\'s independent changes');
 const before=(await request('/api/garage','GET',undefined,a.cookie)).data.profile;
 const unchanged=await request('/api/garage','PATCH',{revision:before.revision,changes:{'scrapline-racer-name':before.saves['scrapline-racer-name']},liveries:before.liveries},a.cookie);assert.equal(unchanged.data.profile.revision,before.revision);assert.equal(unchanged.data.profile.updatedAt,before.updatedAt);assert.equal((await readdir(directory)).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).length,2,'autosaves update each existing profile instead of creating more save files');

 const bad=await request('/api/garage','PATCH',{revision:before.revision,changes:{'session-token':'secret'}},a.cookie);assert.equal(bad.status,400);assert.equal((await request('/api/garage','GET',undefined,a.cookie)).data.profile.revision,before.revision);
 assert.equal((await request('/api/garage','PATCH',{revision:before.revision,changes:{}},a.cookie,{Origin:'https://other.example'})).status,403);
 assert.equal((await request('/api/garage/session','POST',{code:'../../private'})).status,400);
 const text=Buffer.from(JSON.stringify({asset:{version:'2.0'},scenes:[{nodes:[]}],scene:0})),length=(text.length+3)&~3,glb=Buffer.alloc(20+length,32);glb.writeUInt32LE(0x46546c67,0);glb.writeUInt32LE(2,4);glb.writeUInt32LE(glb.length,8);glb.writeUInt32LE(length,12);glb.writeUInt32LE(0x4e4f534a,16);text.copy(glb,20);
 const upload=await fetch(base+'/api/garage/files/volkswagen.glb',{method:'PUT',headers:{Cookie:a.cookie,'X-CRANK-Garage':'1'},body:glb});assert.equal(upload.status,200);assert.ok((await upload.json()).files['volkswagen.glb']);
 assert.equal((await request('/api/garage/files','GET',undefined,b.cookie)).data.files['volkswagen.glb'],undefined);assert.equal((await fetch(base+'/api/garage/files/volkswagen.glb',{headers:{Cookie:b.cookie}})).status,404);
 const downloaded=await fetch(base+'/api/garage/files/volkswagen.glb',{headers:{Cookie:a.cookie}});assert.deepEqual(Buffer.from(await downloaded.arrayBuffer()),glb);
 // Disk-backed saves must survive a full server restart.
 await server.gameServer.gracefullyShutdown(false);server=await startServer({listenPort:0,hostname:'127.0.0.1',signals:false,garageDirectory:directory});base='http://127.0.0.1:'+server.port;
 const restart=await request('/api/garage','GET',undefined,a.cookie);assert.equal(restart.data.profile.saves['scrapline-racer-name'],'Cloud racer');assert.equal(restart.data.profile.saves['scrapline-best-golf-mk1'],'12.4');assert.equal((await fetch(base+'/api/garage/files/volkswagen.glb',{headers:{Cookie:a.cookie}})).status,200);
 // Failed writes stay queued in memory and succeed without losing newer changes.
 let offline=true;const retry=new CloudGarageClient({...restart.data,request:async(...args)=>{if(offline)throw Error('offline');return cloudRequest(a.cookie)(...args);}});retry.setItem('scrapline-best-golf-mk1','11.9');await assert.rejects(()=>retry.flush(),/offline/);assert.equal(retry.getItem('scrapline-best-golf-mk1'),'11.9');assert.equal(retry.pending.size,1);offline=false;await retry.flush();assert.equal(retry.pending.size,0);clearTimeout(retry.timer);
 console.log('CLOUD_GARAGE_OK private sessions, builds/tunes/livery restore, device conflicts, rejected writes, private GLB archives, server restart and retry');
}finally{if(server)await server.gameServer.gracefullyShutdown(false);await rm(directory,{recursive:true,force:true});}
