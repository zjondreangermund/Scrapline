import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';import {setTimeout as delay} from 'node:timers/promises';import {Client} from '@colyseus/sdk';
const key='a'.repeat(32);process.env.CRANK_WORLD_PREVIEW_HASH=createHash('sha256').update(key).digest('hex');const {worldSelection}=await import('../multiplayer/PrivateWorldRoom.js');
import {selection} from '../multiplayer/RaceSimulation.js';
import {factoryStatus,MODIFIED_SOURCE_MODELS} from '../web/track-test/customs/factoryStatus.js';
const base=worldSelection({car:'bmw-e36'});assert.equal(base.rimStyle,'e36-stock');
const imported=worldSelection({car:'bmw-e36',rimStyle:'original',modular:{skirts:'imported'}});assert.equal(imported.rimStyle,'original');assert.equal(imported.modular.skirts,'imported');
assert.equal(worldSelection({car:'supra-mk4',rimStyle:'e36-stock',modular:{skirts:'imported'}}).rimStyle,'original');assert.equal(worldSelection({car:'supra-mk4',modular:{skirts:'imported'}}).modular.skirts,'original');
assert.equal(selection({car:'bmw-e36',rimStyle:'e36-stock',modular:{skirts:'imported'}}).rimStyle,'original');assert.equal(selection({car:'bmw-e36',modular:{skirts:'imported'}}).modular.skirts,'original','Public rooms keep their original allowlist');
assert.equal(Object.keys(MODIFIED_SOURCE_MODELS).length,7);assert.match(factoryStatus('bmw-e36'),/IN PROGRESS/);assert.match(factoryStatus('honda-s2000'),/FACTORY BASE PENDING/);assert.match(factoryStatus('porsche-930'),/REVIEW PENDING/);console.log('PRIVATE_FACTORY_SELECTION_OK private-only model-specific parts, imported selections retained, honest factory coverage');

const {startServer}=await import('../server.mjs'),app=await startServer({listenPort:0,hostname:'127.0.0.1',signals:false,garageDirectory:null}),origin='http://127.0.0.1:'+app.port,rooms=[];
async function until(test){for(let i=0;i<100;i++){if(test())return;await delay(30);}assert.ok(test(),'private factory synchronization timed out');}
try{
 const a=await new Client(origin).joinOrCreate('privateWorld',{key,config:{car:'bmw-e36'}});rooms.push(a);a.onMessage('worldPlayers',()=>{});
 const b=await new Client(origin).joinOrCreate('privateWorld',{key,config:{car:'porsche-930'}});rooms.push(b);let players=[];b.onMessage('worldPlayers',v=>players=v);await until(()=>players.length===2);assert.equal(players.find(p=>p.id===a.sessionId).config.rimStyle,'e36-stock');
 await delay(100);a.send('pose',{x:38,z:16,heading:0,speed:0});await until(()=>players.find(p=>p.id===a.sessionId)?.pose.x===38);a.send('build',{rimStyle:'original',modular:{skirts:'imported'}});await until(()=>players.find(p=>p.id===a.sessionId).config.modular.skirts==='imported');assert.equal(players.find(p=>p.id===a.sessionId).config.rimStyle,'original');
 await delay(1100);a.send('build',{rimStyle:'e36-stock',modular:{skirts:'original'}});await until(()=>players.find(p=>p.id===a.sessionId).config.rimStyle==='e36-stock');assert.equal(players.find(p=>p.id===a.sessionId).config.modular.skirts,'original');console.log('PRIVATE_FACTORY_NETWORK_OK two clients synchronize restoration and imported parts');
}finally{for(const r of rooms){r.reconnection.enabled=false;await r.leave().catch(()=>{});}await app.gameServer.gracefullyShutdown(false);}process.exit();
