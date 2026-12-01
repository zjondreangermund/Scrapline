// Keep the GL drawing buffer, viewport and DOM rectangle synchronized, even
// when browser fullscreen, device rotation or adaptive DPR changes mid-frame.
export function syncRenderSurface(renderer,camera,container,scale,workshopFit){
 const w=Math.max(1,Math.round(container.clientWidth||1)),h=Math.max(1,Math.round(container.clientHeight||1));
 const ratio=Math.max(.25,Number.isFinite(scale)?scale:1);
 const canvas=renderer.domElement;
 const changed=renderer.getPixelRatio()!==ratio||canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)||camera.aspect!==w/h;
 if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
 if(changed)renderer.setSize(w,h,false);
 // Explicitly reset the onscreen viewport after render-target thumbnails.
 // Three accepts CSS pixels here and multiplies by its current pixel ratio.
 if(renderer.getRenderTarget()!==null)renderer.setRenderTarget(null);
 renderer.setViewport(0,0,w,h);renderer.setScissorTest(false);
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
