import {sceneryLOD} from './sceneryLOD.js';
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js';
// Reuse the actual textured, rigged human assets already shipped by CRANK.
// Bake a standing pose once, then render static instanced meshes for mobile.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {normalizeDriverGLB} from './workshopAssets.js';
export const CROWD_SOURCES=Object.freeze({male:'/assets/workshop/racer_bikecar.glb',female:'/game/assets/race-starter.glb'});
const BUDGET=360000;
function aim(model,find,bone,child,direction){const b=find(bone),end=find(child);if(!b||!end)return;model.updateMatrixWorld(true);const from=end.getWorldPosition(new T.Vector3()).sub(b.getWorldPosition(new T.Vector3())).normalize(),q=new T.Quaternion().setFromUnitVectors(from,new T.Vector3(...direction).normalize()).multiply(b.getWorldQuaternion(new T.Quaternion()));b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q));model.updateMatrixWorld(true);}
export function poseSpectator(asset,kind,pose=0){
 const model=asset.scene;
 if(kind==='female'){const idle=asset.animations.find(c=>c.name.split('|').pop()==='Idle_Neutral');if(idle){const clip=idle.clone();clip.tracks=clip.tracks.filter(t=>!/^Root\.position$/.test(t.name));const mixer=new T.AnimationMixer(model);mixer.clipAction(clip).play();mixer.setTime(.48);}const find=n=>model.getObjectByName(n);for(const [s,d] of [['L',1],['R',-1]]){aim(model,find,'UpperArm'+s,'LowerArm'+s,pose&&s==='R'?[.28,.35,.55]:[d*.18,-1,.05]);aim(model,find,'LowerArm'+s,'Wrist'+s,pose&&s==='R'?[.05,.75,.2]:[-d*.16,-1,.20]);}}
 else {const find=n=>{let b;model.traverse(o=>{if(o.isBone&&o.name.includes(n+'_'))b=o;});return b;};for(const [s,d] of [['Left',1],['Right',-1]]){aim(model,find,s+'UpLeg',s+'Leg',[d*.08,-1,0]);aim(model,find,s+'Leg',s+'Foot',[0,-1,0]);aim(model,find,s+'Arm',s+'ForeArm',pose&&s==='Right'?[-.28,.30,.65]:[d*.2,-.9,.08]);aim(model,find,s+'ForeArm',s+'Hand',pose&&s==='Right'?[0,.8,.25]:[-d*.2,-.8,.12]);}}
 model.updateMatrixWorld(true);model.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.update();});
 return model;
}
export function bakeSpectator(asset,kind,pose=0){
 const model=poseSpectator(asset,kind,pose);
 const bounds=new T.Box3().setFromObject(model,true),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3()),height=kind==='female'?1.65:1.78;
 if(!Number.isFinite(size.y)||size.y<.01)throw Error('Invalid human asset bounds');
 const scale=height/size.y,parts=[];let triangles=0;
 model.traverse(o=>{if(!o.isMesh||!o.visible||!o.geometry?.attributes?.position)return;const geo=o.geometry.clone(),p=geo.attributes.position,v=new T.Vector3();
  for(let i=0;i<p.count;i++){o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);p.setXYZ(i,(v.x-center.x)*scale,(v.y-bounds.min.y)*scale,(v.z-center.z)*scale);}
  geo.deleteAttribute('skinIndex');geo.deleteAttribute('skinWeight');geo.morphAttributes={};geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();const n=(geo.index?.count||p.count)/3;triangles+=n;
  const materials=(Array.isArray(o.material)?o.material:[o.material]).map(m=>{const c=m.clone();c.roughness=Math.max(.55,c.roughness??.8);c.metalness=0;return c;});
  parts.push({geo,material:Array.isArray(o.material)?materials:materials[0]});
 });
 if(!parts.length||triangles<100)throw Error('Human asset has no mesh');return {parts,triangles,height};
}
function distantTemplate(t){if(t.distant)return t.distant;const parts=t.parts.map(p=>({...p,geo:sceneryLOD(p.geo,Math.max(16,Math.round(1400*(p.geo.index?.count||p.geo.attributes.position.count)/3/t.triangles)))}));const result={...t,parts,triangles:parts.reduce((n,p)=>n+(p.geo.index?.count||p.geo.attributes.position.count)/3,0)};if(t.alternate)result.alternate=distantTemplate(t.alternate);t.distant=result;return result;}
export function populateCrowd(templates,slots,{dense=false}={}){const group=new T.Group();group.name='TexturedSpectatorCrowd';let people=0,triangles=0;
 const entries=Object.entries(templates).filter(([,t])=>t&&t.triangles>0).map(([kind,t])=>[kind,dense?distantTemplate(t):t]),budget=dense?700000:BUDGET,counts=entries.map(([,t])=>Math.min(dense?160:28,Math.max(1,Math.floor(budget/Math.max(1,entries.length)/t.triangles))));const total=Math.min(slots.length,counts.reduce((a,b)=>a+b,0));if(!total)return group;
 // Spread both model types throughout every stand, never put them in the lanes.
 const priority=slots.filter(s=>s.priority).slice(0,total),seats=slots.filter(s=>!s.priority),remaining=total-priority.length;const picks=[...priority,...Array.from({length:remaining},(_,i)=>seats[Math.floor((i+.5)*seats.length/Math.max(1,remaining))])],assigned=entries.map(()=>[]);
 for(let i=0;i<picks.length;i++){let k=i%entries.length;if(assigned[k].length>=counts[k])k=assigned.findIndex((a,j)=>a.length<counts[j]);if(k>=0)assigned[k].push(picks[i]);}
 for(let k=0;k<entries.length;k++){const [kind,t]=entries[k],list=assigned[k];if(!list.length)continue;people+=list.length;triangles+=list.length*t.triangles;
  const variants=t.alternate?[{template:t,slots:list.filter((_,i)=>i%4!==2)},{template:t.alternate,slots:list.filter((_,i)=>i%4===2)}]:[{template:t,slots:list}];
  for(const {template,slots:peopleAt} of variants){if(!peopleAt.length)continue;for(const part of template.parts){const mesh=new T.InstancedMesh(part.geo,part.material,peopleAt.length),dummy=new T.Object3D(),color=new T.Color();mesh.name='Spectators:'+kind;for(let i=0;i<peopleAt.length;i++){const s=peopleAt[i],scale=.93+(i%5)*.035;dummy.position.set(s.x,s.y,s.z);dummy.rotation.y=-s.side*Math.PI/2+(i%3-1)*.12;dummy.scale.setScalar(scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);color.setScalar(.84+(i%5)*.04);mesh.setColorAt(i,color);}mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);}}

 }
 group.userData={people,triangles};return group;}
