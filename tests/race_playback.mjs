import assert from 'node:assert/strict';
import {OpponentBuffer} from '../web/networkMotion.js';
import {RacePlaybackClock} from '../web/racePlaybackClock.js';

function playback(adaptive,{fps=60,oneWay=.15}={}){
 const buffers=[new OpponentBuffer(800),new OpponentBuffer(800)];
 const clock=adaptive?new RacePlaybackClock(800):null;
 for(const b of buffers){b.synchronized=true;if(clock)b.playbackClock=clock;}
 const packets=[];let arrival=0;
 for(let tick=0;tick<200;tick++){
  const t=tick*.05;
  // Ordered WebSocket bursts, including 180 ms without a fresh snapshot.
  arrival=Math.max(arrival+.001,t+oneWay+(tick%12===0?.13:0));
  const players=[0,1].map(i=>({connected:true,restoring:false,finish:null,dnf:false,vehicle:{distance:20+20*t+1.5*t*t+i*.6,speed:20+3*t,rpm:5000,gear:3,started:true}}));
  packets.push({at:arrival,s:{serverTime:t,phase:'running',paused:false,players}});
 }
 let prior=null,stalls=0,maxStep=0,maxError=0;const poses=[{},{}];
 for(let frame=0;frame<9*fps;frame++){
  const now=frame/fps;
  while(packets[0]?.at<=now){const {at,s}=packets.shift();clock?.push(s,at);buffers.forEach((b,i)=>b.push(s.players[i],s,at));}
  buffers.forEach((b,i)=>b.sample(now,poses[i]));
  if(now<oneWay+.6||!Number.isFinite(poses[0].distance))continue;
  assert.ok(poses[1].distance>poses[0].distance,'presentation reverses a close race');
  assert.equal(buffers[0].lastTarget,buffers[1].lastTarget,'lanes have different clocks');
  if(prior!=null){const step=poses[0].distance-prior;assert.ok(step>=-1e-8,'car reverses after a packet burst');if(step<1e-5)stalls++;maxStep=Math.max(maxStep,step);}
  const t=buffers[0].lastTarget;maxError=Math.max(maxError,Math.abs(poses[0].distance-(20+20*t+1.5*t*t)));prior=poses[0].distance;
 }
 return {stalls,maxStep,maxError,delay:clock?.delay};
}
const before=playback(false),after=playback(true);
assert.ok(before.stalls>0,'test must reproduce the reported driving pauses');
assert.ok(after.stalls<before.stalls/2,'adaptive playback does not reduce stalls');
assert.ok(after.maxStep<1.1,'burst arrival teleports a car');
assert.ok(after.maxError<1,'short prediction drifts too far');
for(const fps of [30,60,120])for(const oneWay of [.05,.15,.3]){const r=playback(true,{fps,oneWay});assert.ok(r.maxStep<65/fps,'frame movement spikes');assert.ok(r.maxError<1);}

const clock=new RacePlaybackClock(402);
const snapshot=(time,dist,paused=false)=>({serverTime:time,phase:'running',paused,players:[0,1].map(i=>({connected:true,finish:null,vehicle:{distance:dist+i*.2}}))});
clock.push(snapshot(1,350),1.2);assert.equal(clock.canPredict,true);clock.sample(1.2);
clock.push(snapshot(1.05,358),1.25);assert.equal(clock.canPredict,false,'finish approach must remain authoritative');
assert.ok(clock.sample(2)<=1.05,'predicts crossing during a network gap');
clock.push(snapshot(1.1,360,true),2);assert.equal(clock.sample(2.5),1.1,'paused race keeps moving');
clock.push(snapshot(1,100),3);assert.equal(clock.latest.time,1.1,'stale packet rewinds playback');
assert.ok(clock.gaps.length<=24&&clock.offsets.length<=32);
console.log('DRIVING_PLAYBACK_OK',{before,after},'30/60/120 FPS, 100/300/600 ms RTT, paired order, protected finish and pause');
