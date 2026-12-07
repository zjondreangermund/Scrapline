import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';import {setTimeout as delay} from 'node:timers/promises';import {Client} from '@colyseus/sdk';
import {buildE92Style260M,e92WheelDimensions} from '../web/track-test/customs/e92Style260M.js';
import {Box3,Vector3} from 'three';
for(const axle of ['front','rear']){
 const d=e92WheelDimensions(axle),wheel=buildE92Style260M(axle);
 assert.equal(wheel.userData.fitVerified,false);assert.equal(wheel.userData.spokePairs,10);
 assert.equal(wheel.children.length,5);
 assert.ok(Math.abs(d.tyreRadius-(axle==='front'?.3266:.3346))<1e-8);
 assert.ok(Math.abs(d.offset-(axle==='front'?.029:.023))<1e-8);
 const tyre=wheel.getObjectByName('E92_260M_Tyre');tyre.geometry.computeBoundingBox();
 const size=tyre.geometry.boundingBox.getSize(new Vector3());
 assert.ok(Math.abs(size.x-d.tyreRadius*2)<.0001);assert.ok(Math.abs(size.y-d.tyreRadius*2)<.0001);
 assert.ok(Math.abs(size.z-d.tyreWidth)<.0001);
 const bounds=new Box3().setFromObject(wheel);assert.ok(bounds.min.z<0&&bounds.max.z>0);
 let triangles=0;const materials=new Set();
 wheel.traverse(o=>{if(!o.isMesh)return;const g=o.geometry;triangles+=(g.index?.count??g.attributes.position.count)/3;
 assert.ok(g.attributes.position.array.every(Number.isFinite));assert.ok(g.attributes.normal.array.every(Number.isFinite));g.dispose();materials.add(o.material);});
 assert.ok(triangles>1000&&triangles<35000,'Prototype should remain inside mobile wheel geometry budget');materials.forEach(m=>m.dispose());
}
assert.throws(()=>e92WheelDimensions('unknown'),RangeError);
console.log('PRIVATE_E92_260M_PROTOTYPE_OK staggered dimensions, finite geometry, mobile budget; vehicle fit not yet certified');

const key='a'.repeat(32);process.env.CRANK_WORLD_PREVIEW_HASH=createHash('sha256').update(key).digest('hex');const {worldSelection}=await import('../multiplayer/PrivateWorldRoom.js');
import {selection} from '../multiplayer/RaceSimulation.js';
import {factoryReadiness,factoryStatus,MODIFIED_SOURCE_MODELS} from '../web/track-test/customs/factoryStatus.js';
assert.equal(worldSelection({car:'bmw-m3-e92',rimStyle:'e92-260m-preview'}).rimStyle,'e92-260m-preview');
assert.equal(worldSelection({car:'bmw-m3-e92'}).rimStyle,'original');
assert.equal(worldSelection({car:'bmw-e36',rimStyle:'e92-260m-preview'}).rimStyle,'original');
assert.equal(selection({car:'bmw-m3-e92',rimStyle:'e92-260m-preview'}).rimStyle,'original');
const {BMW_WHEEL_PREVIEWS}=await import('../web/track-test/customs/bmwFactoryWheelPreviews.js');
for(const [style,entry] of Object.entries(BMW_WHEEL_PREVIEWS)){
 assert.equal(worldSelection({car:entry.car,rimStyle:style}).rimStyle,style);
 assert.equal(worldSelection({car:'supra-mk4',rimStyle:style}).rimStyle,'original');
 assert.equal(selection({car:entry.car,rimStyle:style}).rimStyle,'original');
}
const base=worldSelection({car:'bmw-e36'});assert.equal(base.rimStyle,'e36-stock');
const imported=worldSelection({car:'bmw-e36',rimStyle:'original',modular:{front:'imported',rear:'imported',lamps:'imported',tails:'imported',tint:'imported',mouldings:'paint',skirts:'imported',spoiler:'imported'}});assert.equal(imported.rimStyle,'original');assert.equal(imported.modular.skirts,'imported');assert.equal(imported.modular.mouldings,'paint');for(const slot of ['front','rear','lamps','tails','tint'])assert.equal(worldSelection({car:'bmw-e36',modular:{[slot]:'imported'}}).modular[slot],'imported');assert.equal(worldSelection({car:'bmw-e36',rimStyle:'e36-m3-preview'}).rimStyle,'e36-m3-preview');assert.equal(factoryReadiness('bmw-e36').factoryReady,false);assert.equal(factoryReadiness('bmw-e36').parts.length,9);
assert.equal(worldSelection({car:'supra-mk4',rimStyle:'e36-stock',modular:{front:'imported',rear:'imported',lamps:'imported',tails:'imported',tint:'imported',mouldings:'paint',skirts:'imported',spoiler:'imported'}}).rimStyle,'original');assert.equal(worldSelection({car:'supra-mk4',modular:{front:'imported',rear:'imported',lamps:'imported',tails:'imported',tint:'imported',mouldings:'paint',skirts:'imported',spoiler:'imported'}}).modular.skirts,'original');
assert.equal(selection({car:'bmw-e36',rimStyle:'e36-stock',modular:{front:'imported',rear:'imported',lamps:'imported',tails:'imported',tint:'imported',mouldings:'paint',skirts:'imported',spoiler:'imported'}}).rimStyle,'original');assert.equal(selection({car:'bmw-e36',modular:{front:'imported',rear:'imported',lamps:'imported',tails:'imported',tint:'imported',mouldings:'paint',skirts:'imported',spoiler:'imported'}}).modular.skirts,'original','Public rooms keep their original allowlist');
assert.equal(Object.keys(MODIFIED_SOURCE_MODELS).length,7);assert.match(factoryStatus('bmw-e36'),/IN PROGRESS/);assert.match(factoryStatus('honda-s2000'),/FACTORY BASE PENDING/);assert.match(factoryStatus('porsche-930'),/REVIEW PENDING/);console.log('PRIVATE_FACTORY_SELECTION_OK private-only model-specific parts, imported selections retained, honest factory coverage');

