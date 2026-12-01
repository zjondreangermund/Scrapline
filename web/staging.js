import {advanceFreeRev} from './racePhysics.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a));
export function warmupShift(v){v.gear=v.gear===1?2:1;v.rpm=Math.max(v.tune.idle,Math.min(v.tune.limiter,v.rpm*(v.gear===2?.68:1.2)));}
export function advanceWarmup(v,dt,throttle,burnout=false){
 dt=clamp(dt,0,.1);throttle=clamp(throttle,0,1);v.gear=v.gear===2?2:1;v.speed=0;v.distance=0;v.started=false;
 advanceFreeRev(v,dt,throttle);const spinning=burnout&&throttle>.25&&v.rpm>v.tune.idle+700;
 v.tyreHeat=clamp((v.tyreHeat||0)+(spinning?(v.gear===2?14:11):-2)*dt,0,100);
 v.burnoutSpin=spinning?v.rpm*2*Math.PI/60*(v.gear===2?.055:.035):0;v.tyreSpinLeft=spinning?.12:0;v.smokeLeft=spinning?.12:0;v.smokeLevel=spinning?Math.min(1,(v.rpm-v.tune.idle)/3500):0;
 return spinning;
}
