import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// The prepared Camaro merged wheel and chassis chrome by material, and its
// left rear hub was inferred from an interior rubber piece. Recover the four
// assemblies from connected geometry once on load; retain every source triangle.
export function repairCamaroWheels(car){
 const root=car.getObjectByName('ScraplinePreparedVehicle');
 if(root?.userData.vehicleId!=='camaro-ss-1967'||root.userData.camaroWheelRepair)return false;
 car.updateWorldMatrix(true,true);
 const inverse=root.matrixWorld.clone().invert(),sources=[];
 root.traverse(o=>{if(o.isMesh&&/^(TyreRubber|MachinedAlloy)/.test(o.material?.name||''))sources.push(o);});
 const pieces=sources.map(mesh=>{
  const geometry=mesh.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld));
  return {mesh,geometry,components:components(geometry)};
 });
 const hubs=[];
 for(const sx of [-1,1])for(const sz of [1,-1]){
  const tyres=new THREE.Box3(),rims=[];
  for(const source of pieces)for(const part of source.components){
   const c=part.bounds.getCenter(new THREE.Vector3()),s=part.bounds.getSize(new THREE.Vector3());
   if(c.x*sx<.4||c.z*sz<1)continue;
   if(/^TyreRubber/.test(source.mesh.material.name)&&s.y>.5&&s.z>.5)tyres.union(part.bounds);
   if(/^MachinedAlloy/.test(source.mesh.material.name)&&s.x<.035&&s.y>.48&&s.y<.56&&s.z>.48&&s.z<.56)rims.push({c,size:s.y+s.z});
  }
  if(tyres.isEmpty()||!rims.length){pieces.forEach(p=>p.geometry.dispose());return false;}
  rims.sort((a,b)=>b.size-a.size);
  const centre=tyres.getCenter(new THREE.Vector3());centre.y=rims[0].c.y;centre.z=rims[0].c.z;hubs.push(centre);
 }
 const anchors=hubs.map((hub,i)=>{
  const anchor=new THREE.Group();anchor.name='CamaroRepairedTire'+i;anchor.position.copy(hub);
  anchor.userData={preparedWheelCentre:true,preparedWheelAxis:[1,0,0]};root.add(anchor);return anchor;
 });
 const oldAnchors=[];root.traverse(o=>{if(/^Tire\d+$/.test(o.name))oldAnchors.push(o);});
 for(const {mesh,geometry,components:parts} of pieces){
  const buckets=new Map();
  for(const part of parts){
   let wheel=-1;
   for(let i=0;i<hubs.length;i++)if(insideWheel(geometry,part.vertices,hubs[i])){wheel=i;break;}
   if(!buckets.has(wheel))buckets.set(wheel,[]);buckets.get(wheel).push(...part.triangles);
  }
  for(const [wheel,triangles] of buckets){
   const g=compactGeometry(geometry,triangles),replacement=new THREE.Mesh(g,mesh.material);
   replacement.name=(wheel<0?'CamaroStationary_':'CamaroWheel'+wheel+'_')+mesh.name;
   replacement.userData.stationaryWheelDetail=wheel<0;replacement.userData.camaroWheelPiece=true;
   replacement.castShadow=mesh.castShadow;replacement.receiveShadow=mesh.receiveShadow;
   if(wheel<0)root.add(replacement);else{anchors[wheel].add(replacement);replacement.position.copy(hubs[wheel]).negate();}
  }
  mesh.removeFromParent();geometry.dispose();
 }
 // Merge repaired pieces sharing a material/parent: recovering the missing
 // wheel must not add a draw call for every disconnected spoke or chrome part.
 for(const parent of [root,...anchors]){
  const groups=new Map();for(const mesh of parent.children)if(mesh.isMesh&&mesh.userData.camaroWheelPiece){if(!groups.has(mesh.material))groups.set(mesh.material,[]);groups.get(mesh.material).push(mesh);}
  for(const list of groups.values())if(list.length>1){
   const combined=mergeGeometries(list.map(m=>m.geometry),false);if(!combined)continue;
   for(const mesh of list)mesh.geometry.dispose();list[0].geometry=combined;
   for(const mesh of list.slice(1))mesh.removeFromParent();
  }
 }
 // Dispose only geometries no longer referenced anywhere in this model.
 const retained=new Set();root.traverse(o=>{if(o.isMesh)retained.add(o.geometry);});
 for(const g of new Set(sources.map(o=>o.geometry)))if(!retained.has(g))g.dispose();
 for(const anchor of oldAnchors)if(!anchor.children.length)anchor.removeFromParent();
 anchors.forEach((a,i)=>{a.name='Tire'+i;});
 root.userData.camaroWheelRepair=1;car.updateWorldMatrix(true,true);return true;
}
function insideWheel(geometry,vertices,hub){
 const p=geometry.attributes.position;
 for(const i of vertices){const dx=p.getX(i)-hub.x,dy=p.getY(i)-hub.y,dz=p.getZ(i)-hub.z;
  if(Math.abs(dx)>.195||dy*dy+dz*dz>.38*.38)return false;
 }
 return true;
}
function components(geometry){
 const p=geometry.attributes.position,index=geometry.index,parent=Array.from({length:p.count},(_,i)=>i),seen=new Map();
 const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
 const join=(a,b)=>{parent[find(a)]=find(b);};
 for(let i=0;i<p.count;i++){
  const key=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e5)).join(',');
  if(seen.has(key))join(i,seen.get(key));else seen.set(key,i);
 }
 const indices=Array.from({length:index?index.count:p.count},(_,i)=>index?index.getX(i):i);
 for(let i=0;i<indices.length;i+=3){join(indices[i],indices[i+1]);join(indices[i],indices[i+2]);}
 const groups=new Map(),point=new THREE.Vector3();
 for(let i=0;i<indices.length;i+=3){const key=find(indices[i]);if(!groups.has(key))groups.set(key,{triangles:[],vertices:new Set(),bounds:new THREE.Box3()});
  const part=groups.get(key);for(let j=0;j<3;j++){const v=indices[i+j];part.triangles.push(v);part.vertices.add(v);part.bounds.expandByPoint(point.fromBufferAttribute(p,v));}
 }
 return [...groups.values()];
}
function compactGeometry(source,triangles){
 const g=new THREE.BufferGeometry(),vertices=[],lookup=new Map(),indices=[];
 for(const i of triangles){if(!lookup.has(i)){lookup.set(i,vertices.length);vertices.push(i);}indices.push(lookup.get(i));}
 for(const [name,a] of Object.entries(source.attributes)){
  // Interleaved input is read without assuming a tightly packed GLB layout.
  const array=new (a.array||a.data.array).constructor(vertices.length*a.itemSize);
  const stride=a.isInterleavedBufferAttribute?a.data.stride:a.itemSize,offset=a.isInterleavedBufferAttribute?a.offset:0,original=a.array||a.data.array;
  vertices.forEach((v,i)=>{for(let c=0;c<a.itemSize;c++)array[i*a.itemSize+c]=original[v*stride+offset+c];});
  g.setAttribute(name,new THREE.BufferAttribute(array,a.itemSize,a.normalized));
 }
 g.setIndex(indices);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
