import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {webcrypto} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {IDBFactory} from 'fake-indexeddb';
import {initializeCloudGarage,garageRequest} from '../web/cloudGarage.js';
import {emptyLivery} from '../web/liverySchema.js';
import {readSavedModel} from '../web/garageTransfer.js';
import {startServer} from '../server.mjs';
const directory=await mkdtemp(join(tmpdir(),'crank-migration-'));const server=await startServer({listenPort:0,hostname:'127.0.0.1',signals:false,garageDirectory:directory});
const dom=new JSDOM(readFileSync('web/index.html','utf8'),{url:'https://crank.example/'}),win=dom.window,dbFactory=new IDBFactory(),originalFetch=globalThis.fetch;let cookie;
async function put(dbName,store,key,value){const db=await new Promise((resolve,reject)=>{const q=dbFactory.open(dbName,1);q.onupgradeneeded=()=>q.result.createObjectStore(store);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});await new Promise((resolve,reject)=>{const t=db.transaction(store,'readwrite');t.objectStore(store).put(value,key);t.oncomplete=resolve;t.onerror=()=>reject(t.error);});db.close();}
try{
 Object.defineProperty(win,'indexedDB',{value:dbFactory});Object.defineProperty(win.crypto,'subtle',{value:webcrypto.subtle});
 const json=Buffer.from('{"asset":{"version":"2.0"}}'),length=(json.length+3)&~3,glb=Buffer.alloc(20+length,32);glb.writeUInt32LE(0x46546c67,0);glb.writeUInt32LE(2,4);glb.writeUInt32LE(glb.length,8);glb.writeUInt32LE(length,12);glb.writeUInt32LE(0x4e4f534a,16);json.copy(glb,20);
 await put('scrapline-car','files','volkswagen.glb',new Blob([glb],{type:'model/gltf-binary'}));await put('scrapline-liveries','designs','golf-mk1',emptyLivery());
 const legacy=win.localStorage;legacy.setItem('scrapline-garage-preferences-golf-mk1','{"paintColor":"#123456","engineMods":{"swap":"toyota-2jz"}}');legacy.setItem('crank-tune-presets-v1','[]');legacy.setItem('unrelated-login-token','never-copy');
 globalThis.fetch=async(path,options={})=>{const headers=new Headers(options.headers||{});if(cookie)headers.set('Cookie',cookie);const response=await originalFetch('http://127.0.0.1:'+server.port+path,{...options,headers});if(response.headers.get('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0];return response;};
 const cloud=await initializeCloudGarage(win,win.document,{resolveSession:()=>garageRequest('/api/garage/session',{method:'POST',body:{}})});assert.equal(win.localStorage,cloud);assert.equal(legacy.getItem('scrapline-garage-preferences-golf-mk1'),null);assert.equal(legacy.getItem('unrelated-login-token'),'never-copy');assert.equal(cloud.getItem('unrelated-login-token'),null);assert.match(cloud.getItem('scrapline-garage-preferences-golf-mk1'),/toyota-2jz/);assert.ok(cloud.profile.liveries['golf-mk1']);assert.equal(await readSavedModel('volkswagen.glb',dbFactory),null,'old file removed only after successful online archive');
 const archived=await fetch('/api/garage/files/volkswagen.glb');assert.deepEqual(Buffer.from(await archived.arrayBuffer()),glb);
 win.document.getElementById('cloud-garage-open').click();assert.equal(win.document.getElementById('cloud-garage-panel').hidden,false);assert.equal(win.document.getElementById('cloud-garage-code').textContent,cloud.recoveryCode);
 cloud.setItem('scrapline-best-golf-mk1','12.2');await cloud.flush();assert.equal(legacy.getItem('scrapline-best-golf-mk1'),null,'new progress must never be written back to device storage');assert.equal((await (await fetch('/api/garage')).json()).profile.saves['scrapline-best-golf-mk1'],'12.2');
 const second=new JSDOM(readFileSync('web/index.html','utf8'),{url:'https://crank.example/'});Object.defineProperty(second.window,'indexedDB',{value:dbFactory});Object.defineProperty(second.window.crypto,'subtle',{value:webcrypto.subtle});const secondLegacy=second.window.localStorage;secondLegacy.setItem('scrapline-garage-preferences-golf-mk1','{"paintColor":"#abcdef"}');
 await initializeCloudGarage(second.window,second.window.document,{resolveSession:()=>garageRequest('/api/garage/session',{method:'POST',body:{}})});assert.equal(secondLegacy.getItem('scrapline-garage-preferences-golf-mk1'),null);assert.match(second.window.localStorage.getItem('scrapline-garage-preferences-golf-mk1'),/#123456/,'existing online garage remains authoritative');const archives=(await (await fetch('/api/garage/files')).json()).files;let preservedDifferentLocal=false;for(const name of Object.keys(archives).filter(k=>k.endsWith('.json'))){const old=await (await fetch('/api/garage/files/'+name)).json();if(old.saves['scrapline-garage-preferences-golf-mk1']?.includes('#abcdef'))preservedDifferentLocal=true;}assert.equal(preservedDifferentLocal,true,'different legacy save must be archived before removal');second.window.close();
 console.log('CLOUD_MIGRATION_OK old builds/livery/GLB saved online before local removal, memory adapter, no credential migration, code UI and subsequent online saves');
}finally{globalThis.fetch=originalFetch;dom.window.close();await server.gameServer.gracefullyShutdown(false);await rm(directory,{recursive:true,force:true});}
