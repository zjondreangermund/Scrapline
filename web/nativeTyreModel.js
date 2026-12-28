// Combined-slip tyre approximation ported from CRANK Native.
// SI units: acceleration in m/s², speed in m/s. Allocation-free per step.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function evaluateNativeTyres({
  requestedDrive=0,lateralSpeed=0,speed=0,steer=0,wetness=0,surface="asphalt",
  drivenAxle="front",handbrake=0,previousSlip=0
}={}) {
  let mu=surface==="sand"?.48:surface==="gravel"?.76:1.12;
  mu*=1-.32*clamp(wetness,0,1);
  const loadTransfer=clamp(requestedDrive*.48/(2.45*9.81),0,.24);
  const drivenLoad=clamp(drivenAxle==="rear"?.43+loadTransfer:drivenAxle==="all"?.82:.64-loadTransfer,.34,.82);
  const totalFriction=mu*9.81;
  const driveLimit=totalFriction*drivenLoad;
  const driveUse=clamp(requestedDrive/Math.max(.1,driveLimit),0,1);
  const driveSlip=clamp(Math.max(0,requestedDrive-driveLimit)/Math.max(2,driveLimit)*.9,0,1);
  const remaining=Math.sqrt(Math.max(.08,1-driveUse*driveUse));
  const lateralDemand=Math.abs(lateralSpeed)*1.8+Math.abs(steer)*Math.min(speed,24)*.22+clamp(handbrake,0,1)*Math.min(speed,18)*.16;
  const lateralUse=clamp(lateralDemand/Math.max(.5,totalFriction*remaining),0,1);
  let lateralResponse=10.5+(2.2-10.5)*clamp(lateralUse*.82+previousSlip*.28,0,1);
  if(surface==="sand")lateralResponse*=.76;
  if(surface==="gravel")lateralResponse*=.9;
  return {driveLimit,driveSlip,lateralResponse,friction:mu};
}