const {startServer}=await import('../server.mjs'),app=await startServer({listenPort:0,hostname:'127.0.0.1',signals:false,garageDirectory:null}),origin='http://127.0.0.1:'+app.port,rooms=[];
async function until(test){for(let i=0;i<100;i++){if(test())return;await delay(30);}assert.ok(test(),'private factory synchronization timed out');}
try{
 const a=await new Client(origin).joinOrCreate('privateWorld',{key,config:{car:'bmw-e36'}});rooms.push(a);a.onMessage('worldPlayers',()=>{});
 const b=await new Client(origin).joinOrCreate('privateWorld',{key,config:{car:'porsche-930'}});rooms.push(b);let players=[];b.onMessage('worldPlayers',v=>players=v);await until(()=>players.length===2);assert.equal(players.find(p=>p.id===a.sessionId).config.rimStyle,'e36-stock');
 await delay(100);a.send('pose',{x:38,z:16,heading:0,speed:0});await until(()=>players.find(p=>p.id===a.sessionId)?.pose.x===38);a.send('build',{rimStyle:'original',modular:{front:'imported',rear:'imported',lamps:'imported',tails:'imported',tint:'imported',mouldings:'paint',skirts:'imported',spoiler:'imported'}});await until(()=>players.find(p=>p.id===a.sessionId).config.modular.skirts==='imported');assert.equal(players.find(p=>p.id===a.sessionId).config.rimStyle,'original');for(const slot of ['front','rear','lamps','tails','tint','spoiler'])assert.equal(players.find(p=>p.id===a.sessionId).config.modular[slot],'imported');
 await delay(1100);const catalogue={front:'e36-aero',rear:'e36-mesh',skirts:'e36-blade',lamps:'e36-halo',tails:'e36-clear',spoiler:'e36-gt'};a.send('build',{modular:catalogue});await until(()=>players.find(p=>p.id===a.sessionId).config.modular.spoiler==='e36-gt');for(const [slot,id] of Object.entries(catalogue))assert.equal(players.find(p=>p.id===a.sessionId).config.modular[slot],id);
 await delay(1100);a.send('build',{rimStyle:'e36-stock',modular:{skirts:'original'}});await until(()=>players.find(p=>p.id===a.sessionId).config.rimStyle==='e36-stock'&&players.find(p=>p.id===a.sessionId).config.modular.skirts==='original');assert.equal(players.find(p=>p.id===a.sessionId).config.modular.skirts,'original');console.log('PRIVATE_FACTORY_NETWORK_OK two clients synchronize restoration and imported parts');
}finally{for(const r of rooms){r.reconnection.enabled=false;await r.leave().catch(()=>{});}await app.gameServer.gracefullyShutdown(false);}process.exit();