export class VenueCrowd{
 constructor(track,{bake=bakeSpectator,warm=null,loadCharacter=null}={}){this.track=track;this.epoch=0;this.group=null;this.loading=null;this.bake=bake;this.warm=warm;this.loadCharacter=loadCharacter;}
 async load(){if(this.loading)return this.loading;this.loading=Promise.allSettled(Object.entries(CROWD_SOURCES).map(async([kind,url])=>{let asset;if(this.loadCharacter)asset=await this.loadCharacter(kind);else{const res=await fetch(url);if(!res.ok)throw Error('Human model not available');let bytes=await res.arrayBuffer();if(kind==='male')bytes=normalizeDriverGLB(bytes);asset=await new GLTFLoader().parseAsync(bytes,'/');}const alternate=await this.bake({scene:cloneRig(asset.scene),animations:asset.animations},kind,1),base=await this.bake(asset,kind);return [kind,{...base,alternate}];})).then(results=>Object.fromEntries(results.filter(r=>r.status==='fulfilled').map(r=>r.value)));return this.loading;}
 async show(slots=[],options={}){const epoch=++this.epoch;if(this.group){this.group.removeFromParent();this.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();});this.group=null;}if(!slots.length)return 0;const templates=await this.load();if(epoch!==this.epoch)return 0;this.group=populateCrowd(templates,slots,options);const group=this.group;if(this.warm){await this.warm(group);if(epoch!==this.epoch)return 0;}this.track.add(group);return group.userData.people||0;}
}
