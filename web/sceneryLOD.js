import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// Cluster vertices on the original curved mesh. Textured silhouettes stay human /
// vehicle shaped; this never substitutes primitive people or cars.
export function sceneryLOD(source,target=1400){
 const count=(source.index?.count||source.attributes.position.count)/3;if(count<=target)return source.clone();
 if(source.groups.length){const reduced=source.groups.map(group=>{const g=new T.BufferGeometry();for(const [key,attribute] of Object.entries(source.attributes))g.setAttribute(key,attribute);g.setIndex(Array.from({length:group.count},(_,i)=>source.index?source.index.getX(group.start+i):group.start+i));const result=sceneryLOD(g,Math.max(12,target*group.count/(count*3)));g.dispose();return result;});const merged=mergeGeometries(reduced,true);merged.groups.forEach((g,i)=>g.materialIndex=source.groups[i].materialIndex);reduced.forEach(g=>g.dispose());return merged;}
 const bounds=new T.Box3().setFromBufferAttribute(source.attributes.position),span=bounds.getSize(new T.Vector3()).length();
 let best=null;for(const factor of [.012,.022,.035,.05,.075,.1,.15]){const step=span*factor,p=source.attributes.position,uv=source.attributes.uv,normal=source.attributes.normal,clusters=new Map(),lookup=[],vertices=[],indices=[];
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),key=[Math.floor(x/step),Math.floor(y/step),Math.floor(z/step),uv?Math.floor(uv.getX(i)*4):0,uv?Math.floor(uv.getY(i)*4):0].join(':');let id=clusters.get(key);if(id===undefined){id=vertices.length;clusters.set(key,id);vertices.push({x:0,y:0,z:0,u:0,v:0,nx:0,ny:0,nz:0,n:0});}lookup[i]=id;const a=vertices[id];a.x+=x;a.y+=y;a.z+=z;a.u+=uv?.getX(i)||0;a.v+=uv?.getY(i)||0;a.nx+=normal?.getX(i)||0;a.ny+=normal?.getY(i)||1;a.nz+=normal?.getZ(i)||0;a.n++;}
  const seen=new Set(),index=source.index;for(let i=0;i<(index?.count||p.count);i+=3){const a=lookup[index?index.getX(i):i],b=lookup[index?index.getX(i+1):i+1],c=lookup[index?index.getX(i+2):i+2];if(a===b||b===c||a===c)continue;const key=[a,b,c].sort((a,b)=>a-b).join(':');if(seen.has(key))continue;seen.add(key);indices.push(a,b,c);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices.flatMap(v=>[v.x/v.n,v.y/v.n,v.z/v.n]),3));g.setAttribute('uv',new T.Float32BufferAttribute(vertices.flatMap(v=>[v.u/v.n,v.v/v.n]),2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();best?.dispose();best=g;if(indices.length/3<=target)break;
 }return best;
}
