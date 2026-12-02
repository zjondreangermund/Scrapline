import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {DRIVER_ANCHORS} from './driverAnchors.js';
// A small original seated racing figure, fitted to each supplied steering layout.
export function installRacer(car){
 const prior=car.getObjectByName('ScraplineRacer');if(prior)return prior;
 let fit=DRIVER_ANCHORS[car.userData.vehicleId];if(!fit)return null;
 car.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(car),mid=b.getCenter(new T.Vector3()),wheel=new T.Vector3(...fit.wheel).add(new T.Vector3(mid.x,b.min.y,mid.z));
 const steering=car.getObjectByName('SteeringAssembly');if(steering){const p=steering.getWorldPosition(new T.Vector3());fit={wheel:[p.x-mid.x,p.y-b.min.y,p.z-mid.z],method:'authored steering node',sourceMesh:steering.name};wheel.copy(p);}
 const root=new T.Group();root.name='ScraplineRacer';root.userData.racerResource=true;root.userData.wheelAnchor=fit.wheel;root.userData.seatingSide=fit.wheel[0]>0?'left':'right';root.userData.fitMethod=fit.method;
 root.position.copy(car.worldToLocal(wheel.clone()));root.quaternion.copy(car.getWorldQuaternion(new T.Quaternion()).invert());const scale=car.getWorldScale(new T.Vector3());root.scale.set(1/scale.x,Math.min(1,(fit.wheel[1]-.10)/.75)/scale.y,1/scale.z);car.add(root);
 // Some uploads use fully opaque window materials. Make cabin glazing readable
 // without changing paint or headlamp materials; saved tint choices apply later.
 const glazing=new Map();car.traverse(o=>{if(!o.isMesh)return;const gb=new T.Box3().setFromObject(o),gs=gb.getSize(new T.Vector3()),gc=gb.getCenter(new T.Vector3()),bs=b.getSize(new T.Vector3());if(gb.max.y<b.min.y+bs.y*.5||(gs.x<.45&&gs.z<.45)||gc.z>mid.z+bs.z*.28||gc.z<mid.z-bs.z*.35)return;const convert=m=>{if(!m||!/glass|window|vidrio/i.test(m.name)||/light|lamp/i.test(m.name)||m.opacity<=.48)return m;if(!glazing.has(m)){const c=m.clone();c.transparent=true;c.opacity=.45;c.depthWrite=false;glazing.set(m,c);}return glazing.get(m);};o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material);});
 const old=[];car.traverse(o=>{if(['DriverTorso','DriverHead'].includes(o.name))old.push(o);});for(const o of old)o.visible=false;
 const mats=[new T.MeshStandardMaterial({name:'RacerSuit',color:'#253442',roughness:.9}),new T.MeshStandardMaterial({name:'RacerHelmet',color:'#d8dce0',roughness:.36,metalness:.08}),new T.MeshStandardMaterial({name:'RacerVisor',color:'#111a23',roughness:.2,metalness:.2}),new T.MeshStandardMaterial({name:'RacerHarness',color:'#b72e40',roughness:.8}),new T.MeshStandardMaterial({name:'RacerGloves',color:'#444b52',roughness:.9})];
 const bins=mats.map(()=>[]),add=(g,m,pos,rotation)=>{const o=new T.Mesh(g);o.position.set(...pos);if(rotation)o.rotation.set(...rotation);o.updateMatrix();g.applyMatrix4(o.matrix);g.deleteAttribute('uv');bins[m].push(g.index?g.toNonIndexed():g);if(g.index)g.dispose();};
 const limb=(a,b,r,m)=>{const p=new T.Vector3(...a),q=new T.Vector3(...b),g=new T.CylinderGeometry(r*.84,r,p.distanceTo(q),8,1);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),q.sub(p).normalize()));add(g,m,new T.Vector3(...a).add(new T.Vector3(...b)).multiplyScalar(.5).toArray());};
 add(new T.SphereGeometry(.13,16,12),1,[0,.265,-.45]);
 add(new T.SphereGeometry(.131,16,8,0,Math.PI,.32*Math.PI,.28*Math.PI),2,[0,.265,-.45]);
 add(new T.SphereGeometry(.12,12,8),0,[0,-.12,-.45]);
 add(new T.CylinderGeometry(.18,.14,.34,12),0,[0,-.10,-.44],[.10,0,0]);
 add(new T.SphereGeometry(.16,12,8),0,[0,-.31,-.46]);
 for(const side of [-1,1]){
  const shoulder=[side*.17,.025,-.43],elbow=[side*.23,-.14,-.25],hand=[side*.135,.015,-.015];limb(shoulder,elbow,.062,0);limb(elbow,hand,.049,0);add(new T.SphereGeometry(.047,8,6),4,hand);
  const hip=[side*.095,-.32,-.46],knee=[side*.105,-.39,-.02],ankle=[side*.10,-.68,.19];limb(hip,knee,.078,0);limb(knee,ankle,.058,0);add(new T.BoxGeometry(.095,.075,.19),4,[side*.1,-.71,.23]);
  limb([side*.075,.08,-.295],[side*.065,-.28,-.30],.017,3);
 }
 for(let i=0;i<bins.length;i++){if(!bins[i].length)continue;const g=mergeGeometries(bins[i]);for(const part of bins[i])part.dispose();const mesh=new T.Mesh(g,mats[i]);mesh.name='Racer_'+mats[i].name;mesh.castShadow=true;root.add(mesh);}
 return root;
}
