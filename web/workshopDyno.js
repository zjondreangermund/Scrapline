import {newVehicle,advanceVehicle,beginLaunch,QUARTER_MILE} from './racePhysics.js';
import {enginePower} from './engineUpgrades.js';
import {engineConditionFactor} from './engineCondition.js';
// Reference-mass simulation, not measured manufacturer crankshaft horsepower.
// Use the actual race integrator, with wheelspin/shift/launch bonuses disabled.
export const DYNO_REFERENCE_MASS=1200;
export function dynoGear(t,requested){const n=t.gears.length-1;return Number.isInteger(Number(requested))&&Number(requested)>=1&&Number(requested)<=n?Number(requested):Math.min(4,n);}
export function dynoSweep(profile,mods,tuning,condition={},requested='auto'){
 const v=newVehicle(enginePower(profile,mods),profile.drivetrain,tuning,QUARTER_MILE);
 const t=v.tune,gear=dynoGear(t,requested),samples=[];
 for(let i=0;i<=40;i++){
  const upper=Math.min(t.limiter-150,t.idle+t.maxSpeed/t.gears[gear]*(t.rpmAtTop-t.idle));const lower=Math.min(2500,upper-100);const rpm=Math.round(lower+(upper-lower)*i/40);
  const speed=(rpm-t.idle)/(t.rpmAtTop-t.idle)*t.gears[gear]/3.6;
  if(speed>t.maxSpeed/3.6+.01)break;
  const p={...v,...condition,stats:undefined,started:true,gear,rpm,speed,launchAge:10,engineHealth:condition.engineHealth??100,engineHeat:condition.engineHeat??78};
  // Fresh statistics are required by observeRaceStep.
  p.stats=newVehicle(v.power,t,tuning).stats;
  advanceVehicle(p,.01,1,false);
  const acceleration=Math.max(0,(p.speed-speed)/.01);
  const watts=DYNO_REFERENCE_MASS*acceleration*speed;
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
 return {samples,peak,peakTorque,zero100,quarter:run.stats?.finished?run.stats.raceET:null,referenceMass:DYNO_REFERENCE_MASS,gear,conditionFactor:engineConditionFactor({...v,...condition})};
}

// Run-up through gears before the fixed-gear measurement. Gear changes follow
// the existing speed/RPM coupling; the plotted data starts only in test gear.
export function dynoRunFrame(result,t,seconds){
 const runUp=Math.max(0,(result.gear-1)*1.25),first=result.samples[0];
 if(seconds<runUp){const gear=Math.min(result.gear-1,1+Math.floor(seconds/1.25));const part=(seconds%1.25)/1.25;const previous=gear===1?0:Math.min(t.gears[gear-1]*.45,first.speed*3.6);const end=gear===result.gear-1?first.speed*3.6:Math.min(t.gears[gear]*.45,first.speed*3.6);const speed=(previous+(end-previous)*part)/3.6;const rpm=Math.min(t.limiter,t.idle+speed*3.6/t.gears[gear]*(t.rpmAtTop-t.idle));return {gear,rpm,speed,hp:0,torque:0,index:-1,measuring:false,done:false};}
 const progress=Math.min(1,Math.max(0,(seconds-runUp)/8));const index=Math.min(result.samples.length-1,Math.floor(progress*(result.samples.length-1)));return {...result.samples[index],gear:result.gear,index,measuring:true,done:progress>=1};
}
