import * as T from 'three';
import {engineBlown,engineFailurePcm,engineFailureMessage} from './engineFailure.js';
export function engineSmokeOrigin(car,engine){
 car.updateWorldMatrix(true,true);const assembly=engine||car.getObjectByName('EngineAssembly')||car.getObjectByName('ReplicaExterior');
 if(assembly){const b=new T.Box3().setFromObject(assembly);if(!b.isEmpty()){const p=b.getCenter(new T.Vector3());p.y=b.max.y;return p;}}
 const b=new T.Box3().setFromObject(car),size=b.getSize(new T.Vector3()),p=b.getCenter(new T.Vector3());
 const forward=new T.Vector3(0,0,1).transformDirection(car.matrixWorld);let id=car.userData?.vehicleId||'';if(!id)car.traverse(o=>{id ||= o.userData?.vehicleId||'';});const offset=/porsche/.test(id)?-.30:/audi-r8|lamborghini|ferrari/.test(id)?-.16:.27;p.addScaledVector(forward,Math.max(size.x,size.z)*offset);p.y=b.min.y+size.y*.53;return p;
}
export class EngineFailureFx{
 constructor(scene){this.scene=scene;this.particles=[];this.triggered=false;this.credit=0;this.age=0;}
 texture(){if(this.map)return this.map;const n=32,data=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,r=Math.hypot((x+.5)/n*2-1,(y+.5)/n*2-1);data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(255*Math.max(0,1-r)**2);}this.map=new T.DataTexture(data,n,n);this.map.needsUpdate=true;return this.map;}
 tick(dt,car,vehicle,audio,engine,notice=()=>{}){
  if(!car||!engineBlown(vehicle)){if(this.triggered)this.clear();return false;}
  dt=Math.max(0,Math.min(.1,dt));const first=!this.triggered;
  if(first){this.triggered=true;this.age=0;this.credit=6;notice(engineFailureMessage(vehicle));this.play(audio);}
  if(audio&&(audio.muted||audio.pageActive===false||audio.owner?.muted||audio.owner?.pageActive===false))this.stopSound();
  this.age+=dt;this.credit+=dt*(this.age<3?10:5);const count=Math.min(6,Math.floor(this.credit),Math.max(0,24-this.particles.length));this.credit=Math.min(6,this.credit-count);
  if(count){const origin=engineSmokeOrigin(car,engine);for(let i=0;i<count;i++){const mat=new T.SpriteMaterial({map:this.texture(),color:vehicle.engineFailure==='overheat'?0xd7dde0:0x8e99a1,transparent:true,opacity:.48,depthWrite:false});const mesh=new T.Sprite(mat);mesh.position.copy(origin).add(new T.Vector3((Math.random()-.5)*.20,0,(Math.random()-.5)*.20));mesh.scale.setScalar(.30+Math.random()*.18);this.scene.add(mesh);this.particles.push({mesh,life:0,vx:(Math.random()-.5)*.24,vz:(Math.random()-.5)*.24});}}
  for(let i=this.particles.length-1;i>=0;i--){const p=this.particles[i];p.life+=dt;p.mesh.position.x+=p.vx*dt;p.mesh.position.z+=p.vz*dt;p.mesh.position.y+=dt*.65;p.mesh.scale.multiplyScalar(1+dt*.65);p.mesh.material.opacity=.48*Math.max(0,1-p.life/3);if(p.life>=3){p.mesh.removeFromParent();p.mesh.material.dispose();this.particles.splice(i,1);}}
  return first;
 }
 play(audio){const ctx=audio?.ctx;if(!ctx||audio.muted||audio.pageActive===false||audio.owner?.muted||audio.owner?.pageActive===false||ctx.state==='suspended')return;this.stopSound();const pcm=engineFailurePcm(ctx.sampleRate),buffer=ctx.createBuffer(1,pcm.length,ctx.sampleRate);buffer.getChannelData(0).set(pcm);const source=ctx.createBufferSource();source.buffer=buffer;const gain=ctx.createGain();gain.gain.value=audio.owner ? .28 : .55;source.connect(gain);gain.connect(ctx.destination);this.source=source;this.gain=gain;source.onended=()=>{source.disconnect();gain.disconnect();if(this.source===source){this.source=null;this.gain=null;}};source.start();}
 stopSound(){if(this.source){try{this.source.stop();}catch{}this.source.disconnect();this.gain?.disconnect();this.source=this.gain=null;}}
 clear(){this.stopSound();for(const p of this.particles){p.mesh.removeFromParent();p.mesh.material.dispose();}this.particles=[];this.map?.dispose();this.map=null;this.triggered=false;this.credit=0;this.age=0;}
}
