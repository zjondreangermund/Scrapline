import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
let driverBytes=null;
const rootPath='./assets/workshop/';
const names=['mural-1.jpg','mural-2.jpg','mural-3.jpg','racer_bikecar.glb'];
function openAssets(){return new Promise((resolve,reject)=>{const req=indexedDB.open('scrapline-workshop-assets',1);req.onupgradeneeded=()=>req.result.createObjectStore('files');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
async function readLocal(name){const db=await openAssets();try{return await new Promise((resolve,reject)=>{const req=db.transaction('files').objectStore('files').get(name);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}finally{db.close();}}
async function saveLocal(name,blob){const db=await openAssets();try{await new Promise((resolve,reject)=>{const tx=db.transaction('files','readwrite');tx.objectStore('files').put(blob,name);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}finally{db.close();}}
export async function getAsset(name){
 // Published wall art and driver are shared by all players. Keep local recovery fallback until the exact driver is published; never require players to import assets.
 const sharedMural=/^mural-[123]\.jpg$/.test(name),sharedDriver=name==='racer_bikecar.glb';
 const remote=async()=>{try{const res=await fetch(rootPath+name);if(!res.ok||res.headers.get('content-type')?.includes('text/html'))return null;return await res.blob();}catch{return null;}};
 if(sharedMural)return remote();
 if(sharedDriver){const blob=await remote();if(blob)return blob;}
 try{const blob=await readLocal(name);if(blob)return blob;}catch{}
 return sharedMural||sharedDriver?null:remote();
}
const sourceNames={'1001055392.jpg':0,'1001055391.jpg':1,'1001055387.jpg':2};
const crops=[[.024,.125,.975,.414],[.17,.22,.82,.49],[.082,.235,.91,.43]];
async function muralBlob(file,index){if(!(file.name in sourceNames))return file;const bmp=await createImageBitmap(file),canvas=document.createElement('canvas');canvas.width=1280;canvas.height=640;const [x,y,w,h]=crops[index];canvas.getContext('2d').drawImage(bmp,x*bmp.width,y*bmp.height,w*bmp.width,h*bmp.height,0,0,1280,640);bmp.close();return new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.88));}
async function applyMural(scene,blob,index){const mesh=scene.getObjectByName('CarMural_'+index);if(!mesh||!blob)return;const url=URL.createObjectURL(blob);try{const tex=await new T.TextureLoader().loadAsync(url);tex.colorSpace=T.SRGBColorSpace;const mat=mesh.material;const old=mat.map;mat.map=tex;mat.emissiveMap=tex;mat.needsUpdate=true;old?.dispose();scene.dispatchEvent({type:'workshop-mural-changed',index});}finally{URL.revokeObjectURL(url);}}
export async function loadWorkshopAssets(scene,onDirty=()=>{}){await Promise.allSettled(names.map(async(name,i)=>{const blob=await getAsset(name);if(!blob)return;if(i===3)driverBytes=await blob.arrayBuffer();else await applyMural(scene,blob,i);onDirty();}));}
// The supplied model uses the retired specular/glossiness extension. Three r169
// otherwise ignores its diffuse map and renders a grey silhouette.
export function normalizeDriverGLB(bytes){
 const dv=new DataView(bytes),n=dv.getUint32(12,true);
 if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(16,true)!==0x4e4f534a)return bytes;
 const j=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,n)));
 const ext='KHR_materials_pbrSpecularGlossiness';let changed=false;
 for(const m of j.materials||[]){const e=m.extensions?.[ext];if(!e)continue;
  m.pbrMetallicRoughness={baseColorFactor:e.diffuseFactor||[1,1,1,1],...(e.diffuseTexture?{baseColorTexture:e.diffuseTexture}:{}),metallicFactor:0,roughnessFactor:Math.max(.35,1-(e.glossinessFactor??.2))};delete m.extensions[ext];if(!Object.keys(m.extensions).length)delete m.extensions;changed=true;
 }
 if(!changed)return bytes;
 for(const k of ['extensionsUsed','extensionsRequired'])if(j[k])j[k]=j[k].filter(x=>x!==ext);
 const json=new TextEncoder().encode(JSON.stringify(j)),pad=(4-json.length%4)%4,len=json.length+pad,tail=new Uint8Array(bytes,20+n);
 const out=new Uint8Array(20+len+tail.length),v=new DataView(out.buffer);out.set(new Uint8Array(bytes,0,12));v.setUint32(8,out.length,true);v.setUint32(12,len,true);v.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+len);out.set(json,20);out.set(tail,20+len);return out.buffer;
}
// Bake the seated upper body into ordinary textured geometry: no legs sticking
// through floor, no duplicated skeleton when the race clones the garage car.
export function upperBodyRacer(model){
 const result=new T.Group();model.updateMatrixWorld(true);
 model.traverse(o=>{if(!o.isSkinnedMesh)return;
  o.skeleton.update();const g=o.geometry.clone(),pos=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
  const legs=new Set(o.skeleton.bones.map((b,i)=>/UpLeg|(?:Left|Right)Leg|Foot|Toe/i.test(b.name)?i:-1).filter(i=>i>=0));
  const keep=[],v=new T.Vector3(),get=(a,i,k)=>k===0?a.getX(i):k===1?a.getY(i):k===2?a.getZ(i):a.getW(i);
  const lower=i=>{let w=0;for(let k=0;k<4;k++)if(legs.has(get(si,i,k)))w+=get(sw,i,k);return w>.35;};
  for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);o.applyBoneTransform(i,v);v.applyMatrix4(o.matrixWorld);pos.setXYZ(i,v.x,v.y,v.z);}
  const ix=g.index,count=ix?ix.count:pos.count;
  for(let i=0;i<count;i+=3){const a=ix?ix.getX(i):i,b=ix?ix.getX(i+1):i+1,c=ix?ix.getX(i+2):i+2;if(!lower(a)&&!lower(b)&&!lower(c))keep.push(a,b,c);}
  if(!keep.length){g.dispose();return;}g.setIndex(keep);g.clearGroups();g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight');g.deleteAttribute('tangent');g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  // Excluded vertices still exist in the buffer; compute bounds only on visible triangles.
  const bounds=new T.Box3();for(const i of keep)bounds.expandByPoint(v.fromBufferAttribute(pos,i));g.boundingBox=bounds;g.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
  const mesh=new T.Mesh(g,o.material);mesh.name='TexturedUpperBody';mesh.castShadow=true;result.add(mesh);
 });
 if(!result.children.length)throw Error('No upper-body driver geometry');return result;
}
function poseRacer(model){
 model.updateMatrixWorld(true);
 const find=key=>{let node;model.traverse(o=>{if(o.isBone&&o.name.includes(key+'_'))node=o;});return node;};
 const aim=(name,child,dir)=>{const bone=find(name),end=find(child);if(!bone||!end)return;model.updateMatrixWorld(true);const a=bone.getWorldPosition(new T.Vector3()),b=end.getWorldPosition(new T.Vector3());const from=b.sub(a).normalize(),to=new T.Vector3(...dir).normalize();const delta=new T.Quaternion().setFromUnitVectors(from,to);const q=bone.getWorldQuaternion(new T.Quaternion());const parent=bone.parent.getWorldQuaternion(new T.Quaternion());bone.quaternion.copy(parent.invert().multiply(delta.multiply(q)));model.updateMatrixWorld(true);};
 for(const [side,sign] of [['Left',1],['Right',-1]]){
  aim(side+'Arm',side+'ForeArm',[sign*.33,-.52,.74]);aim(side+'ForeArm',side+'Hand',[-sign*.48,.15,.86]);
  aim(side+'UpLeg',side+'Leg',[sign*.12,-.18,.98]);aim(side+'Leg',side+'Foot',[0,-.88,.48]);
 }
 const hips=find('Hips'),head=find('Head');if(!hips||!head)throw Error('Driver rig missing required bones');
 const h=hips.getWorldPosition(new T.Vector3()),height=head.getWorldPosition(new T.Vector3()).distanceTo(h);
 if(!Number.isFinite(height)||height<.01)throw Error('Driver rig scale invalid');
 const scale=.53/height;model.scale.multiplyScalar(scale);model.updateMatrixWorld(true);
 const anchor=hips.getWorldPosition(new T.Vector3());model.position.add(new T.Vector3(0,-.32,-.46).sub(anchor));model.updateMatrixWorld(true);
}
export async function installDetailedRacer(car){if(!driverBytes||!car)return false;const root=car.getObjectByName('ScraplineRacer');if(!root||root.userData.detailedRacer||root.userData.detailedRacerLoading)return false;root.userData.detailedRacerLoading=true;try{const gltf=await new GLTFLoader().parseAsync(normalizeDriverGLB(driverBytes),'');const source=gltf.scene;poseRacer(source);const model=upperBodyRacer(source);source.traverse(o=>{if(o.isMesh)o.geometry.dispose();});for(const node of [...root.children]){node.removeFromParent();node.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}model.name='ImportedDetailedRacer';model.userData.racerResource=true;root.add(model);root.userData.detailedRacer=true;return true;}finally{root.userData.detailedRacerLoading=false;}}
export function bindAssetUpload({input,scene,getCar,onDirty,notice}){input.addEventListener('change',async()=>{const files=[...input.files];input.value='';let count=0;for(const file of files){let index=file.name.toLowerCase().endsWith('.glb')?3:sourceNames[file.name]??names.indexOf(file.name);if(index<0)continue;try{const blob=index===3?file:await muralBlob(file,index);if(index===3){const old=driverBytes;driverBytes=await blob.arrayBuffer();try{await installDetailedRacer(getCar());}catch(e){driverBytes=old;throw e;}}else await applyMural(scene,blob,index);try{await saveLocal(names[index],blob);}catch{}count++;onDirty();}catch(e){console.warn(e);notice('Could not load '+file.name);}}if(count)notice(count+' workshop assets loaded on this device');});}

 // Full-body posed version of the supplied rig, independent of the seated racer.
