import {bumperShellGeometry} from './bodyPanelMeshes.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {components} from './golfComponents.js';
const cache=new WeakMap();
function prepare(car){
 if(car.userData.vehicleId!=='golf-mk1')return null;if(cache.has(car))return cache.get(car);
 car.updateWorldMatrix(true,true);const sources=[],bounds={front:new T.Box3(),rear:new T.Box3()};
 car.traverse(mesh=>{if(!mesh.isMesh||!/^GolfMk1BlackSnow_(Golf1001|Golf1signallightl|Golf1signallightr|Golf1lightglass2)$/.test(mesh.name))return;
  const islands=components(mesh,car);for(const c of islands){const b=c.box;c.slot=b.min.y>.28&&b.max.y<.48?(b.min.z>1.60?'front':b.max.z< -1.65?'rear':null):null;if(c.slot)bounds[c.slot].union(b);}
  if(islands.some(c=>c.slot))sources.push({mesh,islands,original:mesh.geometry,mask:''});
 });
 if(bounds.front.isEmpty()||bounds.rear.isEmpty())return null;
 const root=new T.Group();root.name='ReplacementBumpers';car.add(root);const state={sources,bounds,root,key:null};cache.set(car,state);return state;
}
export function applyReplacementBumpers(car,setup,paint){
 const s=prepare(car);if(!s)return;const key=JSON.stringify([setup.front,setup.rear,paint]);if(s.key===key)return;s.key=key;
 for(const {mesh,islands,original} of s.sources){const keep=islands.filter(c=>!c.slot||setup[c.slot]!=='street');const remove=islands.filter(c=>c.slot&&setup[c.slot]==='street');const old=mesh.geometry;
  if(!remove.length)mesh.geometry=original;else{const g=original.clone();g.setIndex(keep.flatMap(c=>c.indices));g.clearGroups();g.computeBoundingSphere();mesh.geometry=g;}
  mesh.userData.removedBumperTriangles=remove.reduce((n,c)=>n+c.indices.length/3,0);if(old!==original)old.dispose();
 }
 for(const child of [...s.root.children]){child.removeFromParent();child.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}
 for(const slot of ['front','rear']){if(setup[slot]!=='street')continue;const b=s.bounds[slot],size=b.getSize(new T.Vector3()),p=b.getCenter(new T.Vector3()),dir=slot==='front'?1:-1;
  const part=new T.Group();part.name=slot==='front'?'ReplacementFrontBumper':'ReplacementRearBumper';part.userData.replacesFactory=true;part.userData.mount=p.toArray();s.root.add(part);
  const body=new T.MeshStandardMaterial({name:'ReplacementBumperPaint',color:paint,roughness:.37,metalness:.15}),black=new T.MeshStandardMaterial({name:'BumperInsert',color:'#171d23',roughness:.8});
  const add=(name,w,h,d,x,y,z,mat)=>{const m=new T.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(.035,h*.22,d*.2)),mat);m.name=name;m.position.set(x,y,z);part.add(m);return m;};
  const shell=new T.Mesh(bumperShellGeometry(size.x,.18,.13),body);shell.name='BumperShell';shell.position.set(p.x,p.y,p.z+dir*.04);shell.rotation.y=dir<0?Math.PI:0;part.add(shell);
  add('ProtectiveInsert',size.x*.94,.052,.025,p.x,p.y+.025,p.z+dir*.16,black);
  add('LowerAirChannel',size.x*.49,.068,.03,p.x,p.y-.05,p.z+dir*.005,black);
  for(const side of [-1,1]){const lamp=new T.MeshStandardMaterial({color:slot==='front'?'#eda54f':'#af2332',roughness:.3});add('IntegratedMarker',.145,.047,.035,p.x+side*size.x*.37,p.y+.025,p.z+dir*.18,lamp);}
 }
}
