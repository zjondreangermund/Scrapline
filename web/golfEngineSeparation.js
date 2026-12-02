import * as T from 'three';
import {components} from './golfComponents.js';
// Bounds are in the authored Black Snow GLB coordinate system, not guessed
// from the scaled car. The etk800 atlas contains the visible intake manifold
// (including a 2,176-triangle island), plus unrelated trim and chassis meshes.
export function golfMotorIsland(name,b){
 const a=b.min,z=b.max;
 if(name.endsWith('_etk800'))return a.x>-.54&&z.x<.52&&a.z>1.075&&z.z<1.76&&a.y>.15&&z.y<.80;
 if(name.endsWith('_Golf1dviglo'))return a.x>-.45&&z.x<.44&&a.z>1.075&&z.z<1.79&&a.y>.145&&z.y<.80;
 if(name.endsWith('_Golf1_gti'))return a.z>1.20&&z.z<1.36&&a.y>.70;
 if(name.endsWith('_pretoc__spec__001'))return a.z>1.45&&z.z<1.65;
 return false;
}
// Compact attributes as well as indices: computing bounds on a cloned full
// atlas with a subset index still includes unused vertices in Three.js.
export function subsetGeometry(source,indices){
 const ids=[],map=new Map(),remapped=indices.map(i=>{if(!map.has(i)){map.set(i,ids.length);ids.push(i);}return map.get(i);});
 const g=new T.BufferGeometry();
 for(const [name,attr] of Object.entries(source.attributes)){
  const values=new attr.array.constructor(ids.length*attr.itemSize);
  for(let i=0;i<ids.length;i++)for(let j=0;j<attr.itemSize;j++)values[i*attr.itemSize+j]=attr.array[ids[i]*attr.itemSize+j];
  g.setAttribute(name,new T.BufferAttribute(values,attr.itemSize,attr.normalized));
 }
 g.setIndex(remapped);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function separateGolfMotor(car,stock){
 const frame=car.getObjectByName('GolfMk1BlackSnow');if(!frame)return [];
 car.updateWorldMatrix(true,true);
 const extracted=[];
 for(const name of ['GolfMk1BlackSnow_Golf1dviglo','GolfMk1BlackSnow_etk800','GolfMk1BlackSnow_Golf1_gti','GolfMk1BlackSnow_pretoc__spec__001']){
  const mesh=car.getObjectByName(name);if(!mesh?.isMesh||Array.isArray(mesh.material))continue;
  const islands=components(mesh,frame),take=islands.filter(c=>golfMotorIsland(name,c.box)),keep=islands.filter(c=>!golfMotorIsland(name,c.box));
  if(!take.length)continue;
  const geo=mesh.geometry,moveIndices=take.flatMap(c=>c.indices),remainIndices=keep.flatMap(c=>c.indices);
  const part=new T.Mesh(subsetGeometry(geo,moveIndices),mesh.material.clone());part.name=name+'_MotorIslands';
  part.userData.authoredMotorTriangles=moveIndices.length/3;part.userData.sourceMesh=name;
  part.position.copy(mesh.position);part.quaternion.copy(mesh.quaternion);part.scale.copy(mesh.scale);
  mesh.parent.add(part);stock.attach(part);
  if(remainIndices.length){mesh.geometry=subsetGeometry(geo,remainIndices);mesh.userData.removedMotorTriangles=moveIndices.length/3;}
  else{mesh.visible=false;mesh.geometry=subsetGeometry(geo,[]);mesh.userData.removedMotorTriangles=moveIndices.length/3;}
  geo.dispose();extracted.push(part);
 }
 stock.userData.authoredMotorTriangles=extracted.reduce((n,m)=>n+m.userData.authoredMotorTriangles,0);
 return extracted;
}
