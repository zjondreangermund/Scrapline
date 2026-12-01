import {CombustionEngine} from './combustionCore.js';
// Original 3.5-litre twin-turbo V6-inspired sound design, not an OEM recording.
// Preview only: no production vehicle audio profile is changed.
export const RAPTOR_PREVIEW={cylinders:6,banks:[0,1,0,1,0,1],displacement:3.5,exhaust:[92,310,920],intake:[230,1080],pulse:.0027,rasp:.18,turbo:.5};
export const RAPTOR_LIMITER_RPM=6500;
export function limiterIgnition(time,rpm,throttle){
 return rpm>=RAPTOR_LIMITER_RPM-55&&throttle>.6?((time*8.5)%1<.54?1:0):1;
}
export class RaptorPreviewEngine{
 constructor(sampleRate){this.sr=sampleRate;this.engine=new CombustionEngine(sampleRate,RAPTOR_PREVIEW);this.frames=0;this.gate=1;this.smooth=1-Math.exp(-1/(sampleRate*.0025));}
 render(output,rpm,throttle,level){
  rpm=Math.max(0,Math.min(RAPTOR_LIMITER_RPM,Number.isFinite(rpm)?rpm:0));
  throttle=Math.max(0,Math.min(1,Number.isFinite(throttle)?throttle:0));
  const cutting=limiterIgnition(this.frames/this.sr,rpm,throttle)===0;
  this.engine.render(output,cutting?rpm-110:rpm,throttle,level);
  for(let i=0;i<output.length;i++){
   const ignition=limiterIgnition((this.frames+i)/this.sr,rpm,throttle);
   this.gate+=(ignition-this.gate)*this.smooth;
   // Brief ignition-cut bursts with a short exhaust tail, without loop seams.
   output[i]*=.09+.91*this.gate;
  }
  this.frames+=output.length;
 }
}
