import * as T from 'three';
import {loadWorldGltf,splitMesh} from './world-bikes.js';
import {wheelAxis} from '/carDetails.js';
// The uploaded i8 has both rear wheels in each mesh. Split by triangle location
// while retaining every vertex attribute, material and triangle.
export async function loadPrivateCar(root,entry){
 const {scene:model}=await loadWorldGltf(entry.path);model.updateWorldMatrix(true,true);const pivot=new T.Group();pivot.rotation.y=Math.PI;pivot.add(model);root.add(pivot);root.updateWorldMatrix(true,true);
 let box=new T.Box3().setFromObject(model,true),size=box.getSize(new T.Vector3());pivot.scale.setScalar(entry.length/Math.max(size.x,size.z));root.updateWorldMatrix(true,true);box=new T.Box3().setFromObject(model,true);const center=root.worldToLocal(box.getCenter(new T.Vector3()));const bottom=root.worldToLocal(new T.Vector3(0,box.min.y,0));pivot.position.set(-center.x,-bottom.y,-center.z);root.updateWorldMatrix(true,true);
 const byWheel=new Map();model.traverse(o=>{if(!o.isMesh||!/^wheel(?:00[12])?_/.test(o.name))return;const side=o.name.startsWith('wheel001_')?'rear':o.name.startsWith('wheel002_')?'frontR':'frontL';if(!byWheel.has(side))byWheel.set(side,[]);byWheel.get(side).push(o);});
 const rear=byWheel.get('rear')||[],left=[],right=[];for(const mesh of rear){const parts=splitMesh(mesh,root,p=>p.x<0?'left':'right');if(parts.get('left'))left.push(parts.get('left'));if(parts.get('right'))right.push(parts.get('right'));}byWheel.delete('rear');byWheel.set('rearL',left);byWheel.set('rearR',right);
 const wheels=[];for(const [key,parts] of byWheel){const tyre=parts.find(o=>/tire/i.test(o.name));if(!tyre)throw Error('i8 wheel geometry unavailable');const center=root.worldToLocal(new T.Box3().setFromObject(tyre,true).getCenter(new T.Vector3())),steer=new T.Group(),spin=new T.Group();steer.position.copy(center);steer.name=key.startsWith('front')?'FrontSteeringPivot':'RearWheelPivot';spin.name='WheelSpin_'+key;root.add(steer);steer.add(spin);root.updateWorldMatrix(true,true);for(const part of parts)spin.attach(part);root.updateWorldMatrix(true,true);const axis=wheelAxis(tyre,new T.Box3().setFromObject(tyre,true).getCenter(new T.Vector3()),0).applyQuaternion(root.getWorldQuaternion(new T.Quaternion()).invert());spin.rotation.y=Math.atan2(axis.z,axis.x);spin.userData.spinAxis=axis.negate().toArray();spin.userData.radius=new T.Box3().setFromObject(tyre,true).getSize(new T.Vector3()).y/2;spin.userData.worldPrivateWheel=true;wheels.push(spin);}
 model.userData.vehicleId=entry.id;return {model,pivot,wheels};
}

export function disposePrivateCar(rig){
 const geos=new Set(),mats=new Set(),textures=new Set();
 for(const node of [rig.model,...rig.wheels])node.traverse(o=>{if(o.geometry)geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
 rig.pivot.removeFromParent();for(const w of rig.wheels)w.parent?.removeFromParent();for(const g of geos)g.dispose();for(const m of mats)m.dispose();for(const t of textures){t.source?.data?.close?.();t.dispose();}
}
