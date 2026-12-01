export const QUALITY_MODES=['auto','sharp','smooth'];
export function renderScale(mode,dpr=1,racing=false,adaptive=1.25,mobile=false){
 const native=Math.max(1,Math.min(2,dpr||1));
 if(mode==='sharp')return racing&&mobile?Math.min(native,Math.max(1,Math.min(1.35,adaptive))):native;
 if(mode==='smooth')return 1;
 return Math.min(native,racing?Math.max(1,adaptive):1.75);
}
// Hold resolution at a steady 60 FPS; raising it every second at 60 FPS
// causes a resize/slowdown cycle on mobile. Increase only with spare headroom.
export function nextAdaptiveScale(scale,averageMs){
 if(averageMs>25)return Math.max(1,scale-.15);
 if(averageMs<16)return Math.min(1.5,scale+.1);
 return scale;
}
