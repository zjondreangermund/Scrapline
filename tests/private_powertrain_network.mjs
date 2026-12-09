import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {setTimeout as delay} from 'node:timers/promises';
import {Client} from '@colyseus/sdk';
const key='s'.repeat(32);process.env.CRANK_WORLD_PREVIEW_HASH=createHash('sha256').update(key).digest('hex');
const {startServer}=await import('../server.mjs'),{selection}=await import('../multiplayer/RaceSimulation.js'),{worldSelection}=await import('../multiplayer/PrivateWorldRoom.js');
const {serviceSetup,recordService,serviceHealth}=await import('../web/track-test/customs/workshopService.js');
assert.equal(selection({car:'bmw-e36',engineMods:{swap:'bmw-s54'}}).engineMods.swap,'bmw-s54');assert.equal(selection({car:'audi-r8-gt-2011',engineMods:{swap:'bmw-s54'}}).engineMods.swap,undefined);
assert.equal(worldSelection({car:'bmw-e36',engineMods:{swap:'bmw-s54',cooling:'race',massKg:1,power:999}}).engineMods.cooling,'race');
assert.equal(worldSelection({car:'audi-r8-gt-2011',engineMods:{swap:'bmw-s54'}}).engineMods.swap,undefined);
const service=recordService({motors:{stock:84}}, {swap:'bmw-s54'}, {engineHealth:63,engineHeat:85,engineAbuseTime:3});assert.equal(serviceHealth(service,{swap:'bmw-s54'}),63);assert.equal(serviceHealth(service,{}),84);assert.equal(serviceSetup(service).motors['bmw-s54'],63);
const app=await startServer({listenPort:0,hostname:'127.0.0.1',signals:false,garageDirectory:null}),url='http://127.0.0.1:'+app.port,rooms=[];
async function until(test){for(let i=0;i<150;i++){if(test())return;await delay(20);}assert.ok(test(),'private powertrain synchronization timed out');}
try{
 const a=await new Client(url).joinOrCreate('privateWorld',{key,config:{car:'bmw-e36',engineMods:{swap:'bmw-s54',cooling:'race',rods:'race',power:9999,massKg:1}}});rooms.push(a);a.onMessage('worldPlayers',()=>{});
 const b=await new Client(url).joinOrCreate('privateWorld',{key,config:{car:'toyota-ae86',engineMods:{swap:'toyota-2jz',camshafts:'sport'}}});rooms.push(b);let players=[];b.onMessage('worldPlayers',p=>players=p);await until(()=>players.length===2);
 const first=players.find(p=>p.id===a.sessionId).config;assert.equal(first.engineMods.swap,'bmw-s54');assert.equal(first.engineMods.cooling,'race');assert.equal(first.engineMods.rods,'race');assert.equal(first.engineMods.power,undefined);assert.equal(first.engineMods.massKg,undefined);
 assert.equal(players.find(p=>p.id===b.sessionId).config.engineMods.swap,'toyota-2jz');assert.equal(players.find(p=>p.id===b.sessionId).config.engineMods.camshafts,'sport');
 assert.ok(JSON.stringify(players).length<6000);console.log('PRIVATE_POWERTRAIN_NETWORK_OK two actual clients share distinct validated private builds; public races accept compatible swaps and reject invalid combinations; separate engine service histories');
}finally{for(const r of rooms){r.reconnection.enabled=false;await r.leave().catch(()=>{});}await app.gameServer.gracefullyShutdown(false);}process.exit();
