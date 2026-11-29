import { tyreFeedback,applyTyreFeedback,DEFAULT_TRACTION } from "./tyreFeedback.js";
// Scrapline tuned arcade physics: SI units (metres, seconds, m/s), no fake progress.
export const QUARTER_MILE = 402.336;
export const GEAR_TOP_KMH = [0, 53, 94, 138, 179, 228];
export const PERFECT_SHIFT_MIN = 6375;
export const PERFECT_SHIFT_MAX = 6525;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function engineRpm(speed, gear, throttle=1) {
  const top=GEAR_TOP_KMH[clamp(gear,1,5)];
  const roadRpm=1100+(speed*3.6/top)*5600;
  return clamp(roadRpm, 1100+throttle*200, 7500);
}
export function newVehicle(power=1) {
  return {power, speed:0, distance:0, gear:1, rpm:1100, spinLeft:0,
    shiftPenalty:0, shiftBoost:0, launchBoost:0, started:false, launchKind:"", shiftQuality:""};
}
export function advanceFreeRev(v,dt,throttle){
  const target=1100+Math.max(0,Math.min(1,throttle))*6100;
  const rate=target>v.rpm?4200:3500;
  v.rpm+=Math.max(-rate*dt,Math.min(rate*dt,target-v.rpm));
  return v.rpm;
}
export function pedalThrottle(raw,staging,profile){
  raw=clamp(raw,0,1);
  // A forgiving pedal detent makes the real launch RPM interval holdable on glass.
  if(staging&&raw>=.30&&raw<=.60)return ((profile.launch.min+profile.launch.max)/2-1100)/6100;
  return raw;
}
export function launchQuality(rpm,reaction,profile){
  if(rpm>profile.launch.max)return 'spin';
  if(rpm<profile.launch.min)return 'bog';
  return reaction<=profile.launch.reaction?'perfect':'late';
}
export function beginLaunch(v, kind, traction=DEFAULT_TRACTION) {
  v.launchRpm=v.rpm;v.launchAge=0;
  v.started=true;
  v.launchKind=kind;
  const effect=tyreFeedback(kind,v.power,1,traction);applyTyreFeedback(v,effect);
  v.spinLeft=kind==="spin"||kind==="late"?effect.spin:0;
  v.launchBoost=kind==="perfect"?1.15:0;
  v.shiftPenalty=kind==="bog"?.5:kind==="late"?.26:0;
}
export function shift(v, manual=false, perfectMin=PERFECT_SHIFT_MIN, perfectMax=PERFECT_SHIFT_MAX,traction=DEFAULT_TRACTION) {
  if(!v.started || v.gear>=5)return "max";
  if(v.shiftBlend>0)return "busy";
  const rpm=v.rpm;
  let quality="normal";
  if(manual) {
    if(rpm>=perfectMin&&rpm<=perfectMax) {
      quality="perfect";v.shiftBoost=0.85;v.shiftPenalty=.035;
    } else if(rpm<4000){quality="early";v.shiftPenalty=.45;}
    else if(rpm>7000){quality="late";v.shiftPenalty=.35;}
    else v.shiftPenalty=.15;
  } else v.shiftPenalty=.08;
  v.shiftFromRpm=v.rpm;v.shiftBlend=.1;
  v.gear++;
  v.rpm=engineRpm(v.speed,v.gear);
  v.shiftQuality=quality;
  applyTyreFeedback(v,quality==="perfect"?tyreFeedback("perfect-shift",v.power,v.gear,traction):null);
  return quality;
}
export function advanceVehicle(v, dt, throttle, auto=false) {
  dt=clamp(dt,0,0.05);
  if (!v.started) {advanceFreeRev(v,dt,throttle);return v;}
  const kmh=v.speed*3.6;
  v.rpm=engineRpm(v.speed,v.gear,throttle);
  if(auto && v.rpm>=6600 && v.gear<5)shift(v,false);
  const highRpmPenalty=v.rpm>6900?clamp(1-(v.rpm-6900)/1600,.35,1):1;
  const powerCurve=clamp(1-.43*(kmh/225),.48,1);
  const gearDrive=[0,1.12,1.02,.96,.89,.83][v.gear];
  let acceleration=7.0*v.power*powerCurve*gearDrive*highRpmPenalty*clamp(throttle,0,1);
  // The rev limiter must constrain road speed in the selected gear.
  const coupledRpm=1100+(kmh/GEAR_TOP_KMH[v.gear])*5600;
  acceleration*=clamp((7500-coupledRpm)/300,0,1);
  if(v.launchBoost>0)acceleration*=1.18;
  if(v.shiftBoost>0)acceleration*=1.15;
  if(v.spinLeft>0)acceleration*=.38;  // wheelspin sounds fast but goes nowhere
  if(v.shiftPenalty>0)acceleration*=.35;
  const aero=.0026*v.speed*v.speed;
  const decel=throttle>0?0.17:1.65;
  v.speed=clamp(v.speed+(acceleration-aero-decel)*dt,0,67);
  v.distance+=v.speed*dt;
  v.spinLeft=Math.max(0,v.spinLeft-dt);
  v.tyreSpinLeft=Math.max(0,(v.tyreSpinLeft||0)-dt);
  v.smokeLeft=Math.max(0,(v.smokeLeft||0)-dt);
  v.launchBoost=Math.max(0,v.launchBoost-dt);
  v.shiftBoost=Math.max(0,v.shiftBoost-dt);
  v.shiftPenalty=Math.max(0,v.shiftPenalty-dt);
  v.launchAge=(v.launchAge||0)+dt;
  v.shiftBlend=Math.max(0,(v.shiftBlend||0)-dt);
  const roadRpm=engineRpm(v.speed,v.gear,throttle);
  const launchMix=Math.max(0,1-v.launchAge/.35);
  const shiftMix=(v.shiftBlend||0)/.1;
  v.rpm=roadRpm+((v.shiftFromRpm||roadRpm)-roadRpm)*shiftMix;
  if(launchMix>0)v.rpm=roadRpm+((v.launchRpm||roadRpm)-roadRpm)*launchMix;
  return v;
}
