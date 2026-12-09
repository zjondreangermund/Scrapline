import assert from 'node:assert/strict';
import {RaceSimulation} from '../multiplayer/RaceSimulation.js';
import {PredictedCar,localPresentation} from '../web/networkMotion.js';
import {vehicleProfile} from '../web/vehicles.js';
for(const jitter of [0,.04])for(const fps of [30,60,120])for(const delay of [.05,.15,.3]){
 const config={car:'golf-mk1'},profile=vehicleProfile(config.car),holding=((profile.launch.min+profile.launch.max)/2-1100)/6400,sim=new RaceSimulation();sim.add('a',config);sim.add('b',{...config,gearbox:'automatic-conversion'});sim.ready('a');sim.ready('b');sim.setInputLatency('a',delay*2);
 const local=new PredictedCar(config);local.timestamped=true;local.reconcile(sim.snapshot().players[0],sim.snapshot());const cmds=[],packets=[];let seq=0,peer=0,maxError=0,displayTriggers=[],lastCommandAt=0,lastPacketAt=0;
 for(let frame=0;frame<24*fps&&sim.phase!=='complete';frame++){
  const now=sim.time,phase=now>=4?'running':'countdown',elapsed=Math.max(0,now-4);
  while(packets[0]?.at<=now){const {s}=packets.shift();local.reconcile(s.players[0],s);}
  const action=phase==='running'&&!local.finished&&(!local.vehicle.started?elapsed>=.1:local.vehicle.gear<local.vehicle.tune.gears.length-1&&local.rpm()>=profile.shift.min+20&&local.rpm()<=profile.shift.max&&local.vehicle.shiftBlend<=0);
  const throttle=!local.vehicle.started?holding:1;
  if(frame%Math.round(fps*.05)===0||action){const m={seq:++seq,at:now,race:sim.race,throttle,shift:action};if(action)displayTriggers.push({rpm:local.rpm(),raw:local.vehicle.rpm,gear:local.vehicle.gear,now});lastCommandAt=Math.max(lastCommandAt+.000001,now+delay+(seq%7===0?jitter:0));cmds.push({at:lastCommandAt,m});local.command(seq,throttle,action,0,false,now);}
  local.advance(1/fps,phase,elapsed,()=>{},now+1/fps);
  while(cmds[0]?.at<=now+1e-8){const {m}=cmds.shift();sim.input('a',m);}
  if(frame%Math.round(fps*.05)===0)sim.input('b',{seq:++peer,throttle,shift:phase==='running'&&!sim.player('b').vehicle.started});
  for(let k=0;k<120/fps;k++)sim.step(1/120);
  if(frame%Math.round(fps*.05)===0){lastPacketAt=Math.max(lastPacketAt+.000001,sim.time+delay+(frame%fps===0?jitter:0));packets.push({at:lastPacketAt,s:sim.snapshot()});}
  maxError=Math.max(maxError,Math.abs(local.vehicle.distance-sim.player('a').vehicle.distance));
 }
 const stats=sim.player('a').vehicle.stats;assert.equal(stats.launch,'perfect');assert.ok(stats.reaction<.2);
 assert.equal(stats.shifts.length,4);assert.ok(stats.shifts.every(s=>s.quality==='perfect'),'visible perfect revs judged differently by server');
 assert.equal(displayTriggers.length,5,'local action got replayed twice: '+JSON.stringify(displayTriggers));assert.deepEqual(displayTriggers.map(t=>t.gear),[1,1,2,3,4],'one launch and one shift per available gear');
 assert.ok(maxError<22,'unbounded local prediction');
}
console.log('LOCAL_RACE_INPUT_OK immediate local launch and four displayed perfect shifts agree with authority at 100/300/600 ms RTT and 30/60/120 FPS');

for(const limit of [402.336,800]){
 let previous=0;
 for(let own=0;own<limit+10;own+=.5){const other=own+.6,predicted=own+8,{offset,weight}=localPresentation(predicted,own,other,limit);
  assert.ok(Math.abs(((other+offset)-(own+offset))-.6)<1e-9,'local camera anchor changes race order');
  assert.ok(own+offset>=previous,'finish blend rewinds car');previous=own+offset;
  if(other>=limit-25)assert.equal(offset,0,'local prediction changes finish crossing');
  if(Math.max(predicted,other)<limit-85)assert.ok(Math.abs(own+offset-predicted)<1e-9,'own car still waits for packet position');
 }
}
console.log('LOCAL_PRESENTATION_OK local car/camera anchor, authoritative lane gap, continuous finish approach and zero predicted finish offset');

for(const lead of [30,100,300]){const {offset}=localPresentation(402.336,402.336-lead,400,402.336);assert.equal(offset,0,'stalled packets allow predicted finish crossing');}
