// Engine unload, falling revs, clutch engagement and recovery. Audio-clock
// timing keeps the entire shift audible even when a mobile render frame stalls.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function driveShiftEnvelope(seconds,shift){
 if(!shift||seconds<shift.start||seconds>=shift.start+shift.duration)return {torque:1,rpm:null};
 const u=clamp((seconds-shift.start)/shift.duration,0,1);
 const unload=u<.12?1-.94*u/.12:u<.44?.06:u<.76?.06+1.04*(u-.44)/.32:1.1-.1*(u-.76)/.24;
 // Revs fall while the clutch is open, then settle into the next gear. There is
 // no repeating limiter tremolo, fake gear loop, echo, or sustained boost sound.
 const x=clamp(u/.58,0,1),drop=x*x*(3-2*x);
 return {torque:unload,rpm:shift.from+(shift.to-shift.from)*drop};
}
export function driveShift(from,to,fast=false){
 if(!Number.isFinite(from)||!Number.isFinite(to)||from<=0||to<=0||to>=from)return null;
 return {from,to,duration:fast?.075:.17};
}
