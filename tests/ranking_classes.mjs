import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {rankingClass,recordClass} from '../web/rankingClasses.js';
import {RankingStore} from '../multiplayer/rankings.js';
import {RaceSimulation} from '../multiplayer/RaceSimulation.js';
import {vehicleProfile,canAutoShift} from '../web/vehicles.js';
import {tuneVehicle} from '../web/racePhysics.js';
assert.equal(rankingClass({car:'golf-mk1',gearbox:'factory'}),'stock');
assert.equal(rankingClass({car:'golf-mk1',paint:'#ff0000',rimStyle:'race',tuning:{}}),'stock','cosmetics do not change class');
for(const config of [{engineMods:{ecu:'sport'}},{gearbox:'manual-5'},{tuning:{ignition:5100}},{tuning:{gearRatios:[4900]}}])assert.equal(rankingClass({car:'golf-mk1',...config}),'tuned');
assert.equal(rankingClass({car:'golf-mk1',engineMods:{swap:'toyota-2jz'}}),'open');
assert.equal(recordClass({engine:'stock',gearbox:'factory',parts:{}}),'legacy','old sliders cannot prove Stock');assert.equal(recordClass({engine:'stock',parts:{ecu:'sport'}}),'tuned');assert.equal(recordClass({engine:'toyota-2jz'}),'open');
function measured(config){const sim=new RaceSimulation(402.336),profile=vehicleProfile(config.car,config.engineMods,config.gearbox),t=tuneVehicle(profile.drivetrain),auto=canAutoShift(profile,config.gearbox);for(const id of ['a','b']){sim.add(id,{...config,name:'Sleeper'});sim.ready(id);}let seq=0;
 for(let i=0;i<20000&&sim.phase!=='complete';i++){for(const p of sim.players)sim.input(p.id,{seq:++seq,throttle:sim.phase==='countdown'?((profile.launch.min+profile.launch.max)/2-t.idle)/(t.limiter-t.idle):1,shift:sim.phase==='running'&&(!p.vehicle.started?sim.elapsed>.1:!auto&&p.vehicle.rpm>=profile.shift.min&&p.vehicle.shiftBlend<=0)});sim.step(1/120);}const snapshot=sim.snapshot();assert.equal(snapshot.reason,'Server-verified finish');assert.ok(snapshot.players[0].stats.finished);return {player:snapshot.players[0],snapshot};}
const dir=await mkdtemp(join(tmpdir(),'ranking-classes-')),store=new RankingStore(dir),owner={id:'sleeper'};
try{
 const stock=measured({car:'golf-mk1',gearbox:'factory'}),tuned=measured({car:'golf-mk1',gearbox:'factory',tuning:{ignition:10000}}),open=measured({car:'golf-mk1',gearbox:'automatic-conversion',engineMods:{swap:'toyota-2jz'}}),otherCar=measured({car:'bmw-m4-f82'});
 for(const [i,run] of [stock,tuned,open,otherCar].entries())assert.equal(await store.record({...run,owner,instance:'classes-'+i}),true);
 const all={period:'all',metric:'quarter'};assert.equal((await store.query(all)).total,1,'one racer despite multiple cars and builds');assert.equal((await store.query({...all,view:'cars'})).total,2,'car view retains separate models');
 for(const classId of ['stock','tuned','open']){const board=await store.query({...all,class:classId},owner);assert.equal(board.total,1);assert.equal(board.rows[0].classId,classId);assert.equal(board.me.playerId,owner.id);}
 assert.equal((await store.query({...all,class:'stock',car:'golf-mk1'})).rows[0].seconds,stock.player.stats.splits.quarter,'faster tuning cannot erase Stock best');
 assert.equal((await store.query({...all,class:'open',drivetrain:'AWD'})).total,0);
 const data=await store.load();for(const r of Object.values(data.runs))if(r.classId==='stock')delete r.classId;await store.write(data);
 assert.equal((await store.query({...all,class:'stock'})).total,0);assert.equal((await store.query({...all,class:'legacy'})).total,1);assert.equal((await store.query(all)).total,1,'legacy migration does not duplicate racer');
 assert.equal((await new RankingStore(dir).query({...all,view:'cars'})).total,2);
 console.log('RANKING_CLASSES_OK measured multi-car runs, one racer default, car view, server build classes, separate Stock/Tuned bests, drivetrain filters and conservative legacy records');
}finally{await rm(dir,{recursive:true,force:true});}
