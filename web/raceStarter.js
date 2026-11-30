import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {dressFarmer} from './starterClothes.js';
export function starterPose(phase,countdown,elapsed){
 const staged=phase==='countdown',leaving=phase==='running'&&elapsed<2;
 return {visible:staged||leaving,x:staged?0:Math.min(8,Math.max(0,elapsed)*6),z:staged?-2:-2-Math.min(2,elapsed),action:staged?(countdown<2.6?'wave':'idle'):leaving?'run':'idle',flagUp:staged&&countdown>0};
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
  this.mixer=new T.AnimationMixer(this.model);this.actions={};for(const [key,name] of [['idle','Idle_Neutral'],['wave','Wave'],['run','Run']]){const original=asset.animations.find(c=>c.name.split('|').pop()===name);if(original){const clip=original.clone();clip.tracks=clip.tracks.filter(t=>!/^Root\.position$/.test(t.name));this.actions[key]=this.mixer.clipAction(clip);}}
  this.root.rotation.y=0; // The farm rig faces +Z, toward the staged drivers.
 }
 update(dt,{phase,countdown=0,elapsed=0,networkPaused=false}){
  const pose=starterPose(phase,countdown,elapsed);this.root.visible=pose.visible;if(!pose.visible||!this.model)return;
  this.root.position.set(pose.x,0,pose.z);this.root.rotation.y=pose.action==='run'?Math.PI/2:0;
  const action=this.actions[pose.action]||this.actions.idle;if(action&&action!==this.current){this.current?.fadeOut(.12);action.reset().fadeIn(.12).play();this.current=action;}
  if(!networkPaused)this.mixer.update(Math.min(.1,Math.max(0,dt)));
 }
}
