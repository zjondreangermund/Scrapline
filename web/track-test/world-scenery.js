import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const CELL=128;
const cell=(x,z)=>Math.floor(x/CELL)+','+Math.floor(z/CELL);
// Keep every original triangle/material. Smaller batches let the GPU skip
// scenery outside the camera instead of drawing one world-sized batch.
function compactGeometry(source,indices){
 const vertices=[...new Set(indices)],remap=new Map(vertices.map((old,i)=>[old,i])),result=new T.BufferGeometry();
 for(const [name,a] of Object.entries(source.attributes)){
  const raw=a.isInterleavedBufferAttribute?a.data.array:a.array,stride=a.isInterleavedBufferAttribute?a.data.stride:a.itemSize,offset=a.isInterleavedBufferAttribute?a.offset:0,values=new raw.constructor(vertices.length*a.itemSize);
  for(let i=0;i<vertices.length;i++)for(let c=0;c<a.itemSize;c++)values[i*a.itemSize+c]=raw[vertices[i]*stride+offset+c];
  result.setAttribute(name,new T.BufferAttribute(values,a.itemSize,a.normalized));
 }
 result.setIndex(indices.map(i=>remap.get(i)));return result;
}
export function partitionStaticScenery(root){
 root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert(),items=[];
 const shown=o=>{for(let p=o;p&&p!==root;p=p.parent)if(!p.visible)return false;return true;};
 root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&shown(o)&&!Array.isArray(o.material)&&!o.material.transparent&&!o.morphTargetInfluences&&!Object.keys(o.geometry.morphAttributes).length&&o.geometry.attributes.position)items.push(o);});
 const buckets=new Map(),point=new T.Vector3(),stats={meshes:items.length,triangles:0,batches:0};
 for(const mesh of items){
  const geo=mesh.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld)),pos=geo.attributes.position,index=geo.index;
  const byCell=new Map(),count=index?.count||pos.count,start=geo.drawRange.start,end=Math.min(count,Number.isFinite(geo.drawRange.count)?start+geo.drawRange.count:count);
  for(let i=start;i+2<end;i+=3){const ids=[0,1,2].map(j=>index?index.getX(i+j):i+j);point.set(0,0,0);for(const id of ids)point.add(new T.Vector3().fromBufferAttribute(pos,id));point.multiplyScalar(1/3);const key=cell(point.x,point.z);if(!byCell.has(key))byCell.set(key,[]);byCell.get(key).push(...ids);stats.triangles++;}
  const layout=Object.entries(geo.attributes).map(([n,a])=>n+':'+a.itemSize+':'+a.normalized+':'+(a.isInterleavedBufferAttribute?a.data.array:a.array).constructor.name).sort().join('|');
  for(const [at,ids] of byCell){const key=mesh.material.uuid+':'+layout+':'+mesh.castShadow+':'+mesh.receiveShadow+':'+mesh.renderOrder+':'+mesh.layers.mask+':'+at;if(!buckets.has(key))buckets.set(key,{mesh,geos:[]});buckets.get(key).geos.push(compactGeometry(geo,ids));}
  geo.dispose();mesh.removeFromParent();
 }
 for(const {mesh,geos} of buckets.values()){
  const geo=geos.length===1?geos[0]:mergeGeometries(geos,false);if(geos.length>1)for(const g of geos)g.dispose();if(!geo)throw Error('Static scenery attribute mismatch');
  geo.computeBoundingBox();geo.computeBoundingSphere();const part=new T.Mesh(geo,mesh.material);part.name='WorldSceneryCell';part.castShadow=mesh.castShadow;part.receiveShadow=mesh.receiveShadow;part.renderOrder=mesh.renderOrder;part.layers.mask=mesh.layers.mask;part.matrixAutoUpdate=false;part.updateMatrix();root.add(part);stats.batches++;
 }
 return stats;
}
// Compact only visible fixed instances into their existing GPU batch. This
// keeps one draw per material rather than creating extra draws for each cell.
export function createSceneryCuller(root){
 root.updateWorldMatrix(true,true);const records=[],seen=new WeakSet(),matrix=new T.Matrix4(),world=new T.Matrix4(),sphere=new T.Sphere();
 function register(parent){if(!parent)return;parent.updateWorldMatrix(true,true);parent.traverse(mesh=>{if(!mesh.isInstancedMesh||!mesh.visible||seen.has(mesh))return;const tris=(mesh.geometry.index?.count||mesh.geometry.attributes.position.count)/3;if(tris*mesh.count<5000)return;
  mesh.geometry.computeBoundingSphere();if(!mesh.boundingSphere)mesh.computeBoundingSphere();const entries=[];
  for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,matrix);world.multiplyMatrices(mesh.matrixWorld,matrix);sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(world);const color=mesh.instanceColor?new T.Color():null;if(color)mesh.getColorAt(i,color);entries.push({matrix:matrix.clone(),sphere:sphere.clone(),color});}
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);if(mesh.instanceColor)mesh.instanceColor.setUsage(T.DynamicDrawUsage);mesh.matrixAutoUpdate=false;mesh.updateMatrix();records.push({mesh,entries,visible:null});seen.add(mesh);
 });}register(root);
 const projection=new T.Matrix4(),frustum=new T.Frustum(),lastPosition=new T.Vector3(),lastRotation=new T.Quaternion();let last=-Infinity,lastFov=-1;
 return {records,register,update(camera,now){const moved=lastPosition.distanceToSquared(camera.position)>1||1-Math.abs(lastRotation.dot(camera.quaternion))>.00035||Math.abs(lastFov-camera.fov)>.1;if(now-last<50&&!moved)return;last=now;lastPosition.copy(camera.position);lastRotation.copy(camera.quaternion);lastFov=camera.fov;camera.updateMatrixWorld();projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(projection);for(const p of frustum.planes)p.constant+=8;
  for(const record of records){const {mesh,entries}=record,picks=[];for(let i=0;i<entries.length;i++)if(frustum.intersectsSphere(entries[i].sphere))picks.push(i);
   if(record.visible&&picks.length===record.visible.length&&picks.every((id,i)=>id===record.visible[i]))continue;
   for(let i=0;i<picks.length;i++){const e=entries[picks[i]];mesh.setMatrixAt(i,e.matrix);if(e.color)mesh.setColorAt(i,e.color);}mesh.count=picks.length;mesh.visible=picks.length>0;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;record.visible=picks;
  }
 }};
}
// Move the eastern backdrop beyond the drift road. Western formations stay
// beside the drag strip and receive solid footprints in the world.
export function backdropHill(xSide,z,sx,sy,sz,yaw){const r=Math.hypot(sx,sz);return [xSide<0?xSide:365+r+12,-7,z,sx,sy,sz,yaw];}

