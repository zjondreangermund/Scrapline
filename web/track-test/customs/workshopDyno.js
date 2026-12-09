import {engineBlown} from './engineFailure.js';
import {newVehicle,advanceVehicle,beginLaunch,shift,engineRpm,QUARTER_MILE} from './racePhysics.js';
import {enginePower} from './engineUpgrades.js';
import {engineConditionFactor} from './engineCondition.js';
// Reference-mass simulation, not measured manufacturer crankshaft horsepower.
// Use the actual race integrator, with wheelspin/shift/launch bonuses disabled.
export const DYNO_REFERENCE_MASS=1200;
export function dynoGear(t,requested){const n=t.gears.length-1;return Number.isInteger(Number(requested))&&Number(requested)>=1&&Number(requested)<=n?Number(requested):Math.min(4,n);}
export function dynoSweep(profile,mods,tuning,condition={},requested='auto'){
 const v=newVehicle(enginePower(profile,mods),profile.drivetrain,tuning,QUARTER_MILE);
 const t=v.tune,gear=dynoGear(t,requested),samples=[];const upper=t.limiter,lower=Math.max(2500,gear>1?Math.round(t.idle+(t.gears[gear-1]/t.gears[gear])*(t.rpmAtTop-t.idle)*.68):2500);
 for(let i=0;i<=40;i++){
  const rpm=Math.round(Math.min(lower,upper-100)+(upper-Math.min(lower,upper-100))*i/40);
  const speed=(rpm-t.idle)/(t.rpmAtTop-t.idle)*t.gears[gear]/3.6;
  // A roller dyno is not restricted by the vehicle's road speed governor.
  const p={...v,...condition,tune:{...t,maxSpeed:Math.max(t.maxSpeed,speed*3.6+20)},stats:undefined,started:true,gear,rpm,speed,launchAge:10,engineHealth:condition.engineHealth??100,engineHeat:condition.engineHeat??78};
  // Fresh statistics are required by observeRaceStep.
  p.stats=newVehicle(v.power,t,tuning).stats;
  advanceVehicle(p,.01,1,false);
  const acceleration=Math.max(0,(p.speed-speed)/.01);
  const watts=(t.massKg||DYNO_REFERENCE_MASS)*acceleration*speed;
  samples.push({rpm,speed,kw:watts/1000,hp:watts/745.699872,torque:watts/(rpm*Math.PI/30)});
 }
 if(!samples.length)throw new Error('No valid dyno sweep samples');
 const peak=samples.reduce((a,b)=>b.kw>a.kw?b:a,samples[0]),peakTorque=samples.reduce((a,b)=>b.torque>a.torque?b:a,samples[0]);
 const run=newVehicle(enginePower(profile,mods),profile.drivetrain,tuning,QUARTER_MILE);
 Object.assign(run,condition);
 run.rpm=(profile.launch.min+profile.launch.max)/2;
 beginLaunch(run,'perfect',profile.traction,0);
 let elapsed=0,zero100=null;
 while(elapsed<90&&run.distance<QUARTER_MILE){const prior=run.speed;advanceVehicle(run,.02,1,true);if(zero100===null&&run.speed>=100/3.6)zero100=elapsed+.02*(100/3.6-prior)/Math.max(.00001,run.speed-prior);elapsed+=.02;}
 return {samples,peak,peakTorque,zero100,quarter:run.stats?.finished?run.stats.raceET:null,referenceMass:t.massKg||DYNO_REFERENCE_MASS,gear,conditionFactor:engineConditionFactor({...v,...condition})};
}

