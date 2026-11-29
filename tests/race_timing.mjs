import assert from 'node:assert/strict';
import { RaceClock } from '../web/raceClock.js';
import { DragRace } from '../web/race.js';
import { beginLaunch,newVehicle,EIGHTH_MILE,QUARTER_MILE } from '../web/racePhysics.js';
import { vehicleProfile } from '../web/vehicles.js';

// Exercise the actual race state machine (countdown, AI, finish interpolation),
// substituting only presentation/audio/DOM. Low FPS must not slow simulation.
function run(frames,raceDistance=QUARTER_MILE) {
  const race=Object.create(DragRace.prototype);
  Object.assign(race,{clock:new RaceClock(),phase:'countdown',countdown:3.2,
    elapsed:0,raceDistance,throttle:true,throttleValue:2600/6100,manual:true,profile:vehicleProfile(),playerVehicle:newVehicle(),aiVehicle:newVehicle(),
    aiDelay:.4,finishTime:0,aiFinishTime:0,presented:0,
    showSignal(){},notice(){},audio:{gearChange(){},tyreSqueal(){}},ui:{shift:{}},launch(kind){beginLaunch(this.playerVehicle,kind)},
    present(){this.presented++},finish(){this.phase='complete'}});
  // A deterministic manual driver releases the clutch on green and shifts at 6450 RPM.
  const simulate=DragRace.prototype.simulate;
  race.simulate=function(dt){
    if(this.phase==='running'){
      if(!this.playerVehicle.started){this.shiftGear();this.throttleValue=1;}
      else if(this.playerVehicle.rpm>=6450)this.shiftGear();
    }
    simulate.call(this,dt);
  };
  let wall=0,index=0;
  while(race.phase!=='complete'&&wall<40){
    const dt=frames[index++%frames.length];race.tick(dt);wall+=dt;
  }
  assert.equal(race.phase,'complete');
  return {finish:race.finishTime,ai:race.aiFinishTime,wall,presented:race.presented};
}
const originalRandom=Math.random;Math.random=()=>.5;
try {
  const reference=run([1/120]);
  const half=run([1/120],EIGHTH_MILE);assert.ok(half.finish<reference.finish&&half.ai<reference.ai);assert.ok(Math.abs(run([1/10],EIGHTH_MILE).finish-half.finish)<1e-8);
  for(const fps of [5,10,15,20,30,60,120]) {
    const result=run([1/fps]);
    assert.ok(Math.abs(result.finish-reference.finish)<1e-8,`${fps} FPS changed the finish time`);
    assert.ok(Math.abs(result.ai-reference.ai)<1e-8,`${fps} FPS changed the AI time`);
    assert.ok(result.wall<reference.wall+1/fps+.01,`${fps} FPS ran in slow motion`);
  }
  const stalling=run([1/60,1/60,.2,.45,1/30]);
  assert.ok(Math.abs(stalling.finish-reference.finish)<1e-8,'Dropped time during mixed slow frames');
  const clock=new RaceClock();let elapsed=0;
  clock.advance(.2,dt=>elapsed+=dt);assert.ok(Math.abs(elapsed-.2)<1e-9);
  clock.advance(NaN,()=>assert.fail('Invalid frame must not advance'));
  clock.advance(.004,()=>assert.fail('Remainder should accumulate'));clock.reset();
  assert.equal(clock.remainder,0,'Background-tab reset retained catch-up time');
  console.log('SCRAPLINE_TIMING_OK: identical race results at 5–120 FPS and mixed 200/450ms frames',reference.finish.toFixed(3));
} finally {Math.random=originalRandom;}
