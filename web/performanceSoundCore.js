import {CombustionEngine} from './combustionCore.js';
import {TwinTurboFlow} from './twinTurboSoundCore.js';
// Per-vehicle original sound design. Turbo airflow is separate from the body,
// avoiding stacked generic turbo layers or repitched substitute recordings.
export class PerformanceSoundEngine{
 constructor(sr,config,boost){this.body=new CombustionEngine(sr,{...config,turbo:0});this.flow=boost?new TwinTurboFlow(sr,{stages:boost==='single'?1:2,parallel:true}):null;}
 render(output,rpm,throttle,level){this.body.render(output,rpm,throttle,level);this.flow?.render(output,rpm,throttle,level);}
}
