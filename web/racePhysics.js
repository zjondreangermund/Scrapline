import {engineBlown} from './engineFailure.js';
import {serviceDriveFactor} from './workshopService.js';
import {newEngineCondition,advanceEngineCondition,engineConditionFactor} from './engineCondition.js';
import {beginGripAttempt,launchGrip} from './differentialGrip.js';
import {tuningAxis,tuningSetup,tunedDrivetrain,deliveryFactor} from './raceTuning.js';
import {newRaceStats,observeRaceStep} from './raceStats.js';
import { tyreFeedback,applyTyreFeedback,DEFAULT_TRACTION } from "./tyreFeedback.js";
import { evaluateNativeTyres } from "./nativeTyreModel.js";
// Scrapline tuned arcade physics: SI units (metres, seconds, m/s), no fake progress.
export const QUARTER_MILE = 402.336;
export const LONG_RACE = 800;
export const raceDistance = value => Number(value) === LONG_RACE ? LONG_RACE : QUARTER_MILE;
export const GEAR_TOP_KMH = [0, 53, 94, 138, 179, 228];
export const PERFECT_SHIFT_MIN = 6375;
export const PERFECT_SHIFT_MAX = 6525;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const defaultTune={gears:GEAR_TOP_KMH,idle:1100,limiter:7500,rpmAtTop:6700,shiftAt:6600,maxSpeed:241.2,earlyRpm:4000,lateRpm:7000,shiftSeconds:.1};
export function tuneVehicle(tune){return {...defaultTune,...tune};}
export function engineRpm(speed, gear, throttle=1,config) {
  const t=tuneVehicle(config),top=t.gears[clamp(gear,1,t.gears.length-1)];
  const roadRpm=t.idle+(speed*3.6/top)*(t.rpmAtTop-t.idle);
  return clamp(roadRpm, t.idle+throttle*200, t.limiter);
}
export function newVehicle(power=1,tune,setup,distance=QUARTER_MILE) {
  const config=tunedDrivetrain(tuneVehicle(tune),setup);
  return {...newEngineCondition(),power,tune:config,setup:tuningSetup(setup),stats:newRaceStats(distance),speed:0,distance:0,gear:1,rpm:config.idle,spinLeft:0,
    shiftPenalty:0,shiftBoost:0,launchBoost:0,started:false,launchKind:"",shiftQuality:""};
}
export function advanceFreeRev(v,dt,throttle){
  if(engineBlown(v)){advanceEngineCondition(v,dt,0);return v.rpm=0;}
  const t=tuneVehicle(v.tune),range=t.limiter-t.idle;
  const target=t.idle+clamp(throttle,0,1)*range;
  const rate=(target>v.rpm?4200:3500)*(range-300)/6100*(1+(t.engineEffects?.rev||0));
  v.rpm+=clamp(target-v.rpm,-rate*dt,rate*dt);advanceEngineCondition(v,dt,throttle);return v.rpm;
}
export function pedalThrottle(raw,staging,profile){
  raw=clamp(raw,0,1);const t=tuneVehicle(profile.drivetrain);
  if(staging&&raw>=.30&&raw<=.60)return ((profile.launch.min+profile.launch.max)/2-t.idle)/(t.limiter-t.idle);
  return raw;
}
export function launchQuality(rpm,reaction,profile){
  if(rpm>profile.launch.max)return 'spin';
  if(rpm<profile.launch.min)return 'bog';
  return reaction<=profile.launch.reaction?'perfect':'late';
}
export function beginLaunch(v, kind, traction=DEFAULT_TRACTION,reaction=0) {
  if(engineBlown(v))return;
  v.stats=newRaceStats(v.stats?.limit);Object.assign(v.stats,{launch:kind,launchRpm:v.rpm,reaction:Math.max(0,Number.isFinite(reaction)?reaction:0)});
  v.launchRpm=v.rpm;v.launchAge=0;
  v.started=true;
  v.launchKind=kind;beginGripAttempt(v,traction,'launch');
  const effect=tyreFeedback(kind,v.power,1,traction);applyTyreFeedback(v,effect);
  v.spinLeft=kind==="spin"||kind==="late"?effect.spin:0;
  v.spinLeft*=(1+.22*tuningAxis(v.setup,'launchPreload'))*(1-.16*tuningAxis(v.setup,'aero'))*(1+.25*tuningAxis(v.setup,'tyres'))*(1-.18*Math.max(0,Math.min(1,(v.tyreHeat||0)/70)));
  // Heat is a 0–100 preparation gauge, with peak grip at 70%.
  const heat=clamp(v.tyreHeat||0,0,100),warmth=heat<=70?heat/70:1-(heat-70)/30*.65;
  const axle=traction?.drivenAxle||'front',sensitivity=axle==='all'?.45:axle==='rear'?.8:1;
  const powerLoad=clamp(v.power/2,.5,1.5);
  v.launchTractionLoss=(1-warmth)*.24*sensitivity*powerLoad;
  v.launchBoost=kind==="perfect"?1.15:0;
  v.shiftPenalty=kind==="bog"?.5:kind==="late"?.26:0;
}
export function shift(v, manual=false, perfectMin=PERFECT_SHIFT_MIN, perfectMax=PERFECT_SHIFT_MAX,traction=DEFAULT_TRACTION) {
  const t=tuneVehicle(v.tune);
  if(engineBlown(v))return "max";
  if(!v.started || v.gear>=t.gears.length-1)return "max";
  if(v.shiftBlend>0)return "busy";
  const rpm=v.rpm;
  let quality="normal";
  if(manual) {
    if(rpm>=perfectMin&&rpm<=perfectMax) {
      quality="perfect";v.shiftBoost=0.85;v.shiftPenalty=.035;
    } else if(rpm<t.earlyRpm){quality="early";v.shiftPenalty=.45;}
    else if(rpm>t.lateRpm){quality="late";v.shiftPenalty=.35;}
    else v.shiftPenalty=.15;
  } else v.shiftPenalty=.08;
  const clean=quality==='perfect'||!manual;v.shiftPenalty*=1+tuningAxis(v.setup,'clutch')*(clean?-.25:quality==='normal'?-.1:.3);
  if(v.stats&&!v.stats.finished&&v.stats.shifts.length<10)v.stats.shifts.push({from:v.gear,to:v.gear+1,rpm,time:v.stats.time,quality,auto:!manual});
  v.shiftFromRpm=v.rpm;v.shiftBlend=t.shiftSeconds;
  v.gear++;
  v.rpm=engineRpm(v.speed,v.gear,1,t);
  v.shiftQuality=quality;
  applyTyreFeedback(v,quality==="perfect"?tyreFeedback("perfect-shift",v.power,v.gear,traction):null);
  return quality;
}
export function advanceVehicle(v, dt, throttle, auto=false) {
  dt=clamp(dt,0,0.05);
  if (!v.started) {advanceFreeRev(v,dt,throttle);return v;}
  if(engineBlown(v)){const oldDistance=v.distance,oldSpeed=v.speed;v.speed=Math.max(0,v.speed-(1.8+.025*v.speed*v.speed)*dt);if(v.speed<.025)v.speed=0;v.distance+=(oldSpeed+v.speed)*.5*dt;advanceEngineCondition(v,dt,0);observeRaceStep(v,oldDistance,oldSpeed,dt);return v;}
  const oldDistance=v.distance,oldSpeed=v.speed;
  const t=tuneVehicle(v.tune),kmh=v.speed*3.6;
  v.rpm=engineRpm(v.speed,v.gear,throttle,t);
  if(auto && v.rpm>=t.shiftAt && v.gear<t.gears.length-1)shift(v,false);
  advanceEngineCondition(v,dt,throttle);
  const highRpmPenalty=v.rpm>t.limiter-600?clamp(1-(v.rpm-(t.limiter-600))/1600,.35,1):1;
  const powerCurve=clamp(1-.43*(kmh/225),.48,1);
  // Preserve the original seven ratios; extend drive taper for 8–10 speed cars.
  const gearDrive=[0,1.12,1.02,.96,.89,.83,.79,.75][v.gear]??Math.max(.55,.75-.04*(v.gear-7));
  const effects=t.engineEffects||{},rpmFraction=clamp((v.rpm-t.idle)/(t.limiter-t.idle),0,1),delivery=1+(effects.low||0)*(1-rpmFraction)+(effects.high||0)*rpmFraction,massFactor=1200/(t.massKg||1200);
  let acceleration=7.0*v.power*massFactor*delivery*engineConditionFactor(v)*serviceDriveFactor(v)*deliveryFactor(v)*powerCurve*gearDrive*(t.driveRatios?.[v.gear]||1)*highRpmPenalty*clamp(throttle,0,1);
  // The rev limiter must constrain road speed in the selected gear.
  const coupledRpm=t.idle+(kmh/t.gears[v.gear])*(t.rpmAtTop-t.idle);
  // Taper only at the actual limiter, not inside the green shift band.
  acceleration*=clamp((t.limiter-coupledRpm)/100,0,1);
  if(v.launchBoost>0)acceleration*=1.18;
  // Fade preparation-dependent traction loss as the car gains speed.
  acceleration*=1-(v.launchTractionLoss||0)*Math.max(0,1-kmh/100)*Math.max(0,1-(v.launchAge||0)/3);
  if(v.shiftBoost>0)acceleration*=1.15;
  if(v.spinLeft>0)acceleration*=.38;  // wheelspin sounds fast but goes nowhere
  // Native combined-slip tyre budget: power delivery and cornering share grip.
  const tyre=evaluateNativeTyres({
    requestedDrive:acceleration,
    lateralSpeed:(v.lateralVelocity||0)*Math.min(v.speed,24),
    speed:v.speed,
    steer:v.steerInput||0,
    wetness:v.wetness||0,
    surface:v.surface||"asphalt",
    drivenAxle:v.setup?.drivenAxle||v.drivenAxle||"front",
    handbrake:v.handbrake||0,
    previousSlip:v.nativeTyreSlip||0
  });
  v.nativeTyreSlip=clamp(Math.max(tyre.driveSlip,Math.max(0,(v.handbrake||0)*.92)),0,1);
  v.nativeTyreGrip=tyre.friction;
  acceleration=Math.min(acceleration,tyre.driveLimit)*(1-.22*v.nativeTyreSlip);
  if(v.nativeTyreSlip>0) v.spinLeft=Math.max(v.spinLeft||0,v.nativeTyreSlip*.16);
  if(v.shiftPenalty>0)acceleration*=.35;
  // Retain launch/urban-speed balance, but transition to a realistic
  // high-speed drag coefficient so later gears can reach their shift bands.
  const dragCoefficient=.00035+.00225*Math.exp(-Math.max(0,v.speed-25)/8);
  const aero=v.dynoRollers?0:dragCoefficient*v.speed*v.speed*(1+.22*tuningAxis(v.setup,'aero'));
  const decel=(v.dynoRollers?(throttle>0?.018:3.2):(throttle>0?0.17:1.65))+(tuningAxis(v.setup,'tyres')*(tuningAxis(v.setup,'tyres')<0?-.15:-.07));
  // Native-style vehicle motion: yaw changes the car's forward axis; lateral
  // velocity is tyre slip in vehicle space, not a separate lane-offset trick.
  const previousDistance=v.distance;
  const yaw=(v.worldYaw||0)*Math.PI/180;
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
  // Persistent world-space velocity: the chassis can rotate while momentum
  // continues on its prior vector, producing real slip and counter-steer.
  const oldVx=Number.isFinite(v.worldVx)?v.worldVx:0;
  const oldVz=Number.isFinite(v.worldVz)?v.worldVz:-v.speed;
  const longitudinal=oldVx*fx+oldVz*fz;
  const lateral=oldVx*rx+oldVz*rz;
  const nextLongitudinal=Math.max(0,longitudinal+(acceleration-aero-decel)*dt);
  const nextLateral=lateral*Math.exp(-Math.max(2.2,tyre.lateralResponse)*dt);
  const newYaw=(v.worldYaw||0)*Math.PI/180;
  const nfx=-Math.sin(newYaw),nfz=-Math.cos(newYaw),nrx=Math.cos(newYaw),nrz=-Math.sin(newYaw);
  const nextVx=nfx*nextLongitudinal+nrx*nextLateral;
  const nextVz=nfz*nextLongitudinal+nrz*nextLateral;
  const oldX=v.worldX||0,oldZ=v.worldZ||0;
  v.worldX=oldX+(oldVx+nextVx)*.5*dt;
  v.worldZ=oldZ+(oldVz+nextVz)*.5*dt;
  v.worldVx=nextVx;v.worldVz=nextVz;v.worldLateralVelocity=nextLateral;
  v.speed=Math.hypot(nextVx,nextVz);
  v.distance=previousDistance+Math.max(0,-(v.worldZ-oldZ));
  v.spinLeft=Math.max(0,v.spinLeft-dt);
  launchGrip(v,dt);
  v.tyreSpinLeft=Math.max(0,(v.tyreSpinLeft||0)-dt);
  v.smokeLeft=Math.max(0,(v.smokeLeft||0)-dt);
  v.launchBoost=Math.max(0,v.launchBoost-dt);
  v.shiftBoost=Math.max(0,v.shiftBoost-dt);
  v.shiftPenalty=Math.max(0,v.shiftPenalty-dt);
  v.launchAge=(v.launchAge||0)+dt;
  v.shiftBlend=Math.max(0,(v.shiftBlend||0)-dt);
  const roadRpm=engineRpm(v.speed,v.gear,throttle,t);
  const launchMix=Math.max(0,1-v.launchAge/.35);
  const shiftMix=(v.shiftBlend||0)/t.shiftSeconds;
  v.rpm=roadRpm+((v.shiftFromRpm||roadRpm)-roadRpm)*shiftMix;
  if(launchMix>0)v.rpm=roadRpm+((v.launchRpm||roadRpm)-roadRpm)*launchMix;
  if(engineBlown(v))v.rpm=0;
  observeRaceStep(v,oldDistance,oldSpeed,dt);
  return v;
}

