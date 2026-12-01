// Cap the physical framebuffer on mobile before requesting a new orientation.
// Wide screens can exceed mobile compositor limits even with a valid CSS size.
export function safeSurfaceScale(width,height,scale,mobile=false,maxDimension=4096){
 const w=Math.max(1,width),h=Math.max(1,height),desired=Math.max(.25,Number.isFinite(scale)?scale:1);
 return Math.min(desired,maxDimension/w,maxDimension/h,Math.sqrt((mobile?1500000:8000000)/(w*h)),mobile&&w>h?1:Infinity);
}
// Keep the GL drawing buffer, viewport and DOM rectangle synchronized, even
// when browser fullscreen, device rotation or adaptive DPR changes mid-frame.
export function syncRenderSurface(renderer,camera,container,scale,workshopFit){
 const rect=container.getBoundingClientRect?.();
 const w=Math.max(1,Math.round(rect?.width||container.clientWidth||1)),h=Math.max(1,Math.round(rect?.height||container.clientHeight||1));
 const ratio=Math.max(.25,Number.isFinite(scale)?scale:1);
 const canvas=renderer.domElement;
 const changed=renderer.getPixelRatio()!==ratio||canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)||camera.aspect!==w/h;
 if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
 if(changed)renderer.setSize(w,h,false);
 // Explicitly reset the onscreen viewport after render-target thumbnails.
 // Three accepts CSS pixels here and multiplies by its current pixel ratio.
 if(renderer.getRenderTarget()!==null)renderer.setRenderTarget(null);
 const gl=renderer.getContext?.();
 // Use the actual allocated buffer, not the requested size, if the GPU clamps it.
 // A raw viewport call would desynchronize Three's cache, so convert back to CSS units.
 const rw=gl?.drawingBufferWidth||canvas.width,rh=gl?.drawingBufferHeight||canvas.height;
 renderer.setViewport(0,0,rw/ratio,rh/ratio);renderer.setScissorTest(false);
 if(changed){camera.clearViewOffset?.();camera.aspect=w/h;workshopFit?.(w,h);camera.updateProjectionMatrix();}
 return changed;
}
export function fullscreenActive(doc){return !!(doc.fullscreenElement||doc.webkitFullscreenElement);}
export async function toggleFullscreen(doc,screen){
 if(fullscreenActive(doc)){
  const exit=doc.exitFullscreen||doc.webkitExitFullscreen;if(!exit)return false;
  try{screen?.orientation?.unlock?.();await exit.call(doc);return true;}catch{return false;}
 }
 const root=doc.documentElement,enter=root.requestFullscreen||root.webkitRequestFullscreen;
 if(!enter)return false;
 try{await enter.call(root);return true;}catch{return false;}
}
