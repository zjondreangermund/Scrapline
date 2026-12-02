import assert from 'node:assert/strict';
import {newVehicle,brakeRunout,advanceSteering,LONG_RACE,QUARTER_MILE} from '../web/racePhysics.js';
import {RaceSimulation} from '../multiplayer/RaceSimulation.js';
import {FinishReplay,FINISH_REPLAY_RATE,replayWinnerLabel} from '../web/finishReplay.js';
import {RivalAudio} from '../web/rivalAudio.js';
for(const distance of [LONG_RACE,QUARTER_MILE]){
 const sim=new RaceSimulation(distance);for(const id of ['a','b'])sim.add(id,{car:'golf-mk1'});
 sim.phase='running';sim.elapsed=10;
 for(const p of sim.players){p.vehicle.started=true;p.vehicle.speed=42;p.vehicle.distance=distance-.1;p.throttle=1;p.lastInput=0;}
 sim.step(1/120);const times=sim.players.map(p=>p.finish);assert.ok(times.every(t=>t!==null));assert.equal(sim.phase,'running');
 assert.equal(sim.input('a',{seq:1,throttle:1,shift:false,steer:3}),false);
 for(let i=0;i<1200&&sim.phase!=='complete';i++)sim.step(1/120);
 assert.equal(sim.phase,'complete');assert.deepEqual(sim.players.map(p=>p.finish),times);
 assert.ok(sim.players.every(p=>p.vehicle.distance>distance&&p.vehicle.speed===0));
 const replay=new FinishReplay(distance);for(let i=0;i<180;i++)replay.record(1/60,{distance:distance-45+i*.5,speed:30},{distance:distance-48+i*.5,speed:30});
 assert.ok(replay.start());let duration=0;while(replay.sample(1/60))duration+=1/60;assert.ok(duration>2&&duration<3.2);assert.ok(Math.abs(duration-(replay.frames.at(-1).t-replay.frames[0].t)/FINISH_REPLAY_RATE)<.04);assert.equal(replay.start(),false);
}
const steeringSim=new RaceSimulation();steeringSim.add('a',{car:'golf-mk1'});steeringSim.add('b',{car:'golf-mk1'});steeringSim.phase='running';steeringSim.player('a').vehicle.started=true;steeringSim.player('a').vehicle.speed=20;assert.ok(steeringSim.input('a',{seq:1,throttle:1,shift:false,steer:1}));for(let i=0;i<60;i++)steeringSim.step(1/120);assert.ok(steeringSim.player('a').vehicle.lateral>.2,'server steering must actually move car');
const v=newVehicle();v.started=true;v.speed=35;for(let i=0;i<600;i++)advanceSteering(v,1/120,1);assert.equal(v.lateral,1.25);for(let i=0;i<1200;i++)advanceSteering(v,1/120,-1);assert.equal(v.lateral,-1.25);
for(let i=0;i<1000;i++)brakeRunout(v,1/120);assert.equal(v.speed,0);assert.ok(v.distance>0);
const owner={ctx:null,muted:false,pageActive:true};const voice=new RivalAudio(owner,{synthesis:{}});await voice.prepare();assert.equal(voice.ctx,owner.ctx);voice.clearEngine();
console.log('FINISH_RUNOUT_OK fixed ET, braking, both distances, bounded steering, slow-motion history and shared audio context');

// Complete the long course with actual server-driven physics, not a jump to the finish.
const longRace=new RaceSimulation(LONG_RACE);
for(const id of ['a','b'])longRace.add(id,{car:'golf-mk1',gearbox:'automatic-conversion'});
longRace.ready('a');longRace.ready('b');
let seq=0;
for(let i=0;i<120*100&&longRace.phase!=='complete';i++){
 if(i%6===0){seq++;for(const p of longRace.players)longRace.input(p.id,{seq,throttle:longRace.phase==='countdown'?.43:1,shift:longRace.phase==='running'&&!p.vehicle.started});}
 longRace.step(1/120);
}
assert.equal(longRace.phase,'complete');assert.ok(longRace.players.every(p=>p.finish>0&&p.vehicle.distance>800&&p.vehicle.speed===0));
assert.equal(longRace.snapshot().distance,800);
assert.ok(longRace.players.every(p=>p.vehicle.distance<1234),'runout exceeds road');
// A modest opponent-only gain increase retains attenuation and mute behavior.
const levels=new Map(),bus=[];owner.ctx={currentTime:1};voice.node={parameters:{get:key=>({setTargetAtTime:value=>levels.set(key,value)})}};voice.outputBus={gain:{setTargetAtTime:value=>bus.push(value)}};voice.tick(4000,1,true,25,0);assert.equal(bus.at(-1),.28);voice.tick(4000,1,true,25,30);assert.equal(bus.at(-1),.14);owner.muted=true;voice.tick(4000,1,true);assert.equal(bus.at(-1),0);assert.equal(levels.get('level'),0);owner.muted=false;
console.log('RIVAL_VOLUME_OK modest gain increase, distance attenuation and mute');

assert.equal(FINISH_REPLAY_RATE,.35/2);const limit=QUARTER_MILE,pose=(p,a)=>({p:{distance:p},a:{distance:a}});
assert.equal(replayWinnerLabel(pose(limit-1,limit-2),limit,'p'),'');assert.equal(replayWinnerLabel(pose(limit,limit-1),limit,'p'),'YOU WIN');assert.equal(replayWinnerLabel(pose(limit-1,limit),limit,'a'),'OPPONENT WINS');assert.equal(replayWinnerLabel(pose(limit+1,limit-1),limit,'draw'),'');assert.equal(replayWinnerLabel(pose(limit+1,limit),limit,'draw'),'DRAW');assert.equal(replayWinnerLabel(pose(limit,limit-1),limit,null),'');
console.log('CLEAN_REPLAY_OK double slow motion and official winner revealed at recorded crossing');