// Index fixed obstacle footprints once; driving only checks nearby cells.
export function createObstacleIndex(obstacles,size=32){
 const cells=new Map(),order=new Map(obstacles.map((b,i)=>[b,i]));for(const body of obstacles){const m=body.margin??1.7;for(let x=Math.floor((body.x-body.w/2-m)/size);x<=Math.floor((body.x+body.w/2+m)/size);x++)for(let z=Math.floor((body.z-body.d/2-m)/size);z<=Math.floor((body.z+body.d/2+m)/size);z++){const key=x+','+z;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(body);}}
 let minCellX=Infinity,maxCellX=Infinity,minCellZ=Infinity,maxCellZ=Infinity,cached=[];
 return {near(x,z,nextX=x,nextZ=z){const ax=Math.floor((Math.min(x,nextX)-16)/size),bx=Math.floor((Math.max(x,nextX)+16)/size),az=Math.floor((Math.min(z,nextZ)-16)/size),bz=Math.floor((Math.max(z,nextZ)+16)/size);if(ax===minCellX&&bx===maxCellX&&az===minCellZ&&bz===maxCellZ)return cached;
  const found=new Set();for(let cx=ax;cx<=bx;cx++)for(let cz=az;cz<=bz;cz++)for(const body of cells.get(cx+','+cz)||[])found.add(body);
  minCellX=ax;maxCellX=bx;minCellZ=az;maxCellZ=bz;cached=[...found].sort((a,b)=>order.get(a)-order.get(b));return cached;
 },count:obstacles.length};
}
