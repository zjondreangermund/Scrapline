import * as THREE from 'three';
import {wheelSlip} from './differentialGrip.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const MARK_Y=.031;
export const MARK_LIMIT=8192;
export function tyreMarkStyle(v,phase){
 if(!(v?.tyreSpinLeft>0))return null;
 const power=clamp(v.power||1,.65,2.8);
 if(phase==='warmup'&&v.handbrake)return {kind:'burnout',width:.20,opacity:clamp(.45+(v.smokeLevel||0)*.21,.45,.93)};
 if(phase!=='running'||!v.started)return null;
 if(v.gear>1)return v.shiftQuality==='perfect'?{kind:'chirp',width:.15,opacity:.58}:null;
 if(v.launchKind==='spin')return {kind:'spin',width:.20,opacity:clamp(.63+.12*power,.65,.95)};
 if(v.launchKind==='late')return {kind:'late',width:.18,opacity:.61};
 if(v.launchKind==='perfect')return {kind:'perfect',width:.16,opacity:.65};
 return null;
}
// Soft rubber edges, longitudinal tread streaks. No DOM or external texture.
function rubberTexture(){
 const w=32,h=8,data=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,u=x/(w-1),edge=clamp(Math.min(u,1-u)*10,0,1),groove=x%7===0?.64:1;data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(255*edge*groove);}
 const tex=new THREE.DataTexture(data,w,h,THREE.RGBAFormat);tex.needsUpdate=true;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearFilter;return tex;
}
// One bounded dynamic mesh for the entire track session; old marks only
// overwritten if the capacity is exhausted, never faded by race time.
export class SkidMarks{
 constructor(track,limit=MARK_LIMIT){
  this.track=track;this.limit=limit;this.count=0;this.cursor=0;this.active=new Map();
  this.geometry=new THREE.BufferGeometry();
  const positions=new Float32Array(limit*12),colors=new Float32Array(limit*16),uvs=new Float32Array(limit*8),indices=new Uint32Array(limit*6);
  for(let i=0;i<limit;i++){const v=i*4;indices.set([v,v+1,v+2,v+2,v+1,v+3],i*6);uvs.set([0,0,1,0,0,1,1,1],i*8);}
  this.geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
  this.geometry.setAttribute('color',new THREE.BufferAttribute(colors,4).setUsage(THREE.DynamicDrawUsage));
  this.geometry.setAttribute('uv',new THREE.BufferAttribute(uvs,2));this.geometry.setIndex(new THREE.BufferAttribute(indices,1));this.geometry.setDrawRange(0,0);
  this.texture=rubberTexture();this.material=new THREE.MeshBasicMaterial({map:this.texture,vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  this.mesh=new THREE.Mesh(this.geometry,this.material);this.mesh.name='PersistentTyreMarks';this.mesh.frustumCulled=false;this.mesh.renderOrder=1;track.add(this.mesh);
 }
 breakPaths(){this.active.clear();}
 clear(){this.breakPaths();this.cursor=this.count=0;this.geometry.setDrawRange(0,0);}
 dispose(){this.clear();this.mesh.removeFromParent();this.geometry.dispose();this.material.dispose();this.texture.dispose();}
 segment(a,b,style,width){
  const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<.001)return;
  const nx=-dz/len*width/2,nz=dx/len*width/2,i=this.cursor;
  const pos=this.geometry.attributes.position,col=this.geometry.attributes.color;
  pos.array.set([a.x+nx,MARK_Y,a.z+nz,a.x-nx,MARK_Y,a.z-nz,b.x+nx,MARK_Y,b.z+nz,b.x-nx,MARK_Y,b.z-nz],i*12);
  const darkness=style.kind==='perfect'||style.kind==='chirp'?.065:.038;
  for(let j=0;j<4;j++)col.array.set([darkness,darkness,darkness,style.opacity],i*16+j*4);
  pos.addUpdateRange(i*12,12);col.addUpdateRange(i*16,16);pos.needsUpdate=col.needsUpdate=true;
  this.cursor=(i+1)%this.limit;this.count=Math.min(this.limit,this.count+1);this.geometry.setDrawRange(0,this.count*6);
 }
 sample(wheel,point,style,forward,width){
  if(!style){this.active.delete(wheel);return;}
  const p={x:point.x,z:point.z};if(!Number.isFinite(p.x)||!Number.isFinite(p.z)||Math.abs(p.x)>5.5){this.active.delete(wheel);return;}
  const previous=this.active.get(wheel);
  const w=width||style.width;
  if(!previous||previous.kind!==style.kind||Math.hypot(p.x-previous.x,p.z-previous.z)>6){
   // A small initial contact patch also leaves a mark on stationary AWD.
   const n=Math.hypot(forward.x,forward.z)||1,half=style.kind==='burnout'?.13:.055;
   const fx=forward.x/n*half,fz=forward.z/n*half;
   this.segment({x:p.x-fx,z:p.z-fz},{x:p.x+fx,z:p.z+fz},style,w);
   this.active.set(wheel,{...p,kind:style.kind});return;
  }
  if(Math.hypot(p.x-previous.x,p.z-previous.z)<.035)return;
  this.segment(previous,p,style,w);this.active.set(wheel,{...p,kind:style.kind});
 }
 update(car,wheels,v,phase){
  if(!car||!wheels)return;
  const style=tyreMarkStyle(v,phase);
  if(!style){for(const wheel of wheels)this.active.delete(wheel);return;}
  car.updateWorldMatrix(true,true);
  const forward=new THREE.Vector3(0,0,-1).transformDirection(car.matrixWorld);
  // Project the actual rotating/steering hub positions onto the track.
  for(const wheel of wheels){
   const point=this.track.worldToLocal(wheel.getWorldPosition(new THREE.Vector3()));
   const side=wheel.userData.gripSide??(car.worldToLocal(wheel.getWorldPosition(new THREE.Vector3())).x<0?-1:1),slip=wheelSlip(v,side);
   this.sample(wheel,point,slip>.15?{...style,opacity:style.opacity*slip}:null,forward,clamp((wheel.userData.radius||.3)*.63,.14,.25)*(style.width/.20));
  }
 }
}
