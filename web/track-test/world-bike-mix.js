const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// The same native-RPM blend is used for your bike and nearby online riders.
// Never sweep an idle recording through the entire rev range.
export function bikeLayerMix(rpm,throttle,layers){
 rpm=Number.isFinite(rpm)?Math.max(0,rpm):1300;throttle=Number.isFinite(throttle)?clamp(throttle,0,1):0;
 const mix=layers.map(l=>({weight:0,rate:clamp(rpm/l.baseRpm,.45,2.5)}));if(!layers.length)return mix;
 let low=0;while(low<layers.length-1&&rpm>layers[low+1].baseRpm)low++;
 const high=Math.min(low+1,layers.length-1),u=low===high?0:clamp(Math.log(Math.max(1,rpm)/layers[low].baseRpm)/Math.log(layers[high].baseRpm/layers[low].baseRpm),0,1);
 mix[low].weight=Math.cos(u*Math.PI/2);if(high!==low)mix[high].weight=Math.sin(u*Math.PI/2);
 for(let i=0;i<layers.length;i++)mix[i].weight*=layers[i].role==='idle'?.48+.2*throttle:.4+.6*throttle;
 return mix;
}
