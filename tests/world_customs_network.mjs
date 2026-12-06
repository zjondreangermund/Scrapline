import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {Client} from '@colyseus/sdk';
import {createCanvas} from '@napi-rs/canvas';
import {emptyLivery,defaultLayer,validateLivery,MAX_ARTWORK_SIZE} from '../web/liverySchema.js';
import {liveryRegistry} from '../multiplayer/liveries.js';
const key='a'.repeat(32);process.env.CRANK_WORLD_PREVIEW_HASH=createHash('sha256').update(key).digest('hex');const {startServer}=await import('../server.mjs'),app=await startServer({listenPort:0,hostname:'127.0.0.1',signals:false,garageDirectory:null}),origin='http://127.0.0.1:'+app.port,rooms=[];
async function until(test){for(let i=0;i<100;i++){if(test())return;await delay(30);}assert.ok(test(),'timed out waiting for synchronized build');}
try{
 const art=createCanvas(MAX_ARTWORK_SIZE,MAX_ARTWORK_SIZE);art.getContext('2d').fillRect(0,0,1024,1024);const design=emptyLivery('porsche-930');design.assets.a=art.toDataURL('image/webp');design.layers.push(defaultLayer('a'));validateLivery(design);const response=await fetch(origin+'/api/liveries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(design)});assert.equal(response.status,201);const {id}=await response.json();
 const a=await new Client(origin).joinOrCreate('privateWorld',{key,config:{car:'porsche-930',name:'Customs tester'}});rooms.push(a);a.onMessage('worldPlayers',()=>{});const b=await new Client(origin).joinOrCreate('privateWorld',{key,config:{car:'golf-mk1'}});rooms.push(b);let players=[];b.onMessage('worldPlayers',v=>{players=v;});await until(()=>players.length===2);
 a.send('build',{car:'porsche-930',rimStyle:'split-spoke',modular:{rear:'track'},liveryId:id});await delay(150);assert.equal(players.find(p=>p.id===a.sessionId).config.rimStyle,'original','build outside shop must be rejected');
 a.send('pose',{x:38,z:16,heading:0,speed:0});await delay(100);a.send('build',{car:'porsche-930',rimStyle:'split-spoke',modular:{front:'track',rear:'track',skirts:'sport'},liveryId:id,paint:'#ba1824'});await until(()=>players.find(p=>p.id===a.sessionId)?.config.liveryId===id);const remote=players.find(p=>p.id===a.sessionId).config;assert.equal(remote.rimStyle,'split-spoke');assert.equal(remote.modular.rear,'track');assert.equal(remote.paint,'#ba1824');assert.equal(liveryRegistry.entries.get(id).pins,1);assert.ok(JSON.stringify(players).length<6000);assert.ok(!JSON.stringify(players).includes('base64'));
 const fetched=await (await fetch(origin+'/api/liveries/'+id)).json();assert.equal(fetched.vehicle,'porsche-930');await delay(1100);a.send('build',{car:'golf-mk1',rimStyle:'motorsport',liveryId:'f'.repeat(64)});await delay(150);assert.equal(players.find(p=>p.id===a.sessionId).config.liveryId,id,'expired artwork cannot replace the current build');
 await a.leave();await b.leave();await delay(150);assert.equal(liveryRegistry.entries.get(id).pins,0);console.log('WORLD_CUSTOMS_NETWORK_OK stationary shop builds, higher-resolution artwork, two independent clients, compact shared IDs, invalid build rejection and pin cleanup');
}finally{for(const room of rooms){room.reconnection.enabled=false;await room.leave().catch(()=>{});}await app.gameServer.gracefullyShutdown(false);}process.exit();
