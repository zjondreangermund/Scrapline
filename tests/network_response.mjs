import assert from 'node:assert/strict';
import {PredictedCar,OpponentBuffer} from '../web/networkMotion.js';
import {RaceSimulation} from '../multiplayer/RaceSimulation.js';
import {newVehicle,beginLaunch} from '../web/racePhysics.js';
import {vehicleProfile} from '../web/vehicles.js';
const config={car:'golf-mk1',gearbox:'factory'},profile=vehicleProfile(config.car);
const v=newVehicle();v.rpm=3700;beginLaunch(v,'perfect');v.speed=12;v.rpm=6400;
const player={id:'a',config,ack:0,seq:0,connected:true,restoring:false,throttle:1,finish:null,dnf:false,vehicle:{...v}},snapshot={phase:'running',paused:false,elapsed:3,serverTime:3,race:1};
const predicted=new PredictedCar(config);predicted.reconcile(player,snapshot);predicted.command(1,1,true);let clicks=0;
predicted.advance(1/60,'running',3,e=>{if(e.type==='shift')clicks++});assert.equal(predicted.vehicle.gear,2,'shift waits for a round-trip');assert.equal(clicks,1);const moved=predicted.vehicle.distance;predicted.advance(.05,'running',3);assert.ok(predicted.vehicle.distance>moved,'local movement waits for next snapshot');assert.equal(clicks,1);
// A heartbeat cannot re-label an earlier shift and cause a replayed double shift.
const queued=new PredictedCar(config);queued.reconcile(player,snapshot);queued.command(1,1,true);queued.command(2,1,false);queued.advance(1/60,'running',3);const accepted={...player,ack:1,vehicle:{...queued.vehicle,gear:2,shiftBlend:0}};queued.reconcile(accepted,snapshot);assert.equal(queued.vehicle.gear,2,'acknowledged shift replayed as a second shift');
// Timestamp buffering remains monotonic with 150 ms one-way latency, bursty
// arrivals and a 120 ms gap; it does not restart interpolation on each packet.
const buffer=new OpponentBuffer(),out={};let previous=0,worstStep=0;
const arrivals=[0,.05,.16,.17,.20,.32,.33,.35,.40,.45];let next=0;
for(let now=.15;now<.75;now+=1/120){while(next<arrivals.length&&arrivals[next]+.15<=now){const t=next*.05;buffer.push({vehicle:{distance:t*25,speed:25,rpm:4000,gear:2,started:true}},{serverTime:t},arrivals[next]+.15);next++;}buffer.sample(now,out);if(Number.isFinite(out.distance)){assert.ok(out.distance>=previous-1e-6,'opponent rewinds with a late packet');worstStep=Math.max(worstStep,out.distance-previous);previous=out.distance;}}
assert.ok(worstStep<2,'opponent still jumps between packets');const last=out.distance;buffer.sample(2,out);assert.ok(out.distance<=.45*25+25*.15+.01,'extrapolation is unbounded');
// Real authoritative state acknowledgements are applied after a physics step.
const sim=new RaceSimulation();sim.add('a',config);sim.add('b',config);sim.ready('a');sim.ready('b');sim.input('a',{seq:1,throttle:.4,shift:false});assert.equal(sim.player('a').ack,-1);sim.step(1/120);assert.equal(sim.player('a').ack,1);const wire=sim.snapshot('123456');assert.ok(wire.serverTime>0);assert.ok(Object.hasOwn(wire.players[0].vehicle,'shiftPenalty'));assert.ok(Object.hasOwn(wire.players[0].vehicle,'launchAge'));
sim.disconnect('a');const stopped=new PredictedCar(config);stopped.reconcile(sim.snapshot().players[0],{...snapshot,paused:true});const before=stopped.vehicle.distance;stopped.command(9,1,true);stopped.advance(.05,'running',3);assert.equal(stopped.vehicle.distance,before,'prediction moves during a disconnected pause');
console.log('NETWORK_RESPONSE_OK immediate local shift/motion, processed ACK replay, no double shift, timestamp jitter buffer, bounded extrapolation, pause');
// Sustained prediction/reconciliation with a 300 ms round-trip and jitter.
const auto={...config,gearbox:'automatic-conversion'},authority=new RaceSimulation();authority.add('a',auto);authority.add('b',auto);authority.phase='running';authority.race=1;authority.countdown=0;
for(const p of authority.players){p.vehicle.rpm=3700;beginLaunch(p.vehicle,'perfect');p.vehicle.speed=8;}
const local=new PredictedCar(auto);local.reconcile(authority.snapshot().players[0],authority.snapshot());const commands=[],packets=[];let seq=0,peerSeq=0,previousDisplay=0,maxError=0,lastArrival=0,corrections=0;
for(let frame=0;frame<480;frame++){
 const now=frame/60;
 if(frame%3===0){const input={seq:++seq,throttle:1,shift:false};local.command(input.seq,1);commands.push({at:now+.15,input});}
 for(let sub=0;sub<2;sub++){
  const time=now+sub/120;while(commands[0]?.at<=time)authority.input('a',commands.shift().input);
  authority.input('b',{seq:++peerSeq,throttle:1,shift:false});authority.step(1/120);
 }
 if(frame%3===0){const jitter=[0,.025,0,.075][frame/3%4];lastArrival=Math.max(lastArrival+.001,now+.15+jitter);packets.push({at:lastArrival,s:authority.snapshot()});}
 while(packets[0]?.at<=now){const {s}=packets.shift();local.reconcile(s.players[0],s);corrections++;}
 local.advance(1/60,'running',now);const shown=local.distance();assert.ok(shown>=previousDisplay-1e-7,'own car rewinds during jitter');previousDisplay=shown;maxError=Math.max(maxError,Math.abs(shown-authority.players[0].vehicle.distance));
}
assert.ok(corrections>100);assert.ok(maxError<12,'prediction diverges from authority: '+maxError);assert.ok(local.frames.length<=240);
console.log('PREDICTION_300MS_RTT_OK', {corrections,maxPositionErrorMeters:maxError.toFixed(2)});
const slowFrame=new PredictedCar(config),fastFrames=new PredictedCar(config);for(const p of [slowFrame,fastFrames]){p.reconcile(player,snapshot);p.command(1,1);}slowFrame.advance(.1,'running',3);for(let i=0;i<6;i++)fastFrames.advance(1/60,'running',3);assert.ok(Math.abs(slowFrame.vehicle.distance-fastFrames.vehicle.distance)<1e-9,'low FPS slows predicted physics');console.log('PREDICTION_FRAME_RATE_OK 10 FPS matches 60 FPS');
// A long one-way mobile delay must retain more than the old 48 replay ticks.
const longQueue=new PredictedCar(auto);longQueue.reconcile(player,snapshot);
for(let i=0;i<100;i++){longQueue.command(i+1,1);longQueue.advance(1/120,'running',3);}
longQueue.reconcile({...player,ack:1},snapshot);assert.ok(longQueue.frames.length>48,'mobile replay history was truncated to 400ms');
// Finished cars brake continuously between packets instead of moving at 20 Hz.
const runout=new PredictedCar(config);runout.reconcile({...player,finish:12,vehicle:{...v,distance:403,speed:40}},snapshot);const start=runout.distance();for(let i=0;i<6;i++){const before=runout.distance();runout.advance(1/60,'running',12);assert.ok(runout.distance()>before,'runout waits for next packet');}assert.ok(runout.vehicle.speed<40);assert.ok(runout.distance()>start);
// Late position corrections cannot teleport or rewind a cruising opponent.
const smooth=new OpponentBuffer(800),shown={};let prior=null,maxStep=0;for(let frame=0;frame<180;frame++){const now=frame/60;if(frame%3===0){const t=now-.15,correction=frame===90?5:0;smooth.push({vehicle:{distance:Math.max(0,t*40+correction),speed:40,rpm:5000,gear:3,started:true}},{serverTime:t},now);}smooth.sample(now,shown);if(prior!=null){assert.ok(shown.distance>=prior);maxStep=Math.max(maxStep,shown.distance-prior);}prior=shown.distance;}assert.ok(maxStep<1.3,'packet correction teleported opponent: '+maxStep);
console.log('MOBILE_MOTION_OK 800ms replay history, continuous finish braking and bounded frame corrections', {maxStep});
// Reconciliation must not hold the local car still while an offset decays.
const corrected=new PredictedCar(config);corrected.reconcile({...player,vehicle:{...v,distance:20,speed:25}},snapshot);corrected.distance();corrected.reconcile({...player,vehicle:{...v,distance:10,speed:25}},snapshot);for(let i=0;i<20;i++){const before=corrected.distance();corrected.advance(1/60,'running',3);assert.ok(corrected.distance()>before,'local correction freezes the car');}
smooth.push({vehicle:{distance:120,speed:40,rpm:5000,gear:3,started:true}},{serverTime:3,paused:true},3.2);smooth.sample(3.4,shown);assert.equal(shown.distance,120);smooth.sample(4,shown);assert.equal(shown.distance,120,'paused rival keeps extrapolating');
// Close finishes must show the same order for either client despite packet jitter.
const pair=[new OpponentBuffer(),new OpponentBuffer()];pair.forEach(b=>b.synchronized=true);
let poses=[{},{}];
for(let frame=0;frame<180;frame++){
 const now=frame/60;
 if(frame%3===0){const t=now-.15,jitter=[0,.03,.01,.06][frame/3%4];for(let i=0;i<2;i++)pair[i].push({vehicle:{distance:390+t*30+i*.6,speed:30,started:true,rpm:5000,gear:3}},{serverTime:t},now+jitter);}
 poses=pair.map((b,i)=>b.sample(now,poses[i]));
 assert.ok(poses[1].distance>poses[0].distance,'shared playback reverses official running order');
 assert.equal(pair[0].lastTarget,pair[1].lastTarget,'cars rendered on different server ticks');
}
const {FinishReplay}=await import('../web/finishReplay.js');
const replay=new FinishReplay(402);
for(let tick=0;tick<70;tick++){const t=tick*.05;replay.record(.05,{distance:380+t*30,speed:30},{distance:380.6+t*30,speed:30});}
assert.ok(replay.start());let lastFrame=replay.sample(0),count=0;
while(true){const frame=replay.sample(1/60);if(!frame)break;assert.ok(frame.p.distance>lastFrame.p.distance&&frame.a.distance>lastFrame.a.distance,'one replay car freezes');assert.ok(frame.a.distance>frame.p.distance,'replay reverses winner');lastFrame=frame;count++;}
assert.ok(count>100);
console.log('PAIRED_FINISH_OK shared clock, close winner preserved, both replay cars continuous');