// Continuous roller speed across shifts. The selected gear is held to the
// actual ECU limiter, then the throttle is released for a controlled run-down.
export function dynoRunFrame(result,t,seconds){
 const first=result.samples[0],last=result.samples.at(-1),shiftTime=Math.max(.12,t.shiftSeconds||.12),pull=3.1,stage=pull+shiftTime;
 const runUp=(result.gear-1)*stage,sweep=11.5,hold=1.1,coast=4;
 const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
 const rpmAt=(speed,gear)=>clamp(t.idle+speed*3.6/t.gears[gear]*(t.rpmAtTop-t.idle),t.idle,t.limiter);
 if(seconds<runUp){
  const gear=1+Math.floor(seconds/stage),local=seconds-(gear-1)*stage;
  const target=g=>first.speed*t.gears[g]/t.gears[result.gear-1];
  const from=gear===1?0:target(gear-1),to=target(gear);
  const speed=from+(to-from)*clamp(local/pull);
  const shifting=local>=pull;
  return {gear,rpm:rpmAt(speed,gear),speed,hp:0,torque:0,index:-1,measuring:false,done:false,phase:shifting?'SHIFT':'RUN-UP',throttle:shifting?.05:.88,load:shifting?0:.8,shiftProgress:shifting?clamp((local-pull)/shiftTime):0};
 }
 const elapsed=seconds-runUp;
 if(elapsed<sweep){
  const pos=clamp(elapsed/sweep)*(result.samples.length-1),index=Math.floor(pos),a=result.samples[index],b=result.samples[Math.min(index+1,result.samples.length-1)],f=pos-index;
  const sample=Object.fromEntries(Object.keys(a).map(k=>[k,a[k]+(b[k]-a[k])*f]));
  return {...sample,gear:result.gear,index,measuring:true,done:false,phase:'POWER PULL',throttle:1,load:1};
 }
 if(elapsed<sweep+hold){
  const x=elapsed-sweep;
  // Keep RPM in the ignition-cut band; existing engine audio produces the cut.
  const rpm=t.limiter-10*(.5+.5*Math.sin(x*2*Math.PI*13));
  return {...last,rpm,speed:last.speed,gear:result.gear,index:result.samples.length-1,measuring:true,done:false,phase:'REV LIMITER',throttle:1,load:.38+.30*Math.sin(x*2*Math.PI*13)};
 }
 const p=clamp((elapsed-sweep-hold)/coast),speed=last.speed*Math.pow(1-p,1.4);
 return {...last,rpm:rpmAt(speed,result.gear),speed,hp:0,torque:0,gear:result.gear,index:result.samples.length-1,measuring:true,done:p>=1,phase:'COAST DOWN',throttle:0,load:0};
}
// Bounded fore/aft motion from driveline load, boost buildup and shift unload.
// Distances are metres and visual only; the car stays on the dyno rollers.
export function dynoMotion(state,frame,dt,power=1,turbo=false){
 const h=Math.max(0,Math.min(.05,dt)),load=Math.max(0,Math.min(1,frame.load||0));
 state.boost=(state.boost||0)+( (turbo?load*Math.max(0,Math.min(1,(frame.rpm-2200)/2000)):0)-(state.boost||0))*(1-Math.exp(-h*3.4));
 const target=Math.min(.073,load*(.022+.014*Math.min(power,2.5))+.026*state.boost);
 const shift=state.gear!=null&&state.gear!==frame.gear;
 state.velocity=(state.velocity||0)+( (target-(state.offset||0))*115-(state.velocity||0)*9)*h;
 if(shift)state.velocity-=.33;
 state.offset=Math.max(-.045,Math.min(.085,(state.offset||0)+state.velocity*h));
 state.gear=frame.gear;
 return {offset:state.offset,pitch:Math.max(-.012,Math.min(.014,state.offset*.14)),boost:state.boost};
}

