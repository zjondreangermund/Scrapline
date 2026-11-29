const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Mix adjacent recorded RPM ranges; each recording stays close to its native
// pitch. The continuous log-RPM blend prevents timbre jumps between samples.
export function engineLayerMix(rpm,throttle,layers){
  const result=layers.map(()=>({weight:0,rate:1}));if(!layers.length)return result;
  let low=0;while(low<layers.length-1&&rpm>layers[low+1].baseRpm)low++;
  const high=Math.min(low+1,layers.length-1);
  const u=low===high?0:clamp(Math.log(Math.max(1,rpm)/layers[low].baseRpm)/Math.log(layers[high].baseRpm/layers[low].baseRpm),0,1);
  result[low].weight=Math.cos(u*Math.PI/2);if(high!==low)result[high].weight=Math.sin(u*Math.PI/2);
  for(let i=0;i<layers.length;i++){
    result[i].rate=clamp(rpm/layers[i].baseRpm,.5,2.1);
    // Idle is quiet; load layers gain bark when the throttle opens.
    result[i].weight*=layers[i].role==='idle'?.48+.2*throttle:.4+.6*throttle;
  }
  return result;
}
export function shiftEnvelope(now,shift){
  if(!shift||now>=shift.end)return {torque:1,rpm:null};
  const u=clamp((now-shift.start)/(shift.end-shift.start),0,1);
  // Clutch unload -> clean RPM drop -> torque catches in the next gear.
  const torque=u<.55?.06:.06+.94*(u-.55)/.45;
  const rpm=Number.isFinite(shift.from)&&Number.isFinite(shift.to)?shift.from+(shift.to-shift.from)*Math.min(1,u/.7):null;
  return {torque,rpm};
}

// Once launched, keep the selected staging recordings and their relative levels.
// Only playback speed follows RPM; do not substitute a different engine timbre.
export function lockedEngineMix(rpm,layers,tone){
  return layers.map((layer,i)=>({weight:tone.weights[i]||0,rate:clamp(rpm/layer.baseRpm,.125,8)}));
}
