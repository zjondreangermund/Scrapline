const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const wrapAngle=v=>((v+180)%360+360)%360-180;
export class PlacementGesture{
 constructor(){this.points=new Map();this.base=null;}
 reset(layer,bounds){if(!this.points.size){this.base=null;return;}const p=[...this.points.values()],center=p.reduce((a,b)=>({x:a.x+b.x/p.length,y:a.y+b.y/p.length}),{x:0,y:0});this.base={layer:{...layer},bounds,center,distance:p.length>1?Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y):0,angle:p.length>1?Math.atan2(p[1].y-p[0].y,p[1].x-p[0].x):0};}
 down(id,point,layer,bounds){this.points.set(id,point);this.reset(layer,bounds);}
 move(id,point){if(!this.points.has(id)||!this.base)return null;this.points.set(id,point);const p=[...this.points.values()],b=this.base,center=p.reduce((a,c)=>({x:a.x+c.x/p.length,y:a.y+c.y/p.length}),{x:0,y:0});let scale=b.layer.scale,rotation=b.layer.rotation;if(p.length>1&&b.distance>2){scale*=Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y)/b.distance;rotation+=(Math.atan2(p[1].y-p[0].y,p[1].x-p[0].x)-b.angle)*180/Math.PI;}return {x:clamp(b.layer.x+(center.x-b.center.x)/b.bounds.width,-.5,.5),y:clamp(b.layer.y-(center.y-b.center.y)/b.bounds.height,-.5,.5),scale:clamp(scale,.05,2),rotation:wrapAngle(rotation)};}
 up(id,layer,bounds){this.points.delete(id);this.reset(layer,bounds);}
 clear(){this.points.clear();this.base=null;}
}
