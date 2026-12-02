import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {indexedDB} from 'fake-indexeddb';
import {createCanvas} from '@napi-rs/canvas';
import {getAsset} from '../web/workshopAssets.js';
import {addMeetMurals} from '../web/garageMurals.js';
const originalFetch=globalThis.fetch;
globalThis.indexedDB=indexedDB;
const db=await new Promise((resolve,reject)=>{const q=indexedDB.open('scrapline-workshop-assets',1);q.onupgradeneeded=()=>q.result.createObjectStore('files');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});
await new Promise((resolve,reject)=>{const tx=db.transaction('files','readwrite');tx.objectStore('files').put(new Blob(['stale-local']),'mural-1.jpg');tx.oncomplete=resolve;tx.onerror=reject;});db.close();
let requests=0;
globalThis.fetch=async url=>{requests++;assert.equal(url,'./assets/workshop/mural-1.jpg');return new Response(new Blob(['shared-published']),{headers:{'Content-Type':'image/jpeg'}});};
assert.equal(await (await getAsset('mural-1.jpg')).text(),'shared-published','shared art must beat stale device imports');
assert.equal(requests,1);
globalThis.fetch=async()=>{throw Error('offline');};
assert.equal(await (await getAsset('mural-1.jpg')).text(),'stale-local','previous local image remains a network-failure fallback');
assert.equal(await getAsset('mural-2.jpg'),null,'clean offline device must handle missing mural');
globalThis.fetch=originalFetch;
for(let i=1;i<=3;i++){const b=readFileSync('web/assets/workshop/mural-'+i+'.jpg');assert.equal(b[0],0xff);assert.equal(b[1],0xd8);assert.ok(b.length>10_000);}
const garage=new T.Scene();for(let i=0;i<3;i++){const mesh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.Texture({width:1,height:1})}));mesh.name='CarMural_'+i;garage.add(mesh);}
const meet=new T.Scene(),walls=addMeetMurals(meet,garage,{createElement:()=>createCanvas(1024,256)});
const targets=walls.children.filter(w=>w.userData.muralIndex===1);assert.equal(targets.length,4);
const old=targets.map(w=>w.material.map);let disposed=0;old.forEach(t=>t.addEventListener('dispose',()=>disposed++));
const published=new T.Texture({width:1536,height:768});garage.getObjectByName('CarMural_1').material.map=published;
garage.dispatchEvent({type:'workshop-mural-changed',index:1});
assert.equal(disposed,4);for(const w of targets){assert.notEqual(w.material.map,published);assert.equal(w.material.map.source,published.source);assert.equal(w.material.emissiveMap,w.material.map);}
walls.userData.dispose();assert.equal(garage.hasEventListener('workshop-mural-changed'),false,'meet close releases garage subscription');
console.log('SHARED_MURALS_OK shared assets, stale local imports, offline fallback, late meet loading and disposal');
