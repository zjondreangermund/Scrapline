export const QUALITY_MODES=['auto','sharp','smooth'];
export function renderScale(mode,dpr=1,racing=false,adaptive=1.25,mobile=false){
 const native=Math.max(1,Math.min(2,dpr||1)),mobileScale=Math.max(.6,Math.min(1,adaptive));
 if(mobile){if(mode==='smooth')return Math.min(.8,mobileScale);if(racing||mode==='auto')return mobileScale;return Math.min(native,1.35);}
 if(mode==='sharp')return native;
 if(mode==='smooth')return 1;
 return Math.min(native,racing?Math.max(1,adaptive):1.75);
}
// Keep desktop quality behavior. Mobile can reduce actual framebuffer pixels
// below CSS size without changing model detail, controls, physics or audio.
export function nextAdaptiveScale(scale,averageMs,mobile=false){
 if(mobile){if(averageMs>25)return Math.max(.6,Math.round((scale-.1)*100)/100);if(averageMs<17.5)return Math.min(1,Math.round((scale+.05)*100)/100);return scale;}
 if(averageMs>25)return Math.max(1,scale-.15);
 if(averageMs<16)return Math.min(1.5,scale+.1);
 return scale;
}
