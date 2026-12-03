import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {startServer} from '../server.mjs';
const running=await startServer({listenPort:0,hostname:'127.0.0.1',signals:false});
const base='http://127.0.0.1:'+running.port;
try{
 for(let i=1;i<=3;i++){const path='/assets/workshop/mural-'+i+'.jpg',r=await fetch(base+path);assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/jpeg');assert.equal(r.headers.get('cache-control'),'no-cache');assert.deepEqual(Buffer.from(await r.arrayBuffer()),readFileSync('web'+path));}
 const driver=await fetch(base+'/assets/workshop/racer_bikecar.glb');assert.equal(driver.status,200);assert.equal(driver.headers.get('content-type'),'model/gltf-binary');assert.deepEqual(Buffer.from(await driver.arrayBuffer()),gunzipSync(readFileSync('web/assets/workshop/racer_bikecar.glb.gz')));
 const r=await fetch(base+'/downloads/crank.apk');assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'application/vnd.android.package-archive');assert.match(r.headers.get('content-disposition'),/attachment; filename=CRANK.apk/);assert.deepEqual(Buffer.from(await r.arrayBuffer()),readFileSync('web/downloads/crank.apk'));
 const head=await fetch(base+'/downloads/crank.apk',{method:'HEAD'});assert.equal(head.status,200);assert.equal((await head.arrayBuffer()).byteLength,0);
 console.log('SHARED_MURALS_AND_APK_HTTP_OK');
}finally{await running.gameServer.gracefullyShutdown(false);}
