import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
let driverBytes=null;
const rootPath='./assets/workshop/';
const names=['mural-1.jpg','mural-2.jpg','mural-3.jpg','racer_bikecar.glb'];
function openAssets(){return new Promise((resolve,reject)=>{const req=indexedDB.open('scrapline-workshop-assets',1);req.onupgradeneeded=()=>req.result.createObjectStore('files');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
async function readLocal(name){const db=await openAssets();try{return await new Promise((resolve,reject)=>{const req=db.transaction('files').objectStore('files').get(name);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}finally{db.close();}}
async function saveLocal(name,blob){const db=await openAssets();try{await new Promise((resolve,reject)=>{const tx=db.transaction('files','readwrite');tx.objectStore('files').put(blob,name);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}finally{db.close();}}
async function getAsset(name){let blob;try{blob=await readLocal(name);}catch{}if(blob)return blob;const res=await fetch(rootPath+name);if(!res.ok||res.headers.get('content-type')?.includes('text/html'))return null;return res.blob();}
const sourceNames={'1001055392.jpg':0,'1001055391.jpg':1,'1001055387.jpg':2};
const crops=[[.024,.125,.975,.414],[.17,.22,.82,.49],[.082,.235,.91,.43]];
async function muralBlob(file,index){if(!(file.name in sourceNames))return file;const bmp=await createImageBitmap(file),canvas=document.createElement('canvas');canvas.width=1280;canvas.height=640;const [x,y,w,h]=crops[index];canvas.getContext('2d').drawImage(bmp,x*bmp.width,y*bmp.height,w*bmp.width,h*bmp.height,0,0,1280,640);bmp.close();return new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.88));}
async function applyMural(scene,blob,index){const mesh=scene.getObjectByName('CarMural_'+index);if(!mesh||!blob)return;const url=URL.createObjectURL(blob);try{const tex=await new T.TextureLoader().loadAsync(url);tex.colorSpace=T.SRGBColorSpace;const mat=mesh.material;const old=mat.map;mat.map=tex;mat.emissiveMap=tex;mat.needsUpdate=true;old?.dispose();}finally{URL.revokeObjectURL(url);}}
export async function loadWorkshopAssets(scene,onDirty=()=>{}){await Promise.allSettled(names.map(async(name,i)=>{const blob=await getAsset(name);if(!blob)return;if(i===3)driverBytes=await blob.arrayBuffer();else await applyMural(scene,blob,i);onDirty();}));}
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
export async function installDetailedRacer(car){if(!driverBytes||!car)return false;const root=car.getObjectByName('ScraplineRacer');if(!root||root.userData.detailedRacer||root.userData.detailedRacerLoading)return false;root.userData.detailedRacerLoading=true;try{const gltf=await new GLTFLoader().parseAsync(driverBytes.slice(0),'');const model=gltf.scene;poseRacer(model);for(const node of [...root.children]){node.removeFromParent();node.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}model.name='ImportedDetailedRacer';model.userData.racerResource=true;root.add(model);root.userData.detailedRacer=true;return true;}finally{root.userData.detailedRacerLoading=false;}}
export function bindAssetUpload({input,scene,getCar,onDirty,notice}){input.addEventListener('change',async()=>{const files=[...input.files];input.value='';let count=0;for(const file of files){let index=file.name.toLowerCase().endsWith('.glb')?3:sourceNames[file.name]??names.indexOf(file.name);if(index<0)continue;try{const blob=index===3?file:await muralBlob(file,index);if(index===3){const old=driverBytes;driverBytes=await blob.arrayBuffer();try{await installDetailedRacer(getCar());}catch(e){driverBytes=old;throw e;}}else await applyMural(scene,blob,index);try{await saveLocal(names[index],blob);}catch{}count++;onDirty();}catch(e){console.warn(e);notice('Could not load '+file.name);}}if(count)notice(count+' workshop assets loaded on this device');});}
