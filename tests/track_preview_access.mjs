import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {validPreviewKey,previewAccess} from '../multiplayer/trackPreviewAccess.js';import {readFileSync} from 'node:fs';
const k='a'.repeat(32),h=createHash('sha256').update(k).digest('hex');assert.equal(validPreviewKey(k,h),true);assert.equal(validPreviewKey('b'.repeat(32),h),false);
let code,headers={};const res={writeHead(c,v){code=c;headers=v},end(){},setHeader(k,v){headers[k]=v}};
const check=url=>previewAccess({url,headers:{}},res,h);
assert.equal(check('/track-test/'),null);assert.equal(code,404);
assert.equal(check('/track-test/?key='+k),null);assert.equal(code,303);assert.equal(headers.Location,'/track-test/'+k+'/');
assert.equal(check(headers.Location),'web/track-test/index.html');
assert.equal(check('/track-test/'+k+'/preview.js'),'web/track-test/preview.js');
assert.equal(check('/track-test/'+k+'/scene.js'),'web/track-test/scene.js');
for(const path of ['/track-test/preview.js','/track-test/'+k+'/../preview.js','/track-test/'+'b'.repeat(32)+'/','/track-test/'+k+'/unknown.js']){assert.equal(check(path),null);assert.equal(code,404);}
assert.doesNotMatch(readFileSync('web/index.html','utf8'),/track-test/);assert.match(readFileSync('web/track-test/index.html','utf8'),/src="\.\/preview\.js"/);assert.doesNotMatch(readFileSync('web/track-test/preview.js','utf8'),/localStorage|api\/garage|Colyseus/);console.log('PRIVATE_TRACK_TEST_OK cookie-free capability path and protected modules');

const ownerKey='c'.repeat(32),ownerHash=createHash('sha256').update(ownerKey).digest('hex');
assert.equal(validPreviewKey(ownerKey,h),false,'Career key must not replace the track key');
for(const key of [k,ownerKey])for(const file of ['','index.html','preview.js','scene.js']){
 const target=previewAccess({url:'/track-test/'+key+'/'+file,headers:{}},res,h,ownerHash);
 assert.equal(target,'web/track-test/'+(file||'index.html'));
}
assert.equal(previewAccess({url:'/track-test/?key='+ownerKey,headers:{}},res,h,ownerHash),null);
assert.equal(code,303);assert.equal(headers.Location,'/track-test/'+ownerKey+'/');
for(const path of ['/track-test/','/track-test/'+'b'.repeat(32)+'/','/track-test/'+ownerKey+'/unknown.js','/track-test/'+ownerKey+'/../preview.js']){
 assert.equal(previewAccess({url:path,headers:{}},res,h,ownerHash),null);assert.equal(code,404);
}
console.log('OWNER_TRACK_LINK_OK original and Career capabilities open previews; unknown keys and traversal remain denied');

for(const key of [k,ownerKey]) assert.equal(previewAccess({url:'/track-test/'+key+'/world.html',headers:{}},res,h,ownerHash),'web/track-test/world.html');
for(const url of ['/track-test/world.html','/track-test/'+'b'.repeat(32)+'/world.html','/track-test/'+k+'/../world.html']) {assert.equal(check(url),null);assert.equal(code,404);}
assert.match(readFileSync('web/track-test/index.html','utf8'),/href="\.\/world\.html"/);
assert.doesNotMatch(readFileSync('web/index.html','utf8'),/world\.html|world-preview/);
console.log('PRIVATE_WORLD_ACCESS_OK');

for(const key of [k,ownerKey]){assert.equal(previewAccess({url:'/track-test/'+key+'/world-bikes.js',headers:{}},res,h,ownerHash),'web/track-test/world-bikes.js');assert.equal(previewAccess({url:'/track-test/'+key+'/motorcycles/suzuki_gsxr_750.glb',headers:{}},res,h,ownerHash),'web/track-test/motorcycles/suzuki_gsxr_750.glb');}for(const url of ['/track-test/world-bikes.js','/track-test/'+k+'/motorcycles/unknown.glb','/track-test/'+'b'.repeat(32)+'/world-bikes.js'])assert.equal(check(url),null);assert.doesNotMatch(readFileSync('web/index.html','utf8'),/world-bikes|IMPORT BIKES/);console.log('PRIVATE_BIKE_ACCESS_OK');
