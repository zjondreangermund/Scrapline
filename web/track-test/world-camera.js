const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const finite=(x,f)=>Number.isFinite(x)?x:f;
// These wider inspection limits belong only to the private world.
export function worldView(raw={}){raw||={};return {mode:['orbit','chase','drone','hood'].includes(raw.mode)?raw.mode:'orbit',distance:clamp(finite(raw.distance,4),1.4,18),height:clamp(finite(raw.height,2.8),1.2,4.5),yaw:finite(raw.yaw,.6),pitch:clamp(finite(raw.pitch,.18),-.15,1.35),locked:raw.locked===true};}
export function orbitCameraPose({distance,yaw,pitch,focus=1.05,portrait=false}){
 const radius=clamp(distance,1.4,18),elevation=clamp(pitch,-.15,1.35),flat=radius*Math.cos(elevation);
 return {offset:[Math.sin(yaw)*flat,focus+Math.sin(elevation)*radius,Math.cos(yaw)*flat],look:[0,focus,0],fov:portrait?58:50};
}
