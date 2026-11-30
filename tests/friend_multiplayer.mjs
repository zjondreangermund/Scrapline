import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {startServer} from '../server.mjs';
import {Client} from '@colyseus/sdk';
import {FriendSession} from '../web/friendSession.js';
import {RaceSimulation} from '../multiplayer/RaceSimulation.js';
import {vehicleProfile} from '../web/vehicles.js';
import {tuneVehicle,LONG_RACE,QUARTER_MILE} from '../web/racePhysics.js';
const server=process.env.FRIEND_TEST_URL?null:await startServer({listenPort:0,signals:false});const endpoint=process.env.FRIEND_TEST_URL||'http://localhost:'+server.port;
const clients=[],timers=[];const wait=async(fn,label,ms=process.env.FRIEND_TEST_URL?30000:8000)=>{const end=Date.now()+ms;while(Date.now()<end){if(fn())return;await delay(20);}throw Error('Timed out: '+label);};
const config=(name,car='golf-mk1')=>({car,name,paint:'#1b4568',wheelDark:true,fourLights:false,gearbox:'automatic-conversion'});
const connect=async(opts,code)=>{const client=new Client(endpoint),room=code?await client.joinById(code,{...opts,code}):await client.create('friend',opts);room.onMessage('event',e=>events.push(e));room.onMessage('snapshot',s=>{room.snap=s;});room.onMessage('pong',()=>{});room.send('sync');clients.push(room);await wait(()=>room.snap,'initial snapshot');return {client,room};};let events=[];
try{
 // Real HTTP and WebSocket clients with independent SDK instances and seats.
 const a=await connect({...config('Host'),tuning:{finalDrive:'short',clutch:'quick'},rimStyle:'classic-mesh',bonnetStyle:'scoop',interiorStyle:'red'}),b=await connect(config('Friend','supra-mk4'),a.room.roomId);
 assert.equal(a.room.snap.players[0].config.tuning.finalDrive,'short');assert.equal(b.room.snap.players[0].config.tuning.clutch,'quick');assert.equal(a.room.snap.distance,QUARTER_MILE);assert.match(a.room.roomId,/^\d{6}$/);assert.notEqual(a.room.sessionId,b.room.sessionId);await wait(()=>a.room.snap.players.length===2,'both clients');
 assert.equal(a.room.snap.players[0].config.paint,'#1b4568');assert.equal(a.room.snap.players[0].config.rimStyle,'classic-mesh');assert.equal(b.room.snap.players[0].config.rimStyle,'classic-mesh');assert.equal(b.room.snap.players[0].config.bonnetStyle,'scoop');assert.equal(b.room.snap.players[0].config.interiorStyle,'red');assert.equal(a.room.snap.players[1].config.car,'supra-mk4');
 await assert.rejects(new Client(endpoint).joinById(a.room.roomId,{...config('Third'),code:a.room.roomId}),/full|locked|not found/i);
 const denied=await fetch(endpoint+'/matchmake/joinOrCreate/friend',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});assert.equal(denied.status,404);
 const badOrigin=await fetch(endpoint+'/matchmake/create/friend',{method:'POST',headers:{'Content-Type':'application/json',origin:'https://unrelated.invalid'},body:JSON.stringify(config('Intruder'))});assert.equal(badOrigin.status,403);
 // Server ignores fabricated movement, malformed controls and replayed sequence IDs.
 const id=a.room.sessionId;a.room.send('input',{seq:50,throttle:1,shift:false,speed:99999,distance:402.336,rpm:9000});
 a.room.send('input',{seq:1,throttle:.4,shift:false});a.room.send('sync');await wait(()=>a.room.snap.players.find(p=>p.id===id).seq===1,'valid input acknowledgement');assert.equal(a.room.snap.players.find(p=>p.id===id).vehicle.distance,0);
 a.room.send('input',{seq:1,throttle:1,shift:false});a.room.send('input',{seq:2,throttle:NaN,shift:true});
 let pong=false;a.room.onMessage('pong',n=>{if(n===7391)pong=true;});a.room.send('ping',7391);await wait(()=>pong,'ordered input barrier');const beforeInvalid=a.room.snap;await wait(()=>a.room.snap!==beforeInvalid,'snapshot after malformed inputs');assert.equal(a.room.snap.players.find(p=>p.id===id).seq,1);assert.equal(a.room.snap.players.find(p=>p.id===id).throttle,.4);
 // Reconnect the same seat/token. The rival sees an actual pause; controls release.
 b.room.reconnection.enabled=false;const token=b.room.reconnectionToken,oldId=b.room.sessionId;b.room.connection.close(4001);
 await wait(()=>a.room.snap.paused,'drop pause');const restored=await b.client.reconnect(token);restored.onMessage('snapshot',s=>{restored.snap=s;});restored.onMessage('event',e=>events.push(e));restored.send('sync');clients.push(restored);await wait(()=>restored.snap,'reconnect snapshot');assert.equal(restored.sessionId,oldId);assert.ok(restored.snap.players.find(p=>p.id===oldId).restoring);restored.send('resume');await wait(()=>!a.room.snap.paused,'resume');
 // Both independent clients drive a complete real-time server-owned race.
 const hostRef={room:a.room},friendRef={room:restored},rooms=[hostRef,friendRef],seqs=new Map([[a.room.sessionId,10],[restored.sessionId,0]]),launched=new Set();
 const drive=ref=>{const room=ref.room,s=room.snap;if(!s)return;const p=s.players.find(p=>p.id===room.sessionId);if(!p)return;if(p.restoring&&p.connected){room.send('resume');return;}if(s.paused)return;const profile=vehicleProfile(p.config.car),t=tuneVehicle(profile.drivetrain);let throttle=s.phase==='countdown'?((profile.launch.min+profile.launch.max)/2-t.idle)/(t.limiter-300-t.idle):1;
  if(s.phase==='complete')throttle=0;let action=false;if(s.phase==='running'&&!p.vehicle.started&&!launched.has(room.sessionId)){action=true;launched.add(room.sessionId);}room.send('input',{seq:seqs.set(room.sessionId,seqs.get(room.sessionId)+1).get(room.sessionId),throttle,shift:action});};
 for(const room of rooms)timers.push(setInterval(()=>drive(room),40));a.room.send('ready');await wait(()=>a.room.snap.players.find(p=>p.id===id).ready,'first ready acknowledgement');assert.equal(a.room.snap.phase,'waiting','one client started the race');restored.send('ready');await wait(()=>a.room.snap.phase==='countdown'&&restored.snap.phase==='countdown','shared countdown');assert.equal(a.room.snap.race,restored.snap.race);
 // Close/reconnect during staging: elapsed simulation must freeze while reserved.
 restored.reconnection.enabled=false;const token2=restored.reconnectionToken;restored.connection.close(4001);await wait(()=>a.room.snap.paused,'staging pause');const held=a.room.snap.countdown;await delay(200);assert.equal(a.room.snap.countdown,held);
 const again=await b.client.reconnect(token2);again.onMessage('snapshot',s=>{again.snap=s;restored.snap=s;});again.onMessage('event',e=>events.push(e));again.send('sync');clients.push(again);await wait(()=>again.snap,'staging seat restored');again.send('resume');
 // Keep bot B's callback pointed at the newly reconnected transport.
 friendRef.room=again;
 await wait(()=>a.room.snap.phase==='running'&&a.room.snap.elapsed>2,'running race').catch(e=>{console.log('PRE_RACE_STATE',JSON.stringify(a.room.snap),JSON.stringify(again.snap));throw e;});
 const originalHost=a.room;originalHost.reconnection.enabled=false;const hostToken=originalHost.reconnectionToken;originalHost.connection.close(4001);await wait(()=>again.snap.paused,'running pause');const frozenElapsed=again.snap.elapsed;await delay(180);assert.equal(again.snap.elapsed,frozenElapsed);
 const host=await a.client.reconnect(hostToken);host.onMessage('snapshot',s=>{host.snap=s;originalHost.snap=s;});host.onMessage('event',e=>events.push(e));host.send('sync');clients.push(host);await wait(()=>host.snap,'running reconnect snapshot');assert.equal(host.sessionId,originalHost.sessionId);host.send('resume');a.room=host;hostRef.room=host;await wait(()=>!again.snap.paused,'running resume');
 await wait(()=>a.room.snap.phase==='complete'&&again.snap.phase==='complete','both finish',45000).catch(e=>{console.log('FAILED_SNAPSHOTS',JSON.stringify(a.room.snap),JSON.stringify(again.snap));throw e;});
 assert.deepEqual(a.room.snap.players.map(p=>p.finish),again.snap.players.map(p=>p.finish));assert.equal(a.room.snap.winner,again.snap.winner);assert.deepEqual(a.room.snap.players.map(p=>p.stats),again.snap.players.map(p=>p.stats));assert.ok(a.room.snap.players.every(p=>p.stats.splits.sixty>0&&p.stats.exitKmh>100&&p.stats.reaction>=0&&p.stats.finished&&p.stats.raceET===p.finish&&Math.abs(p.stats.reaction+p.stats.movingET-p.finish)<1e-7));assert.ok(a.room.snap.players.every(p=>p.finish>10&&p.finish<40));assert.ok(events.some(e=>e.type==='launch'));assert.ok(events.some(e=>e.type==='shift'));assert.ok(a.room.snap.players.every(p=>p.vehicle.distance>402.336&&p.vehicle.speed===0));
 console.log('TWO_CLIENT_RACE_OK',a.room.snap.players.map(p=>({name:p.config.name,seconds:p.finish,gear:p.vehicle.gear})),{winner:a.room.snap.winner,events:events.length});
 for(const t of timers.splice(0))clearInterval(t);
 // Rematch stays in the same private room; both clients must ready again.
 a.room.send('ready');again.send('ready');await wait(()=>a.room.snap.race===2&&a.room.snap.phase==='countdown','rematch');await again.leave();await wait(()=>a.room.snap.phase==='complete','forfeit');assert.equal(a.room.snap.winner,a.room.sessionId);
 // Server validation is independent of frame cadence and rejects invalid car IDs.
 const sim=new RaceSimulation();assert.throws(()=>sim.add('x',{car:'generic'}));assert.throws(()=>sim.add('x',{car:'__proto__'}));sim.add('a',config('A'));sim.add('b',config('B'));sim.ready('a');sim.ready('b');assert.equal(sim.input('a',{seq:1,throttle:1,shift:true}),true);for(let i=0;i<120;i++)sim.step(1/120);assert.equal(sim.players[0].vehicle.started,false,'early launch accepted');assert.equal(sim.players[0].throttle,0,'stale throttle sticks');assert.equal(sim.input('a',{seq:0,throttle:0,shift:false}),false);assert.equal(sim.input('a',{seq:2,throttle:2,shift:false}),false);
 // Browser-facing transport abstraction really reconnects and clears its token.
 const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};let snap;
 const session=new FriendSession({Client,endpoint,storage,onSnapshot:s=>{snap=s;}});await session.create({...config('Transport'),distance:LONG_RACE});await wait(()=>snap,'session transport');assert.equal(snap.distance,LONG_RACE);const longPeer=await connect({...config('Long peer'),distance:QUARTER_MILE},session.room.roomId);assert.equal(longPeer.room.snap.distance,LONG_RACE,'joiner must use host distance');await longPeer.room.leave();assert.ok(memory.get('scrapline-friend-token'));session.input(.3);await session.leave();assert.equal(memory.size,0);
 console.log('FRIEND_MULTIPLAYER_OK private capacity, authority, replay/malformed input, origins, drop pause, same-seat reconnection, matching results, rematch, forfeit, stale input and token cleanup');
}finally{for(const t of timers)clearInterval(t);for(const room of clients){room.reconnection.enabled=false;try{await room.leave();}catch{}}await server?.gameServer.gracefullyShutdown(false);}
