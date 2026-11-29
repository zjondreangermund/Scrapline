const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const DEFAULT_TRACTION={drivenAxle:'front',shiftSquealPower:{2:.85,3:1.2}};
// A single event describes the tyre sound, visible wheelspin and smoke.
export function tyreFeedback(kind,power=1,gear=1,traction=DEFAULT_TRACTION){
  const strength=clamp(power,.65,1.8);
  if(kind==='perfect-shift'){
    const threshold=(traction.shiftSquealPower||DEFAULT_TRACTION.shiftSquealPower)[gear];
    if(threshold==null||power<threshold)return null;
    return {kind,duration:.075+.02*strength,spin:.10,intensity:.55*strength,smoke:0,smokeLevel:0};
  }
  if(kind==='perfect')return {kind,duration:.12,spin:.14,intensity:.65*strength,smoke:0,smokeLevel:0};
  if(kind==='late')return {kind,duration:.85,spin:1.05,intensity:.9*strength,smoke:1.05,smokeLevel:.65*strength};
  if(kind==='spin')return {kind,duration:1.15,spin:1.4,intensity:strength,smoke:1.4,smokeLevel:.9*strength};
  return null;
}
export function applyTyreFeedback(v,effect){
  v.lastTyreFeedback=effect;
  if(!effect)return;
  v.tyreSpinLeft=Math.max(v.tyreSpinLeft||0,effect.spin);
  v.smokeLeft=Math.max(v.smokeLeft||0,effect.smoke);
  v.smokeLevel=effect.smokeLevel;
}
