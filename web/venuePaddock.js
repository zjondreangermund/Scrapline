import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {catalogVehicle} from './vehicleCatalog.js';
import {sceneryLOD} from './sceneryLOD.js';
export const PADDOCK_CARS=Object.freeze(['golf-mk1','bmw-e36','honda-ek9-1998','toyota-runx-2001']);
const paints=['#bdb5a7','#386c7b','#9b3d3b','#d3a14b','#626b78','#c7c9c5'];
export function paddockSlots(){return Array.from({length:24},(_,i)=>({car:PADDOCK_CARS[i%PADDOCK_CARS.length],x:i<16?-39-(i%2)*10:42,z:i<16?-14-Math.floor(i/2)*16:-55-(i-16)*18,y:.09,rotation:i<16?Math.PI*.46:Math.PI*1.5,paint:paints[i%paints.length],activity:i%3===0?'preparing':'watching'}));}
export function bakeParkedCar(model,entry){
 let box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());if(size.x>size.z)model.rotation.y+=Math.PI/2;model.scale.multiplyScalar(entry.length/Math.max(size.x,size.z));model.updateMatrixWorld(true);box=new T.Box3().setFromObject(model);const center=box.getCenter(new T.Vector3());model.position.add(new T.Vector3(-center.x,-box.min.y,-center.z));model.updateMatrixWorld(true);
 const meshes=[];model.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh&&o.visible&&o.geometry?.attributes.position&&!/interior|engineassembly|racer|driver|shadow|collision/i.test(o.name))meshes.push(o);});
 const total=meshes.reduce((n,o)=>n+(o.geometry.index?.count||o.geometry.attributes.position.count)/3,0),buckets=new Map();
 for(const o of meshes){const materials=Array.isArray(o.material)?o.material:[o.material],groups=Array.isArray(o.material)&&o.geometry.groups.length?o.geometry.groups:[{start:0,count:o.geometry.index?.count||o.geometry.attributes.position.count,materialIndex:0}];
  for(const group of groups){const input=o.geometry.clone().applyMatrix4(o.matrixWorld);input.clearGroups();input.setIndex(Array.from({length:group.count},(_,i)=>o.geometry.index?o.geometry.index.getX(group.start+i):group.start+i));const target=Math.max(24,Math.floor(4500*group.count/3/Math.max(1,total))),geo=sceneryLOD(input,target);input.dispose();if(!geo.attributes.uv)geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));for(const k of Object.keys(geo.attributes))if(!['position','normal','uv'].includes(k))geo.deleteAttribute(k);const material=materials[group.materialIndex]||materials[0],key=material.uuid;if(!buckets.has(key))buckets.set(key,{material,geos:[]});buckets.get(key).geos.push(geo);}}
 const parts=[];for(const {material,geos} of buckets.values()){const geo=mergeGeometries(geos,false);geos.forEach(g=>g.dispose());if(!geo)continue;const body=/bodypaint|body.paint|carpaint|paint/i.test(material.name||''),mat=material.clone();if(body){mat.color?.set('#ffffff');mat.roughness=Math.max(.4,mat.roughness||.5);}parts.push({geo,material:mat,body});}return parts;
}
export class VenuePaddock{
 constructor(track,{bake=bakeParkedCar,warm=null}={}){this.track=track;this.epoch=0;this.group=null;this.templates=new Map();this.bake=bake;this.warm=warm;}
 async show(slots=[]){const epoch=++this.epoch;this.clear();if(!slots.length)return 0;const group=new T.Group();group.name='IronlineParkedCatalogueCars';this.group=group;this.track.add(group);let cars=0;
  for(const id of [...new Set(slots.map(s=>s.car))]){if(epoch!==this.epoch)return 0;let parts=this.templates.get(id);if(!parts){const entry=catalogVehicle(id);if(!entry)continue;try{const asset=await new GLTFLoader().loadAsync(entry.path);parts=await this.bake(asset.scene,entry);this.templates.set(id,parts);}catch(e){console.warn('Paddock car unavailable',id,e.message);continue;}}if(epoch!==this.epoch)return 0;const positions=slots.filter(s=>s.car===id),chunk=this.warm?new T.Group():group;for(const part of parts){const mesh=new T.InstancedMesh(part.geo,part.material,positions.length),dummy=new T.Object3D();mesh.name='Parked:'+id;for(const [i,s] of positions.entries()){dummy.position.set(s.x,s.y,s.z);dummy.rotation.y=s.rotation;dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);if(part.body)mesh.setColorAt(i,new T.Color(s.paint));}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();chunk.add(mesh);}if(this.warm){await this.warm(chunk);if(epoch!==this.epoch)return 0;group.add(chunk);}cars+=positions.length;group.userData.cars=cars;}
  return cars;
 }
 clear(){if(this.group){this.group.removeFromParent();this.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();});this.group=null;}}
 hide(){this.epoch++;this.clear();}
}