// Player-driven roller session. The road governor does not limit roller speed.
// Use the same race engine, gear coupling, throttle and shift envelope.
export function createManualDyno(vehicle){
 const t=vehicle.tune;vehicle.tune={...t,maxSpeed:Math.max(t.maxSpeed,t.gears.at(-1)*(t.limiter-t.idle)/(t.rpmAtTop-t.idle)+1)};
 vehicle.started=true;vehicle.launchAge=10;vehicle.dynoRollers=true;
 return {vehicle,bins:new Map(),peak:null,peakTorque:null,gear:1,wasThrottle:false};
}
export function manualDynoShift(session,profile){
 const v=session.vehicle;if(v.shiftBlend>0||v.gear>=v.tune.gears.length-1)return false;
 return shift(v,true,profile.shift.min,profile.shift.max,profile.traction)!=='max';
}
export function manualDynoStep(session,dt,pedal){
 const v=session.vehicle,t=v.tune,h=Math.max(.001,Math.min(.05,dt)),throttle=Math.max(0,Math.min(1,pedal)),old=v.speed,shifting=v.shiftBlend>0;
 if(session.resetNext&&throttle>.85){session.bins.clear();session.peak=null;session.peakTorque=null;session.resetNext=false;}
 advanceVehicle(v,h,throttle,false);
 // The unloaded final few RPM on a roller are limited by ignition, not the road.
 const atCut=!engineBlown(v)&&throttle>.85&&!shifting&&v.rpm>=t.limiter-100;
 if(atCut){v.rpm=t.limiter;v.speed=Math.max(v.speed,t.gears[v.gear]*(t.limiter-t.idle)/(t.rpmAtTop-t.idle)/3.6);}
 const watts=Math.max(0,(v.speed-old)/h)*old*(t.massKg||DYNO_REFERENCE_MASS),kw=watts/1000,hp=watts/745.699872,torque=watts/(Math.max(v.rpm,1)*Math.PI/30);
 if(session.gear!==v.gear){session.gear=v.gear;session.bins.clear();session.peak=null;session.peakTorque=null;}
 if(throttle>=.85&&!shifting&&!atCut&&v.rpm>1500&&v.speed>2){
  const p={rpm:Math.round(v.rpm),speed:v.speed,kw,hp,torque},bin=Math.floor(p.rpm/150),prior=session.bins.get(bin);
  if(!prior||p.kw>prior.kw)session.bins.set(bin,p);
  if(!session.peak||p.kw>session.peak.kw)session.peak=p;if(!session.peakTorque||p.torque>session.peakTorque.torque)session.peakTorque=p;
 }
 const released=session.wasThrottle&&throttle<.05;session.wasThrottle=throttle>.85||session.wasThrottle&&throttle>=.05;
 const samples=[...session.bins.values()].sort((a,b)=>a.rpm-b.rpm);
 if(released&&samples.length>=5)session.resetNext=true;
 return {gear:v.gear,rpm:v.rpm,speed:v.speed,hp:shifting||atCut?0:hp,torque:shifting||atCut?0:torque,throttle:shifting?0:throttle,load:shifting?0:atCut?.35:throttle,phase:shifting?'SHIFT':atCut?'REV LIMITER':throttle>.05?'POWER PULL':v.speed>.1?'COAST DOWN':'READY',samples,completed:released&&samples.length>=5?{samples,peak:session.peak,peakTorque:session.peakTorque,gear:v.gear,zero100:null,quarter:null,referenceMass:t.massKg||DYNO_REFERENCE_MASS}:null};
}

// Automatic driver for the same measured roller session used by manual mode.
// Shift gently into the selected test gear, then make one full-throttle pull.
export function createAutoDyno(vehicle,requested='auto'){
 return {session:createManualDyno(vehicle),targetGear:dynoGear(vehicle.tune,requested),elapsed:0,finished:false,cutTime:0};
}
export function autoDynoStep(driver,dt,profile){
 const session=driver.session,v=session.vehicle;driver.elapsed+=Math.max(0,Math.min(.05,dt));
 if(driver.finished)return {...manualDynoStep(session,dt,0),completed:null,automaticDone:true};
 if(engineBlown(v)){driver.finished=true;return {...manualDynoStep(session,dt,0),automaticDone:true,failed:true};}
 if(v.gear<driver.targetGear&&v.rpm>=Math.max(2500,v.tune.idle+(v.tune.limiter-v.tune.idle)*.30)&&v.shiftBlend<=0)manualDynoShift(session,profile);
 const frame=manualDynoStep(session,dt,v.gear<driver.targetGear?.72:1);
 const onLimiter=v.gear===driver.targetGear&&frame.phase==='REV LIMITER';
 const hold=profile.audio?.synthesis?.previewVoice?.startsWith('swap-')?.65:0;
 driver.cutTime=onLimiter?driver.cutTime+Math.max(0,Math.min(.05,dt)):0;
 if(onLimiter&&driver.cutTime>=hold||driver.elapsed>=90){
  const coast=manualDynoStep(session,dt,0);driver.finished=true;return {...coast,automaticDone:true,timedOut:!coast.completed};
 }
 return {...frame,phase:onLimiter?'REV LIMITER':v.gear<driver.targetGear?'AUTO · GEAR SETUP':'AUTO · POWER PULL'};
}
