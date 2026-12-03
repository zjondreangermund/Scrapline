import assert from 'node:assert/strict';
import {mkdtemp,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {RankingStore} from '../multiplayer/rankings.js';
import {RaceSimulation} from '../multiplayer/RaceSimulation.js';
import {vehicleProfile} from '../web/vehicles.js';
import {tuneVehicle} from '../web/racePhysics.js';
import {rankingMonth} from '../web/rankingMetrics.js';
function run(car='golf-mk1',mods={},distance=402.336){const sim=new RaceSimulation(distance);for(const id of ['human','other'])sim.add(id,{car,engineMods:mods,name:id==='human'?'Test Racer':'Other',gearbox:'automatic-conversion'});sim.ready('human');sim.ready('other');let seq=0;for(let i=0;i<16000&&sim.phase!=='complete';i++){for(const p of sim.players){const profile=vehicleProfile(car,mods,'automatic-conversion'),t=tuneVehicle(profile.drivetrain);sim.input(p.id,{seq:++seq,throttle:sim.phase==='countdown'?((profile.launch.min+profile.launch.max)/2-t.idle)/(t.limiter-t.idle):1,shift:sim.phase==='running'&&!p.vehicle.started&&sim.elapsed>.1});}sim.step(1/120);}const snap=sim.snapshot('123456');assert.equal(snap.phase,'complete');assert.ok(snap.players[0].stats.finished);return {player:snap.players[0],snapshot:snap};}
const directory=await mkdtemp(join(tmpdir(),'ranking-store-'));let now=new Date('2026-11-20T12:00:00Z');const store=new RankingStore(directory,{now:()=>now}),owner={id:'public-test-player'};
try{
 const stock=run(),fast=run('golf-mk1',{swap:'toyota-2jz',intake:'race',ecu:'race',exhaust:'race'},800);
 assert.equal(await store.record({...stock,owner,instance:'stock-nov'}),true);assert.equal(await store.record({...stock,owner,instance:'stock-nov'}),false);assert.equal(await store.record({...fast,owner,instance:'swap-nov'}),true);
 let board=await store.query({period:'all',metric:'quarter'},owner);assert.equal(board.total,1,'one best entry per racer');assert.equal(board.me.id,board.rows[0].id);assert.equal(board.rows[0].seconds,Math.min(stock.player.stats.splits.quarter,fast.player.stats.splits.quarter));assert.equal((await store.query({period:'all',engine:'stock'})).rows[0].seconds,stock.player.stats.splits.quarter);assert.equal((await store.query({period:'all',engine:'toyota-2jz'})).rows[0].seconds,fast.player.stats.splits.quarter);assert.equal((await store.query({period:'all',make:'Honda'})).total,0);assert.equal((await store.query({period:'all',search:'test racer'})).total,1);
 now=new Date('2026-12-03T12:00:00Z');assert.equal((await store.query({period:'current'})).total,0);assert.equal((await store.query({period:'previous'})).total,1);assert.equal(await store.record({...stock,owner,instance:'stock-dec'}),true);assert.equal((await store.query({period:'current'})).rows[0].seconds,stock.player.stats.splits.quarter);assert.equal((await store.query({period:'all',metric:'eightHundred'})).rows[0].seconds,fast.player.stats.splits.eightHundred);assert.equal((await store.query({period:'all',distance:'402.336',metric:'eightHundred'})).total,0,'unachieved metrics must not be invented');
 assert.equal(await store.record({...stock,owner,instance:'forfeit',snapshot:{...stock.snapshot,reason:'Opponent left'}}),false);assert.equal(await store.record({...stock,owner,instance:'dnf',player:{...stock.player,dnf:true}}),false);assert.equal(await store.record({...stock,owner:null,instance:'anonymous'}),false);
 const restarted=new RankingStore(directory,{now:()=>now});assert.deepEqual(await restarted.query({period:'all',metric:'quarter'},owner),await store.query({period:'all',metric:'quarter'},owner));assert.deepEqual((await readdir(directory)).filter(n=>n.endsWith('.tmp')),[]);assert.equal(rankingMonth(new Date('2026-11-30T22:05:00Z')),'2026-12','Namibia month boundary');
 console.log('RANKINGS_STORE_OK actual simulated measurements, monthly/all-time bests, filters, one racer row, missing metrics, forfeit rejection and restart persistence');
}finally{await rm(directory,{recursive:true,force:true});}
