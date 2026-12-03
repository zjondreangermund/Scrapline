import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {Client} from '@colyseus/sdk';
import {startServer} from '../server.mjs';
import {tuningSetup,tunedDrivetrain} from '../web/raceTuning.js';
const server=await startServer({listenPort:0,signals:false}),sdk=new Client('http://localhost:'+server.port),rooms=[];
const wait=async fn=>{for(let i=0;i<200;i++){if(fn())return;await delay(20);}throw Error('Timed out');};
const connect=async(name,car)=>{const r=await sdk.joinOrCreate('online',{name,car,meet:true,paint:'#224466',tuning:{finalDrive:7000}});rooms.push(r);r.onMessage('identity',()=>{});r.onMessage('players',ps=>r.ps=ps);r.onMessage('races',rs=>r.races=rs);r.onMessage('challenge',q=>r.invite=q);r.onMessage('notice',q=>r.notice=q);r.onMessage('accepted',q=>r.accepted=q);r.send('sync');return r;};
try{
 const a=await connect('Host','golf-mk1'),b=await connect('Guest','supra-mk4');await wait(()=>a.ps?.length===2);assert.equal(a.roomId,b.roomId);assert.equal(a.ps.find(p=>p.id===b.sessionId).car,'supra-mk4');const parked=a.ps.find(p=>p.id===b.sessionId);assert.equal(parked.meet,true);assert.equal(parked.display.paint,'#224466');assert.equal(parked.display.tuning,undefined);b.send('profile',{name:'Guest',car:'supra-mk4',meet:false,paint:'#ff0000'});await wait(()=>a.ps.find(p=>p.id===b.sessionId)?.meet===false);assert.equal(a.ps.find(p=>p.id===b.sessionId).display.paint,'#ff0000');assert.equal(a.ps.find(p=>p.id===b.sessionId).activity,'garage');
 a.send('challenge',{to:b.sessionId,distance:800});await wait(()=>b.invite);b.send('answer',{id:b.invite.id,accept:false});await wait(()=>a.notice==='Challenge rejected.');assert.equal(a.accepted,undefined);
 await delay(5100);b.invite=null;a.send('challenge',{to:b.sessionId,distance:800});await wait(()=>b.invite);a.send('answer',{id:b.invite.id,accept:true});await delay(50);assert.equal(a.accepted,undefined,'sender cannot accept own challenge');b.send('answer',{id:b.invite.id,accept:true});await wait(()=>a.accepted&&b.accepted);assert.equal(a.accepted.code,b.accepted.code);
 await assert.rejects(sdk.joinById(a.accepted.code,{code:a.accepted.code,car:'golf-mk1'}),/private/);
 for(const [lobby,name,car] of [[a,'Host','golf-mk1'],[b,'Guest','supra-mk4']]){const q=lobby.accepted,r=await sdk.joinById(q.code,{...q,car,name,tuning:{finalDrive:4321}});r.onMessage('snapshot',s=>r.snap=s);r.onMessage('event',()=>{});r.send('sync');rooms.push(r);await wait(()=>r.snap);assert.equal(r.snap.distance,800);assert.equal(r.snap.players.find(p=>p.id===r.sessionId).config.tuning.finalDrive,4321);}
 await wait(()=>a.races?.some(r=>r.players.length===2));assert.ok(!JSON.stringify(a.races).includes(a.accepted.code),'public list leaks challenge code');
 await b.leave();await wait(()=>a.ps?.length===1);
 assert.deepEqual(tuningSetup({finalDrive:'short',powerBand:'high',clutch:'quick'}),{...tuningSetup({}),finalDrive:0,powerBand:10000,tyres:5000,clutch:10000});assert.equal(tuningSetup({tyres:4321.1}).tyres,4321);assert.equal(tuningSetup({tyres:Infinity}).tyres,5000);const c={gears:[40,80],maxSpeed:200,shiftSeconds:.3};assert.ok(tunedDrivetrain(c,{finalDrive:4321}).maxSpeed<tunedDrivetrain(c,{finalDrive:4322}).maxSpeed);
 console.log('ONLINE_RACERS_OK presence, names/cars, rejection, recipient-only acceptance, private race, distance, exact tuning, disconnect cleanup');
}finally{for(const r of rooms)try{await r.leave();}catch{}await server.gameServer.gracefullyShutdown(false);}
