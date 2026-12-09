import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
import {REPLICA_CATALOG} from '../web/engineReplicas.js';
const local=url=>url.startsWith('/game/')?url.slice(1):'web/'+url.replace(/^\.?\//,'');
const present=url=>existsSync(local(url))||existsSync(local(url)+'.gz');
const check=url=>assert.ok(present(url),'Missing shared asset '+url);
for(const car of VEHICLE_CATALOG)check(car.path);
for(const e of Object.values(REPLICA_CATALOG))check((e.privateFile?'/engine-assets/':'/assets/workshop/')+e.file);
for(const name of ['mural-1.jpg','mural-2.jpg','mural-3.jpg'])check('/assets/workshop/'+name);
check('/game/assets/race-starter.glb');check('/downloads/crank.apk');
const refs=new Set();for(const name of readdirSync('web')){if(!/\.(js|html)$/.test(name))continue;const s=readFileSync('web/'+name,'utf8');for(const m of s.matchAll(/['"`]((?:\/game\/assets\/|\/assets\/|\.\/assets\/)[a-zA-Z0-9_./-]+\.(?:glb|wav|mp3|jpg|png|webp))['"`]/g))refs.add(m[1]);}for(const url of refs)check(url);
const driver='web/assets/workshop/racer_bikecar.glb',expected='252133eeb254dea390e459d31fe71354441f62dc14f7cc741313c0bcdc8719b1';
if(existsSync(driver)||existsSync(driver+'.gz')){const b=existsSync(driver)?readFileSync(driver):gunzipSync(readFileSync(driver+'.gz'));assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);assert.equal(createHash('sha256').update(b).digest('hex'),expected,'Driver must match the supplied source file');const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));assert.ok(j.skins?.length&&j.images?.length);console.log('SHARED_DRIVER_EXACT_MATCH');}else{throw Error('Missing supplied shared racer_bikecar.glb');}
assert.doesNotMatch(readFileSync('web/engineReplicas.js','utf8'),/indexedDB|localAsset\(/);assert.doesNotMatch(readFileSync('web/index.html','utf8'),/LOAD MY VOLKSWAGEN|IMPORT \/ EXPORT WORKSHOP ASSETS/);
console.log('SHARED_ASSET_AUDIT_OK',VEHICLE_CATALOG.length,'catalog cars;',refs.size,'static asset references');

assert.doesNotMatch(readFileSync('web/workshopAssets.js','utf8'),/indexedDB|readLocal|saveLocal|bindAssetUpload/);assert.doesNotMatch(readFileSync('web/app.js','utf8'),/recoverCar\(|storeCar\(|parseBlob\(/);