export async function standingMeetRacer(pose=0,shouldContinue=()=>true){
 if(!driverBytes){const blob=await getAsset('racer_bikecar.glb');if(!blob)return null;driverBytes=await blob.arrayBuffer();}
 if(!shouldContinue())return null;
 const model=(await new GLTFLoader().parseAsync(normalizeDriverGLB(driverBytes),'')).scene;
 if(!shouldContinue()){model.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){for(const v of Object.values(m||{}))if(v?.isTexture)v.dispose();m?.dispose();}}});return null;}
 const bone=name=>{let b;model.traverse(o=>{if(o.isBone&&o.name.includes(name+'_'))b=o;});return b;};
 const aim=(name,child,dir)=>{const b=bone(name),end=bone(child);if(!b||!end)return;model.updateMatrixWorld(true);const from=end.getWorldPosition(new T.Vector3()).sub(b.getWorldPosition(new T.Vector3())).normalize(),q=new T.Quaternion().setFromUnitVectors(from,new T.Vector3(...dir).normalize()).multiply(b.getWorldQuaternion(new T.Quaternion()));b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q));model.updateMatrixWorld(true);};
 const p=((pose%3)+3)%3;
 for(const [side,s] of [['Left',1],['Right',-1]]){
  aim(side+'UpLeg',side+'Leg',[s*(p===2?.18:.08),-1,0]);aim(side+'Leg',side+'Foot',[0,-1,0]);
  const upper=p===0?[s*.4,-.8,.1]:p===1?[s*.2,-.75,.15]:[s*.25,-.8,-.1];
  const fore=p===0?[-s*.85,.15,.5]:p===1?[-s*.35,-.8,.2]:[0,-.9,.15];
  aim(side+'Arm',side+'ForeArm',upper);aim(side+'ForeArm',side+'Hand',fore);
 }
 model.updateMatrixWorld(true);let bounds=new T.Box3().setFromObject(model,true),height=bounds.max.y-bounds.min.y;
 if(!Number.isFinite(height)||height<.01){model.traverse(o=>{if(o.isMesh)o.geometry.dispose();});return null;}
 model.scale.multiplyScalar(1.75/height);model.updateMatrixWorld(true);bounds=new T.Box3().setFromObject(model,true);const center=bounds.getCenter(new T.Vector3());model.position.add(new T.Vector3(-center.x,-bounds.min.y,-center.z));model.updateMatrixWorld(true);
 return model;
}
