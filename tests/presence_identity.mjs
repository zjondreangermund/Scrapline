import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {Client} from '@colyseus/sdk';
import {startServer} from '../server.mjs';
const directory=await mkdtemp(join(tmpdir(),'presence-identity-')),server=await startServer({listenPort:0,signals:false,garageDirectory:directory}),base='http://localhost:'+server.port,rooms=[];
const wait=async fn=>{for(let i=0;i<300;i++){if(fn())return;await delay(20);}throw Error('Presence update timed out');};
const cookie=async()=>{const r=await fetch(base+'/api/garage/session',{method:'POST',headers:{'Content-Type':'application/json','X-CRANK-Garage':'1'},body:'{}'});assert.equal(r.status,200);return r.headers.getSetCookie()[0].split(';')[0];};
async function connect(cookie,activity,extra={}){const sdk=new Client(base);if(cookie)sdk.http.options.headers={Cookie:cookie};const r=await sdk.joinOrCreate('online',{car:'golf-mk1',name:'Sleeper',registered:true,activity,meet:activity==='meet',...extra});rooms.push(r);r.onMessage('identity',p=>r.self=p.id);r.onMessage('players',ps=>r.players=ps);r.onMessage('races',()=>{});r.onMessage('communityHistory',()=>{});r.onMessage('challenge',q=>r.invite=q);r.onMessage('accepted',q=>r.accepted=q);r.onMessage('notice',n=>r.notice=n);r.send('sync');return r;}
try{
 const owner=await cookie(),a=await connect(owner,'garage'),b=await connect(owner,'meet'),c=await connect(await cookie(),'garage');
 await wait(()=>a.players?.length===2&&b.self&&c.self);assert.equal(a.self,b.self,'browser and APK share a garage identity');assert.notEqual(a.self,c.self,'same display name is not an identity');assert.equal(a.players.filter(p=>p.id===a.self).length,1);assert.equal(a.players.find(p=>p.id===a.self).activity,'meet');assert.equal(a.players.find(p=>p.id===a.self).sessionId,undefined);
 b.send('challenge',{to:a.self});await wait(()=>b.notice==='That racer is unavailable.');
 c.send('challenge',{to:a.self,distance:800});await wait(()=>b.invite);assert.equal(a.invite,undefined,'challenge routes to active meet connection');b.send('answer',{id:b.invite.id,accept:false});await wait(()=>c.notice==='Challenge rejected.');
 const forged=await connect(null,'garage',{id:a.self,ownerId:a.self});await wait(()=>a.players?.length===3);assert.notEqual(forged.self,a.self,'client cannot claim another garage');
 await b.leave();await wait(()=>a.players?.find(p=>p.id===a.self)?.activity==='garage');assert.equal(a.players.filter(p=>p.id===a.self).length,1,'remaining connection retains identity');
 // An active race on either connection prevents an idle tab from accepting a new challenge.
 await delay(550);a.send('profile',{car:'golf-mk1',name:'Sleeper',busy:true,activity:'online'});await wait(()=>c.players?.find(p=>p.id===a.self)?.busy);c.send('challenge',{to:a.self});await wait(()=>c.notice==='That racer is unavailable.');
 await delay(550);a.send('profile',{car:'golf-mk1',name:'Sleeper',busy:false,activity:'garage'});await wait(()=>c.players?.find(p=>p.id===a.self)?.busy===false);const second=await connect(owner,'meet');await wait(()=>a.players?.find(p=>p.id===a.self)?.activity==='meet');a.send('challenge',{to:c.self,distance:800});await wait(()=>c.invite);c.send('answer',{id:c.invite.id,accept:true});await wait(()=>a.accepted&&c.accepted);assert.equal(a.accepted.code,c.accepted.code);assert.equal(second.accepted,undefined,'accepted race belongs to the initiating connection');
 console.log('PRESENCE_IDENTITY_OK authenticated multi-device dedup, distinct same-name players, stable identity, active challenge routing, self/spoof rejection, busy status and disconnect');
}finally{for(const r of rooms)await r.leave().catch(()=>{});await server.gameServer.gracefullyShutdown(false);await rm(directory,{recursive:true,force:true});}
