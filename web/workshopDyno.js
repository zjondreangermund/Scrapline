import {newVehicle,advanceVehicle,beginLaunch,QUARTER_MILE} from './racePhysics.js';
import {enginePower} from './engineUpgrades.js';
import {engineConditionFactor} from './engineCondition.js';
// Reference-mass simulation, not measured manufacturer crankshaft horsepower.
// Use the actual race integrator, with wheelspin/shift/launch bonuses disabled.
export const DYNO_REFERENCE_MASS=1200;
export function dynoSweep(profile,mods,tuning,condition={}){
 const v=newVehicle(enginePower(profile,mods),profile.drivetrain,tuning,QUARTER_MILE);
 const t=v.tune,gear=Math.min(3,t.gears.length-1),samples=[];
 for(let i=0;i<=40;i++){
  const rpm=Math.round(t.idle+(t.limiter-150-t.idle)*i/40);
  const speed=(rpm-t.idle)/(t.rpmAtTop-t.idle)*t.gears[gear]/3.6;
  if(speed>t.maxSpeed/3.6)break;
  const p={...v,stats:undefined,started:true,gear,rpm,speed,launchAge:10,engineHealth:condition.engineHealth??100,engineHeat:condition.engineHeat??78};
  // Fresh statistics are required by observeRaceStep.
  p.stats=newVehicle(v.power,t,tuning).stats;
  advanceVehicle(p,.01,1,false);
  const acceleration=Math.max(0,(p.speed-speed)/.01);
  const watts=DYNO_REFERENCE_MASS*acceleration*speed;
  samples.push({rpm,speed,kw:watts/1000,hp:watts/745.699872,torque:watts/(rpm*Math.PI/30)});
 }
 const peak=samples.reduce((a,b)=>b.kw>a.kw?b:a,samples[0]),peakTorque=samples.reduce((a,b)=>b.torque>a.torque?b:a,samples[0]);
 const run=newVehicle(enginePower(profile,mods),profile.drivetrain,tuning,QUARTER_MILE);
 run.engineHealth=condition.engineHealth??100;run.engineHeat=condition.engineHeat??78;
 run.rpm=(profile.launch.min+profile.launch.max)/2;
 beginLaunch(run,'perfect',profile.traction,0);
 let elapsed=0,zero100=null;
 while(elapsed<90&&run.distance<QUARTER_MILE){const prior=run.speed;advanceVehicle(run,.02,1,true);if(zero100===null&&run.speed>=100/3.6)zero100=elapsed+.02*(100/3.6-prior)/Math.max(.00001,run.speed-prior);elapsed+=.02;}
 return {samples,peak,peakTorque,zero100,quarter:run.stats?.finished?run.stats.raceET:null,referenceMass:DYNO_REFERENCE_MASS,gear,conditionFactor:engineConditionFactor(v)};
}
