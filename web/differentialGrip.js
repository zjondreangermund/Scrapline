// Game-tuned differential behaviour; stock trim and aftermarket setup vary.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const LSD_CARS=new Set(['bmw-m3-e30','bmw-m3-e92','bmw-m3-e46','bmw-m4-f82','porsche-gt3-rs','honda-dc5','honda-ek9-2000','honda-ek9-1998','honda-db8','honda-s2000','honda-fk8-2018','supra-mk4','mazda-rx7','skyline-r33','skyline-r35','golf-r-mk7']);
export function differentialMode(traction){return traction?.drivenAxle==='all'?'locked':traction?.differential||'open';}
function hash(n){const x=Math.sin(n*78.233+19.19)*43758.5453;return x-Math.floor(x);}
export function beginGripAttempt(v,traction,kind='burnout'){
 const n=(v.gripAttempt||0)+1;v.gripAttempt=n;
 const seed=(v.gripSeed||0)*31+n+(kind==='launch'?1000:0);
 const mode=differentialMode(traction);
 v.gripMode=mode;v.gripSide=hash(seed)<.5?-1:1;
 v.gripVariation=.70+hash(seed+7)*.60;
 v.gripLane=(hash(seed+13)-.5)*.62;
 v.gripAxle=traction?.drivenAxle||'front';
}
export function wheelSlip(v,side){
 if(!v?.tyreSpinLeft)return 0;
 if(v.gripMode!=='open')return 1;
 return side===v.gripSide?1:.075;
}
export function launchGrip(v,dt){
 const spinning=v.started&&v.tyreSpinLeft>0&&v.gear===1&&v.gripMode==='open';
 const amount=spinning?(v.launchKind==='spin'?1:v.launchKind==='late'?.55:.12):0;
 const axle=v.gripAxle==='rear'?1:.55,side=v.gripSide||1;
 const target=amount*side*axle*(v.gripVariation||1);
 const smooth=1-Math.exp(-dt*(spinning?5:6));
 v.launchYaw=(v.launchYaw||0)+(.12*target-(v.launchYaw||0))*smooth;
 v.launchLateral=(v.launchLateral||0)+(-.30*target-(v.launchLateral||0))*smooth;
}
