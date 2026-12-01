import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {Client} from '@colyseus/sdk';
import {startServer} from '../server.mjs';
import {liveRaces,MAX_SPECTATORS} from '../multiplayer/spectatorRegistry.js';
let driveTimer;
const server=await startServer({listenPort:0,signals:false}),sdk=new Client('http://localhost:'+server.port),rooms=[];
const wait=async(fn,label='condition',ms=5000)=>{const end=Date.now()+ms;while(Date.now()<end){if(fn())return;await delay(15);}throw Error('Timed out: '+label);};
const racer=async(options)=>{const r=await sdk.create('friend',{car:'golf-mk1',...options});rooms.push(r);r.onMessage('snapshot',s=>r.snap=s);r.onMessage('event',()=>{});r.send('sync');await wait(()=>r.snap);return r;};
const peer=async host=>{const r=await sdk.joinById(host.roomId,{code:host.roomId,car:'supra-mk4',name:'Driver Two'});rooms.push(r);r.onMessage('snapshot',s=>r.snap=s);r.onMessage('event',()=>{});r.send('sync');await wait(()=>r.snap?.players.length===2);return r;};
const watch=async id=>{const r=await sdk.joinOrCreate('spectator',{watchId:id});rooms.push(r);r.onMessage('snapshot',s=>r.snap=s);r.onMessage('closed',()=>r.closed=true);r.onLeave(()=>r.left=true);r.send('sync');await wait(()=>r.snap);return r;};
try{
 const hidden=await racer({name:'Hidden Driver'}),hiddenPeer=await peer(hidden);assert.equal(liveRaces().length,0,'private races are exposed by default');
 await assert.rejects(sdk.joinOrCreate('spectator',{watchId:hidden.roomId}),/unavailable/);
 const a=await racer({name:'Driver One',allowSpectators:true}),b=await peer(a);
 const list=liveRaces();assert.equal(list.length,1);const id=list[0].id;assert.notEqual(id,a.roomId);assert.equal(list[0].players[0].name,'Driver One');assert.ok(!JSON.stringify(list).includes(a.roomId),'watch list reveals private room code');
 const lobby=await sdk.joinOrCreate('online',{name:'Viewer',car:'golf-mk1'});rooms.push(lobby);lobby.onMessage('players',()=>{});lobby.onMessage('races',r=>lobby.races=r);lobby.send('sync');await wait(()=>lobby.races?.some(r=>r.id===id),'live list');
 const viewer=await watch(id);assert.equal(viewer.snap.players.length,2);assert.equal(viewer.snap.code,undefined);assert.equal(viewer.snap.spectating,true);assert.equal(viewer.snap.players.some(p=>p.id===viewer.sessionId),false);
 await assert.rejects(sdk.joinById(a.roomId,{code:a.roomId,car:'golf-mk1'}));
 // A viewer sending racer messages cannot ready, launch, rematch, or pause cars.
 for(const [type,msg] of [['ready',null],['warmup',null],['resume',null],['input',{seq:100,throttle:1,shift:true}]])viewer.send(type,msg);
 a.send('sync');await wait(()=>a.snap?.players.length===2);await delay(100);a.send('sync');await delay(50);assert.equal(a.snap.phase,'waiting');assert.ok(a.snap.players.every(p=>!p.ready&&!p.vehicle.started&&p.throttle===0));
 const viewer2=await watch(id);assert.equal(viewer2.roomId,viewer.roomId,'same race duplicates spectator rooms');
 await viewer2.leave();await delay(50);a.send('sync');await delay(40);assert.equal(a.snap.paused,false,'spectator leave pauses race');assert.ok(a.snap.players.every(p=>p.connected));
 for(let i=1;i<MAX_SPECTATORS;i++)await watch(id);
 await assert.rejects(sdk.joinOrCreate('spectator',{watchId:id}),/full|unavailable|locked/i);assert.equal(liveRaces()[0].viewers,MAX_SPECTATORS);
 // A live countdown and winner are streamed without spectator control traffic.
 await delay(1050);a.send('ready');b.send('ready');await wait(()=>viewer.snap.phase==='countdown','live countdown');
 const before=viewer.snap.serverTime;await wait(()=>viewer.snap.serverTime>before+.1,'live snapshots');
 await b.leave();await wait(()=>viewer.snap.phase==='complete','winner');assert.equal(viewer.snap.winner,a.sessionId);assert.equal(liveRaces().length,0);
 await a.leave();await wait(()=>viewer.left,'source race closure');
 // Watch a full server-driven race too, including settled finish replay/times.
 const first=await racer({name:'Final One',allowSpectators:true,gearbox:'automatic-conversion'});
 const second=await sdk.joinById(first.roomId,{code:first.roomId,car:'supra-mk4',name:'Final Two',gearbox:'automatic-conversion'});rooms.push(second);second.onMessage('snapshot',s=>second.snap=s);second.onMessage('event',()=>{});second.send('sync');await wait(()=>second.snap?.players.length===2);
 const live=await watch(liveRaces().find(r=>r.players[0].name==='Final One').id),seqs=new Map(),launched=new Set();
 driveTimer=setInterval(()=>{for(const driver of [first,second]){const s=driver.snap;if(!s||s.phase==='complete')continue;const p=s.players.find(p=>p.id===driver.sessionId);let shift=false;if(s.phase==='running'&&!p.vehicle.started&&!launched.has(driver.sessionId)){shift=true;launched.add(driver.sessionId);}const seq=(seqs.get(driver.sessionId)||0)+1;seqs.set(driver.sessionId,seq);driver.send('input',{seq,throttle:s.phase==='countdown'?.4:1,shift});}},50);
 first.send('ready');second.send('ready');await wait(()=>live.snap.phase==='complete','full race result',45000);
 assert.equal(live.snap.winner,first.snap.winner);assert.ok(live.snap.replay.length>2);assert.ok(live.snap.players.every(p=>p.stats?.raceET>0));assert.equal(live.snap.code,undefined);
 clearInterval(driveTimer);
 console.log('SPECTATOR_TRANSPORT_OK private opt-in, public live list, no leaked codes, two racer seats, '+MAX_SPECTATORS+' viewers, read-only controls, smooth snapshots, forfeit result and independent cleanup');
}finally{clearInterval(driveTimer);for(const r of rooms)try{await r.leave();}catch{}await server.gameServer.gracefullyShutdown(false);}
