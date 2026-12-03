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
