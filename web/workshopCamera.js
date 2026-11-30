// Preserve the garage's pixel focal length in a smaller viewport, while
// allowing the whole car to fit on narrow/short phone screens.
export function workshopZoom(referenceHeight,previewHeight,baseZoom=1,fit=Infinity){
 return Math.max(.05,Math.min(baseZoom*Math.max(1,referenceHeight)/Math.max(1,previewHeight),fit));
}
export function fitZoom(camera,corners,margin=.9){
 camera.updateMatrixWorld(true);
 const tangent=Math.tan(camera.fov*Math.PI/360);let limit=Infinity;
 for(const point of corners){
  const p=point.clone().applyMatrix4(camera.matrixWorldInverse),depth=-p.z;
  if(depth<=camera.near)return .05;
  if(Math.abs(p.x)>1e-6)limit=Math.min(limit,margin*depth*tangent*camera.aspect/Math.abs(p.x));
  if(Math.abs(p.y)>1e-6)limit=Math.min(limit,margin*depth*tangent/Math.abs(p.y));
 }
 return limit;
}
