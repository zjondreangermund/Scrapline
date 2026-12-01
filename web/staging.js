import {advanceFreeRev,PERFECT_SHIFT_MIN,PERFECT_SHIFT_MAX} from './racePhysics.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a));
export const STAGING_MAX_METRES=12;
export function warmupShift(v,range={min:PERFECT_SHIFT_MIN,max:PERFECT_SHIFT_MAX}){
 const next=Math.min(v.tune.gears.length-1,v.gear+1);
 if(next===v.gear||v.stagingShiftLeft>0)return false;
 const from=v.rpm,ratio=v.tune.gears[v.gear]/v.tune.gears[next];
 v.shiftQuality=from>=range.min&&from<=range.max?'perfect':from<range.min?'early':'late';
 v.stagingShiftLeft=.17;v.stagingFeedbackLeft=.85;
 v.shiftFromRpm=from;v.gear=next;v.rpm=clamp(from*ratio,v.tune.idle,v.tune.limiter);return true;
}
// Warm-up motion and shift results are separate from official race measurements.
export function advanceWarmup(v,dt,throttle,burnout=false,traction){
 dt=clamp(dt,0,.1);throttle=clamp(throttle,0,1);
 v.gear=clamp(v.gear,1,v.tune.gears.length-1);v.speed=0;v.distance=0;v.started=false;
 v.handbrake=!!burnout;
 v.stagingShiftLeft=Math.max(0,(v.stagingShiftLeft||0)-dt);
 v.stagingFeedbackLeft=Math.max(0,(v.stagingFeedbackLeft||0)-dt);
 if(!v.stagingShiftLeft)advanceFreeRev(v,dt,throttle);
 const spinning=burnout&&throttle>.25&&v.rpm>v.tune.idle+700;
 const awd=traction?.drivenAxle==='all';
 const load=v.stagingShiftLeft>0?.32:1;
 v.tyreHeat=clamp((v.tyreHeat||0)+(spinning?Math.min(20,8+v.gear*3)*load:-2)*dt,0,100);
 v.burnoutSpin=spinning?v.rpm*2*Math.PI/60*Math.min(.19,.015+.02*v.gear)*load:0;
 v.tyreSpinLeft=spinning?.12:0;v.smokeLeft=spinning?.12:0;
 v.smokeLevel=spinning?Math.min(1,(v.rpm-v.tune.idle)/3500)*(awd?.65:1)*load:0;
 const offset=clamp(v.stagingOffset||0,0,STAGING_MAX_METRES);
 const target=spinning&&!awd?Math.min(1.65,(STAGING_MAX_METRES-offset)*1.4)*throttle*load:0;
 v.stagingSpeed=awd?0:Math.max(0,(v.stagingSpeed||0)+(target-(v.stagingSpeed||0))*(1-Math.exp(-dt*5)));
 v.stagingOffset=awd?0:Math.min(STAGING_MAX_METRES,offset+v.stagingSpeed*dt);
 if(v.stagingOffset>=STAGING_MAX_METRES)v.stagingSpeed=0;
 return spinning;
}