// Separate timed crossing from physical braking. Never modify the recorded ET.
export function brakeRunout(v,dt){
  dt=Math.max(0,Math.min(.05,dt));const old=v.speed;
  v.speed=Math.max(0,old-(8+.13*old)*dt);
  if(v.speed<.025)v.speed=0;
  v.distance+=(old+v.speed)*.5*dt;
  v.rpm=engineBlown(v)?0:engineRpm(v.speed,v.gear,0,v.tune);
  v.tyreSpinLeft=0;v.smokeLeft=0;v.shiftBlend=0;launchGrip(v,dt);
  return v;
}
// Native open-world steering and yaw response. The drag strip only measures
// progress; it does not constrain heading or force the vehicle back into lane.
export function advanceSteering(v,dt,input=0){
  const steer=clamp(Number.isFinite(input)?input:0,-1,1);
  v.steerInput=steer;
  if(!v.started||v.speed<.35)return v;
  const yaw=(v.worldYaw||0)*Math.PI/180;
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
  const vx=(v.worldXVelocity||0),vz=(v.worldZVelocity||0);
  const lateral=v.worldLateralVelocity||0;
  const tyre=evaluateNativeTyres({speed:v.speed,lateralSpeed:lateral,steer,wetness:v.wetness||0,surface:v.surface||"asphalt",drivenAxle:v.setup?.drivenAxle||v.drivenAxle||"front",handbrake:v.handbrake||0,previousSlip:v.nativeTyreSlip||0});
  const driftAngle=Math.atan2(lateral,Math.max(.5,v.speed))*180/Math.PI;
  const rear=(v.setup?.drivenAxle||v.drivenAxle)==="rear";
  const assist=rear?clamp(driftAngle/38,-.78,.78)*clamp(v.nativeTyreSlip||0,0,1):0;
  const steerCommand=clamp(steer+assist,-1,1);
  const ordinary=75+(22-75)*clamp(v.speed/33,0,1);
  const slip=clamp(v.nativeTyreSlip||0,0,1);
  const yawWanted=(ordinary+(rear?62:18)*slip)*steerCommand*Math.min(1,v.speed/3);
  v.worldYawRate=(v.worldYawRate||0)+(yawWanted-(v.worldYawRate||0))*(1-Math.exp(-dt*(slip>.25?4.5:11)));
  v.worldYaw=(v.worldYaw||0)-v.worldYawRate*dt;
  v.steerCommand=steerCommand;
  v.steerVisual=clamp(-steerCommand*.48,-.48,.48);
  // Record lateral velocity in the updated vehicle frame; tyre response damps
  // slip naturally, while the body continues along its actual momentum.
  const ny=(v.worldYaw||0)*Math.PI/180,nrx=Math.cos(ny),nrz=-Math.sin(ny);
  v.worldLateralVelocity=lateral*Math.exp(-Math.max(2.2,tyre.lateralResponse)*dt);
  return v;
}
