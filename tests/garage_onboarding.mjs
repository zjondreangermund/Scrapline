import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {resolveGarageSetup} from '../web/garageOnboarding.js';
import {CloudGarageClient,bindCloudGarage} from '../web/cloudGarage.js';
import {emptyLivery} from '../web/liverySchema.js';
import {cameraPoseKey} from '../web/playerPreferences.js';
const html=readFileSync('web/index.html','utf8'),code='CRANK-'+['12345678','abcdef12','12345678','abcdef12','12345678'].join('-'),profile={revision:8,saves:{'scrapline-racer-name':'Original racer'},liveries:{}};
function dom(native=false){const d=new JSDOM(html,{url:'https://crank.example'});if(native)Object.defineProperty(d.window.navigator,'userAgent',{value:'Android CRANKAndroid/1.0.0'});return d;}
// Fresh installations and incomplete sessions open directly without a blocking recovery prompt.
for(const native of [false,true]){
 const app=dom(native),calls=[];const result=await resolveGarageSetup({win:app.window,doc:app.window.document,request:async(path,options={})=>{calls.push([path,options.method||'GET']);if(path==='/api/garage')return null;if(path==='/api/garage/session')return {profile,recoveryCode:code};return {profile,recoveryCode:code,setupComplete:true};}});
 assert.equal(result.setupComplete,true);assert.deepEqual(calls,[['/api/garage','GET'],['/api/garage/session','POST'],['/api/garage/setup','POST']]);assert.equal(app.window.document.getElementById('garage-welcome').hidden,true);app.window.close();
}
const returning=dom(true);let reads=0;const ready=await resolveGarageSetup({win:returning.window,doc:returning.window.document,request:async(path,options)=>{reads++;assert.equal(path,'/api/garage');assert.equal(options.method,undefined);return {profile,recoveryCode:code,setupComplete:true};}});assert.equal(reads,1);assert.equal(ready.profile,profile);assert.equal(returning.window.document.getElementById('garage-welcome').hidden,true);returning.window.close();
const browser=dom(),bcalls=[];const existing=await resolveGarageSetup({win:browser.window,doc:browser.window.document,request:async(path,options={})=>{bcalls.push(path);return {profile,recoveryCode:code,setupComplete:options.method==='POST'};}});assert.deepEqual(bcalls,['/api/garage','/api/garage/setup']);assert.equal(existing.profile,profile);const bd=browser.window.document;
const client=new CloudGarageClient({profile,recoveryCode:code,request:async()=>{throw Error('Unexpected write');}});bindCloudGarage(client,bd,()=>{});assert.equal(bd.getElementById('cloud-garage-open').hidden,true);bd.getElementById('settings-cloud-garage').click();assert.equal(bd.getElementById('cloud-garage-panel').hidden,false);assert.ok(bd.getElementById('cloud-garage-restore'));browser.window.close();
const offline=dom();await assert.rejects(resolveGarageSetup({doc:offline.window.document,request:async()=>{throw Error('network unavailable');}}),/network unavailable/);offline.window.close();
// Repeating values, temporary edits and unchanged artwork must not reach the server.
let writes=0;const quiet=new CloudGarageClient({profile:{revision:0,saves:{'scrapline-racer-name':'Racer'},liveries:{'golf-mk1':emptyLivery()}},recoveryCode:code,request:async()=>{writes++;throw Error('Unexpected write');}});
for(let i=0;i<30;i++)quiet.setItem('scrapline-racer-name','Racer');quiet.setItem('scrapline-racer-name','Changed');quiet.setItem('scrapline-racer-name','Racer');quiet.removeItem('scrapline-best-absent');await quiet.saveLivery(emptyLivery());await quiet.flush();assert.equal(writes,0);assert.equal(quiet.pending.size,0);clearTimeout(quiet.timer);
const vector=a=>({toArray:()=>a}),camera={position:vector([1,2,3])},controls={target:vector([0,.65,0])};const original=cameraPoseKey(camera,controls);camera.position=vector([1.00000003,2,3]);assert.equal(cameraPoseKey(camera,controls),original);camera.position=vector([1.1,2,3]);assert.notEqual(cameraPoseKey(camera,controls),original);
console.log('GARAGE_ONBOARDING_OK automatic new and existing sessions, remembered setup, hidden top button, Settings access, unchanged save/artwork and camera jitter');
