import {tuningAxis} from './raceTuning.js';
import {engineBlown,failEngine} from './engineFailure.js';
// Deterministic game-scale engine condition. No random failures or factory claims.
// A fresh run starts healthy; damage during the run is not a purchased advantage.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number.isFinite(n)?n:a));
export function newEngineCondition(){return {engineBlown:false,engineFailure:'',engineHeat:78,engineHealth:100,engineLimiterSeconds:0,enginePeakHeat:78,engineAbuseTime:0};}
export function advanceEngineCondition(v,dt,throttle){
 if(!v.tune||!Number.isFinite(v.engineHealth))return v;
 if(engineBlown(v)){failEngine(v,v.engineFailure);v.rpm=0;v.engineHeat+=(78-v.engineHeat)*(1-Math.exp(-Math.max(0,Math.min(.1,dt))*.12));return v;}
 dt=clamp(dt,0,.1);throttle=clamp(throttle,0,1);
 const fraction=clamp((v.rpm-v.tune.idle)/Math.max(1,v.tune.limiter-v.tune.idle),0,1);
 const limiter=fraction>=.985&&throttle>.85;
 v.engineLimiterSeconds=clamp((v.engineLimiterSeconds||0)+(limiter?dt:-dt*2),0,30);
 v.engineAbuseTime=(v.engineAbuseTime||0)+(limiter?dt:0);
 const effects=v.tune.engineEffects||{};
 const load=throttle*fraction;
 const target=78+load*((effects.heat||0)+32+Math.max(0,(v.power||1)-1)*6+7*tuningAxis(v.setup,'ignition')-6*tuningAxis(v.setup,'mixture'))+(100-clamp(v.serviceCooling??100,25,100))*.15*throttle+(limiter?12:0);
 v.engineHeat=clamp(v.engineHeat+(target-v.engineHeat)*(1-Math.exp(-dt*(.25+(effects.cooling||0)))),65,140);
 v.enginePeakHeat=Math.max(v.enginePeakHeat||78,v.engineHeat);
 const abuse=Math.max(0,v.engineLimiterSeconds-2)*.22+Math.max(0,v.engineHeat-115)*.08*throttle+Math.max(0,v.engineHeat-130)*.12;
 v.engineHealth=clamp(v.engineHealth-abuse*dt*(1-(effects.durability||0)),0,100);
 if(v.engineHealth<=0)failEngine(v);
 return v;
}
export function engineConditionFactor(v){
 if(engineBlown(v))return 0;
 const health=Number.isFinite(v.engineHealth)?v.engineHealth:100;
 const heat=Number.isFinite(v.engineHeat)?v.engineHeat:78;
 return clamp(1-(100-health)*.004-Math.max(0,heat-112)*.008,.60,1);
}
