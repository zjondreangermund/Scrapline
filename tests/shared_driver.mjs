import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {installRacer} from '../web/racer.js';
import {disposeCar} from '../web/carResources.js';
import {getAsset,loadDriverBytes,installDetailedRacer,standingMeetRacer} from '../web/workshopAssets.js';
// Decode actual embedded textures. GPU appearance remains a device check.
import {loadImage} from '@napi-rs/canvas';
globalThis.self=globalThis;
let decoded=0;
globalThis.createImageBitmap=async blob=>{const im=await loadImage(Buffer.from(await blob.arrayBuffer()));decoded++;return {width:im.width,height:im.height,close(){}};};
const driver=gunzipSync(readFileSync('web/assets/workshop/racer_bikecar.glb.gz'));
const originalFetch=globalThis.fetch;
let requests=0,release;
const ready=new Promise(r=>{release=r;});
globalThis.fetch=async url=>{if(!String(url).startsWith('./assets/workshop/'))return originalFetch(url);requests++;assert.equal(url,'./assets/workshop/racer_bikecar.glb');await ready;return new Response(driver,{headers:{'Content-Type':'model/gltf-binary'}});};
// Any accidental attempt to use device imports must fail the test.
globalThis.indexedDB={open(){throw Error('Shared driver tried to open device storage');}};
function car(){const c=new T.Group();c.userData.vehicleId='golf-mk1';c.add(new T.Mesh(new T.BoxGeometry(1.7,1.4,4.15),new T.MeshBasicMaterial()));installRacer(c);return c;}
const a=car(),b=car(),stale=car();
const loading=[installDetailedRacer(a),installDetailedRacer(b),installDetailedRacer(stale)];
assert.equal(a.getObjectByName('ScraplineRacer').visible,false,'block figure stays hidden during download');
disposeCar(stale);release();
assert.deepEqual(await Promise.all(loading),[true,true,false]);
assert.equal(requests,1,'concurrent garage/opponent requests coalesce');
assert.equal((await loadDriverBytes()).byteLength,5445216);
for(const c of [a,b]){const root=c.getObjectByName('ScraplineRacer');assert.equal(root.visible,true);assert.equal(root.userData.detailedRacer,true);assert.equal(root.children.length,1);const torso=root.getObjectByName('ImportedDetailedRacer');assert.ok(torso);assert.ok(torso.children.some(m=>m.material.map?.image?.width>=256));assert.ok(torso.children.reduce((n,m)=>n+m.geometry.index.count,0)>1000);}
const standing=await standingMeetRacer(1);assert.ok(standing);const size=new T.Box3().setFromObject(standing,true).getSize(new T.Vector3());assert.ok(Math.abs(size.y-1.75)<.02);assert.ok(decoded>=3);assert.equal(requests,1);
assert.equal(await standingMeetRacer(0,()=>false),null);globalThis.fetch=async()=>new Response('Not found',{status:404});assert.equal(await getAsset('racer_bikecar.glb'),null);assert.equal(await getAsset('mural-1.jpg'),null);globalThis.fetch=originalFetch;
for(const c of [a,b,standing])disposeCar(c);
console.log('SHARED_DRIVER_OK exact supplied GLB, embedded textures, seated and standing poses, concurrent startup, stale-car cleanup, no device fallback');
