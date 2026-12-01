import {advanceFreeRev} from './racePhysics.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a));
export function warmupShift(v){
 const next=Math.min(3,v.tune.gears.length-1,v.gear+1);
 if(next===v.gear)return false;
 const ratio=v.tune.gears[v.gear]/v.tune.gears[next];
 v.gear=next;v.rpm=clamp(v.rpm*ratio,v.tune.idle,v.tune.limiter);return true;
}
// Warm-up motion is deliberately separate from race speed, distance and statistics.
export function advanceWarmup(v,dt,throttle,burnout=false,traction){
 dt=clamp(dt,0,.1);throttle=clamp(throttle,0,1);
 v.gear=clamp(v.gear,1,Math.min(3,v.tune.gears.length-1));v.speed=0;v.distance=0;v.started=false;
 v.handbrake=!!burnout;advanceFreeRev(v,dt,throttle);
 const spinning=burnout&&throttle>.25&&v.rpm>v.tune.idle+700;
 const awd=traction?.drivenAxle==='all';
 v.tyreHeat=clamp((v.tyreHeat||0)+(spinning?(v.gear===3?17:v.gear===2?14:11):-2)*dt,0,100);
 v.burnoutSpin=spinning?v.rpm*2*Math.PI/60*[0,.035,.055,.075][v.gear]:0;
 v.tyreSpinLeft=spinning?.12:0;v.smokeLeft=spinning?.12:0;
 v.smokeLevel=spinning?Math.min(1,(v.rpm-v.tune.idle)/3500)*(awd?.65:1):0;
 const offset=clamp(v.stagingOffset||0,0,4);
 const target=spinning&&!awd?Math.min(1.25,(4-offset)*1.4)*throttle:0;
 v.stagingSpeed=awd?0:Math.max(0,(v.stagingSpeed||0)+(target-(v.stagingSpeed||0))*(1-Math.exp(-dt*5)));
 v.stagingOffset=awd?0:Math.min(4,offset+v.stagingSpeed*dt);
 if(v.stagingOffset>=4)v.stagingSpeed=0;
 return spinning;
}
