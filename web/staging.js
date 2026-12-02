import {engineBlown} from './engineFailure.js';
import {advanceFreeRev,PERFECT_SHIFT_MIN,PERFECT_SHIFT_MAX} from './racePhysics.js';
import {deliveryFactor,tuningAxis} from './raceTuning.js';
import {beginGripAttempt} from './differentialGrip.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a));
export const STAGING_MAX_METRES=12;
export function warmupShift(v,range={min:PERFECT_SHIFT_MIN,max:PERFECT_SHIFT_MAX}){
 if(engineBlown(v))return false;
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
 const spinning=!engineBlown(v)&&burnout&&throttle>.25&&v.rpm>v.tune.idle+700;
 const awd=traction?.drivenAxle==='all';
 if(!burnout||throttle<.18)v.gripActive=false;
 if(spinning&&!v.gripActive){beginGripAttempt(v,traction);v.gripActive=true;v.stagingSwayTime=0;if(!awd)v.stagingLateral=v.gripLane;}
 const load=v.stagingShiftLeft>0?.32:1;
 v.tyreHeat=clamp((v.tyreHeat||0)+(spinning?Math.min(20,8+v.gear*3)*load:-2)*dt,0,100);
 v.burnoutSpin=spinning?v.rpm*2*Math.PI/60*Math.min(.19,.015+.02*v.gear)*load:0;
 v.tyreSpinLeft=spinning?.12:0;v.smokeLeft=spinning?.12:0;
 // Power includes the server-validated intake, exhaust, ECU and internal upgrades.
 const power=clamp((v.power||1)*deliveryFactor(v),.55,2.8);
 const grip=1+.12*tuningAxis(v.setup,'tyres');
 const slip=spinning?clamp((v.rpm-v.tune.idle)/3500,0,1)*throttle*load:0;
 v.smokeLevel=spinning?clamp(slip*(.35+.85*power)*grip*(awd?.90:1),0,3):0;
 // Rear drive steps its tail out; front drive tugs the nose. AWD stays
 // straight. Limit the excursion within each lane, independently of race ET.
 const axle=traction?.drivenAxle||'front';
 v.stagingSwayTime=(v.stagingSwayTime||0)+(spinning?dt:0);
 const direction=(v.gripSide||1)*Math.sin(Math.min(Math.PI,v.stagingSwayTime*1.3))*(v.gripVariation||1);
 const amplitude=clamp((.58+.42*power)*slip*grip,0,1.35);
 const yawLimit=axle==='rear'?.22:axle==='front'?.085:0;
 const sideLimit=axle==='rear'?.42:axle==='front'?.22:0;
 const split=v.gripMode==='open'?1:0;
 const targetYaw=direction*yawLimit*amplitude*split,targetSide=awd||!burnout?0:(v.gripLane||0)+direction*sideLimit*amplitude*split*(axle==='rear'?-1:1);
 v.stagingYaw=(v.stagingYaw||0)+(targetYaw-(v.stagingYaw||0))*(1-Math.exp(-dt*3.8));
 v.stagingLateral=clamp((v.stagingLateral||0)+(targetSide-(v.stagingLateral||0))*(1-Math.exp(-dt*3.2)),-.55,.55);
 const offset=clamp(v.stagingOffset||0,0,STAGING_MAX_METRES);
 const target=spinning&&!awd?Math.min(1.65,(STAGING_MAX_METRES-offset)*1.4)*throttle*load:0;
 v.stagingSpeed=awd?0:Math.max(0,(v.stagingSpeed||0)+(target-(v.stagingSpeed||0))*(1-Math.exp(-dt*5)));
 v.stagingOffset=awd?0:Math.min(STAGING_MAX_METRES,offset+v.stagingSpeed*dt);
 if(v.stagingOffset>=STAGING_MAX_METRES)v.stagingSpeed=0;
 return spinning;
}
