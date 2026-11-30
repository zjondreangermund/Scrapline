import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {launchLampState} from './launchLights.js';
import {dressFarmer} from './starterClothes.js';
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function starterPose(phase,countdown,elapsed){
 const state=launchLampState(countdown,phase),visible=phase==='countdown'||phase==='running'&&elapsed<3;
 let left=[.10,-1,.10],right=[-.10,-1,.10];
 const checkL=[1,.2,.15],checkR=[-1,.2,.15],upL=[.26,1,.03],upR=[-.26,1,.03];
 const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
 if(state==='yellow1')left=checkL;
 else if(state==='yellow2'){const t=smooth((2-countdown)/.2);left=mix(checkL,left,t);right=mix(right,checkR,t);}
 else if(state==='ready'){const t=smooth((1-countdown)/.35);left=mix(left,upL,t);right=mix(checkR,upR,t);}
 else if(state==='green'){const t=smooth(elapsed/.24);left=mix(upL,left,t);right=mix(upR,right,t);}
 return {visible,x:0,z:-2,action:'idle',state,left,right};
}
// Preserve the animation's joint twist while aiming an actual skinned arm.
function aimJoint(bone,child,direction){
 if(!bone||!child)return;
 bone.updateWorldMatrix(true,true);
 const from=child.getWorldPosition(new T.Vector3()).sub(bone.getWorldPosition(new T.Vector3())).normalize();
 const delta=new T.Quaternion().setFromUnitVectors(from,new T.Vector3(...direction).normalize());
 const world=bone.getWorldQuaternion(new T.Quaternion()).premultiply(delta);
 const parent=bone.parent.getWorldQuaternion(new T.Quaternion()).invert();bone.quaternion.copy(parent.multiply(world));
 bone.updateWorldMatrix(true,true);
}
export class RaceStarter{
 constructor(track){this.root=new T.Group();this.root.name='MeadowMarketFemaleStarter';track.add(this.root);this.root.visible=false;this.ready=typeof window==='undefined'?Promise.resolve():this.load().catch(error=>{console.warn('Race starter unavailable',error);});}
 async load(){
  const asset=await new GLTFLoader().loadAsync('/game/assets/race-starter.glb');this.prepare(asset);
 }
 prepare(asset){
  this.model=asset.scene;
  const bounds=new T.Box3().setFromObject(this.model),scale=1.76/(bounds.max.y-bounds.min.y);this.model.scale.setScalar(scale);this.model.position.y=-bounds.min.y*scale+.07;this.root.add(this.model);
  this.model.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.material=(Array.isArray(o.material)?o.material:[o.material]).map(m=>{m=m.clone();m.roughness=.85;m.metalness=0;return m;});if(o.material.length===1)o.material=o.material[0];}});dressFarmer(this.model,'lady');
  this.mixer=new T.AnimationMixer(this.model);this.actions={};for(const [key,name] of [['idle','Idle_Neutral']]){const original=asset.animations.find(c=>c.name.split('|').pop()===name);if(original){const clip=original.clone();clip.tracks=clip.tracks.filter(t=>!/^Root\.position$/.test(t.name));this.actions[key]=this.mixer.clipAction(clip);}}
  this.root.rotation.y=0; // The farm rig faces +Z, toward the staged drivers.
 }
 update(dt,{phase,countdown=0,elapsed=0,networkPaused=false}){
  const pose=starterPose(phase,countdown,elapsed);this.root.visible=pose.visible;if(!pose.visible||!this.model)return;
  this.root.position.set(pose.x,0,pose.z);this.root.rotation.y=0;
  const action=this.actions[pose.action]||this.actions.idle;if(action&&action!==this.current){this.current?.fadeOut(.12);action.reset().fadeIn(.12).play();this.current=action;}
  if(!networkPaused)this.mixer.update(Math.min(.1,Math.max(0,dt)));
  for(const [side,direction] of [['L',pose.left],['R',pose.right]]){
   const upper=this.model.getObjectByName('UpperArm'+side),lower=this.model.getObjectByName('LowerArm'+side),wrist=this.model.getObjectByName('Wrist'+side);
   aimJoint(upper,lower,direction);
   const forearm=[direction[0]*.7,direction[1],direction[2]+.13];aimJoint(lower,wrist,forearm);
  }
 }
}
