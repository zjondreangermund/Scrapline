import assert from 'node:assert/strict';
import {ServerClock,localRacePhase} from '../web/serverClock.js';
import {RaceSimulation} from '../multiplayer/RaceSimulation.js';
import {vehicleProfile} from '../web/vehicles.js';
const profile=vehicleProfile('golf-mk1'),holding=((profile.launch.min+profile.launch.max)/2-1100)/(7500-1100);
function make(){const sim=new RaceSimulation();sim.add('a',{car:'golf-mk1'});sim.add('b',{car:'golf-mk1',gearbox:'automatic-conversion'});sim.ready('a');sim.ready('b');return sim;}
const baseline=make(),controls=[];let seq=0,peer=0;
for(let tick=0;tick<6000&&baseline.phase!=='complete';tick++){
 const p=baseline.player('a'),v=p.vehicle;const action=baseline.phase==='running'&&(!v.started?baseline.elapsed>=.1:v.rpm>=profile.shift.min&&v.rpm<=profile.shift.max&&v.shiftBlend<=0);
 if(tick%6===0||action){const m={seq:++seq,throttle:!v.started?holding:1,shift:action};controls.push({...m,at:baseline.time,race:baseline.race});baseline.input('a',m);}
 if(tick%6===0)baseline.input('b',{seq:++peer,throttle:!baseline.player('b').vehicle.started?holding:1,shift:baseline.phase==='running'&&!baseline.player('b').vehicle.started});
 baseline.step(1/120);
}
const expected=baseline.player('a');assert.equal(expected.vehicle.launchKind,'perfect');assert.equal(expected.vehicle.stats.shifts.filter(s=>s.quality==='perfect').length,4);
for(const jitter of [0,.04])for(const delay of [.05,.15,.3]){
 const sim=make();sim.setInputLatency('a',delay*2);let index=0,peer=0,rejected=0,lastArrival=0;const arrivals=controls.map(c=>lastArrival=Math.max(lastArrival+.000001,c.at+delay+(c.seq%7===0?jitter:0)));
 for(let tick=0;tick<6000&&sim.phase!=='complete';tick++){
  while(controls[index]&&arrivals[index]<=sim.time+1e-7){if(!sim.input('a',controls[index]))rejected++;index++;}
  if(tick%6===0)sim.input('b',{seq:++peer,throttle:!sim.player('b').vehicle.started?holding:1,shift:sim.phase==='running'&&!sim.player('b').vehicle.started});
  sim.step(1/120);
 }
 const p=sim.player('a');assert.equal(rejected,0);assert.equal(sim.phase,'complete');assert.deepEqual(p.vehicle.stats,expected.vehicle.stats,'latency changes official time or quality');
 assert.equal(p.finish,expected.finish);assert.equal(sim.winner,baseline.winner);
 assert.ok(p.history.length<=84&&p.controls.length<60,'unbounded rollback history');
 const replay=sim.snapshot().replay;assert.ok(replay.length>10&&replay.length<60,'finish replay payload is unbounded');
 const crossing=replay.find(f=>f.vehicles.a.distance>=sim.distance);assert.ok(crossing,'settled replay omits the crossing');
 assert.ok(Math.abs(crossing.t-sim.greenAt-p.finish)<1/120+.0001,'replay crossing disagrees with official ET');
}

// Reject forged quality, stale/future/backwards times and wrong-race commands.
const secured=make();secured.setInputLatency('a',.3);for(let i=0;i<120;i++)secured.step(1/120);
const now=secured.time,m={seq:1,at:now-.1,race:secured.race,throttle:.4,shift:false};
for(const bad of [{...m,at:NaN},{...m,at:Infinity},{...m,at:now+1},{...m,at:now-1},{...m,race:0},{...m,rpm:6400},{...m,quality:'perfect'}])assert.equal(secured.input('a',bad),false);
assert.ok(secured.input('a',m));assert.equal(secured.input('a',m),false);assert.equal(secured.input('a',{...m,seq:2,at:now-.11}),false);
secured.disconnect('b');assert.equal(secured.input('a',{...m,seq:2}),false);assert.equal(secured.player('a').history.length,0);
secured.reconnect('b');secured.resume('b');assert.equal(secured.player('a').history.length,0);
// A shared server green is independent of the arrival of a phase-change packet.
const clock=new ServerClock();assert.equal(clock.now(2000),null);assert.ok(clock.observe(1000,1600,1.3));assert.ok(Math.abs(clock.now(4000)-4)<1e-8);
assert.equal(localRacePhase({phase:'countdown',greenAt:4,paused:false},clock.now(4100)),'running');
assert.equal(localRacePhase({phase:'countdown',greenAt:4,paused:false},3.9),'countdown');
assert.equal(localRacePhase({phase:'countdown',greenAt:4,paused:true},4.1),'countdown');
assert.equal(clock.observe(1000,999,1),false);
console.log('LATENCY_CONTROLS_OK identical perfect launch/shifts and official ET at 100/300/600 ms RTT; bounded history, settled replay, stale/future/forged input rejection and synchronized green');

// Compensation preserves the narrow skill windows: a genuinely late press loses
// its perfect rating even though it also arrives over a delayed connection.
const wrong=controls.map(c=>({...c}));const second=wrong.filter(c=>c.shift)[1];second.at+=.3;
wrong.sort((a,b)=>a.at-b.at||a.seq-b.seq);wrong.forEach((c,i)=>c.seq=i+1);
const late=make();late.setInputLatency('a',.3);let cursor=0,peerSeq=0;
for(let tick=0;tick<1000;tick++){
 while(wrong[cursor]&&wrong[cursor].at+.15<=late.time+1e-8)late.input('a',wrong[cursor++]);
 if(tick%6===0)late.input('b',{seq:++peerSeq,throttle:1,shift:late.phase==='running'&&!late.player('b').vehicle.started});
 late.step(1/120);
}
assert.equal(late.player('a').vehicle.stats.launch,'perfect');assert.notEqual(late.player('a').vehicle.stats.shifts[0].quality,'perfect','compensation awards a free perfect shift');
console.log('SKILL_WINDOWS_OK delayed late shift remains non-perfect; no wider or automatic perfect window');

// Two packets can arrive between physics ticks. Replaying the heartbeat must
// preserve an earlier launch waiting at that same authoritative tick boundary.
const burst=make();burst.setInputLatency('a',.2);while(burst.phase!=='running')burst.step(1/120);
const stamp=burst.time;
assert.ok(burst.input('a',{seq:1,at:stamp+.01,race:burst.race,throttle:.4,shift:true}));
assert.ok(burst.input('a',{seq:2,at:stamp+.015,race:burst.race,throttle:.4,shift:false}));
burst.step(1/120);assert.equal(burst.player('a').vehicle.started,true,'heartbeat cancels pending launch');assert.equal(burst.player('a').ack,2);
assert.equal(burst.events.filter(e=>e.type==='launch').length,1);
console.log('TIMED_BURST_OK heartbeat preserves a same-tick launch exactly once');
