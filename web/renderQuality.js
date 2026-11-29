export const QUALITY_MODES=['auto','sharp','smooth'];
export function renderScale(mode,dpr=1,racing=false,adaptive=1.25){
 const native=Math.max(1,Math.min(2,dpr||1));
 if(mode==='sharp')return native;
 if(mode==='smooth')return 1;
 return Math.min(native,racing?Math.max(1,adaptive):1.75);
}
export function nextAdaptiveScale(scale,averageMs){
 if(averageMs>34)return Math.max(1,scale-.15);
 if(averageMs<20)return Math.min(1.5,scale+.1);
 return scale;
}
