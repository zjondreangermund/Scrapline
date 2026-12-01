import assert from 'node:assert/strict';
import {PredictedCar} from '../web/networkMotion.js';
import {RaceSimulation} from '../multiplayer/RaceSimulation.js';
import {advanceFreeRev,beginLaunch} from '../web/racePhysics.js';

// Real server simulation with 600 ms RTT, delayed bursts and rapid pedal changes.
// Gauge response must match local engine physics even before throttle is ACKed.
for(const fps of [30,60,120])for(const phase of ['waiting','countdown','running']){
 const sim=new RaceSimulation(),config={car:'golf-mk1',gearbox:'factory'};
 sim.add('a',config);sim.add('b',config);sim.phase=phase;sim.countdown=100;
 const p=new PredictedCar(config);p.reconcile(sim.snapshot().players[0],sim.snapshot());
 const reference={rpm:p.vehicle.rpm,tune:p.vehicle.tune},inputs=[],packets=[];
 let seq=0,arrival=0,maxError=0;
 for(let frame=0;frame<fps*6;frame++){
  const now=frame/fps,dt=1/fps,throttle=Math.floor(now/.4)%2===0?1:0;
  const input={seq:++seq,throttle,shift:false};p.command(seq,throttle);inputs.push({at:now+.3,input});
  while(inputs[0]?.at<=now)sim.input('a',inputs.shift().input);
  for(let sub=0;sub<120/fps;sub++)sim.step(1/120);
  if(frame%Math.round(fps/10)===0){arrival=Math.max(arrival+.001,now+.3+(frame%fps===0?.18:0));packets.push({at:arrival,s:sim.snapshot()});}
  while(packets[0]?.at<=now){const {s}=packets.shift(),shown=p.rpm();p.reconcile(s.players[0],s);assert.ok(Math.abs(p.rpm()-shown)<1e-6,'late packet moves the free-rev needle');}
  p.advance(dt,phase,now);advanceFreeRev(reference,dt,throttle);
  maxError=Math.max(maxError,Math.abs(p.rpm()-reference.rpm));
 }
 assert.ok(maxError<1e-6,`${fps} FPS ${phase} gauge waits for server: ${maxError}`);
}
// A correction beyond the previous 700 RPM cap must not snap the driving gauge.
const p=new PredictedCar({car:'golf-mk1'}),s={phase:'running',paused:false,elapsed:2,serverTime:2};
beginLaunch(p.vehicle,'perfect');p.vehicle.rpm=6000;p.vehicle.speed=30;
const player={connected:true,finish:null,ack:100,vehicle:{...p.vehicle}};
p.reconcile(player,s);const before=p.rpm();
p.reconcile({...player,vehicle:{...player.vehicle,rpm:3500}},s);
assert.equal(p.rpm(),before,'high-latency correction snaps driving RPM');
// A local shift must shed an old-gear correction immediately; engine shiftBlend
// provides the physical RPM drop, without a second CSS or network lag.
p.vehicle.rpm=6400;p.vehicle.shiftBlend=0;p.rpmOffset=800;p.command(101,1,true);p.advance(1/60,'running',2);
assert.equal(p.vehicle.gear,2);assert.equal(p.rpmOffset,0);
p.reconcile({...player,vehicle:{...player.vehicle,rpm:2000}},{...s,paused:true});
const paused=p.rpm();p.command(102,1);p.advance(.1,'running',3);assert.equal(p.rpm(),paused,'paused gauge runs away');
p.reset();assert.equal(p.localRev,null);assert.equal(p.freeRevDisplay,false);
console.log('ONLINE_REVS_OK local pedal at 30/60/120 FPS with 600 ms RTT and 180 ms bursts, continuous driving corrections, shift and pause');
