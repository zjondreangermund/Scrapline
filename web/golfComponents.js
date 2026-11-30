import * as THREE from 'three';
// Weld by position (not UV) to recognize the separate authored islands in
// the imported atlas meshes. Never cut triangles out of the connected shell.
export function components(mesh,frame){
 const g=mesh.geometry,p=g.attributes.position,idx=g.index,xf=new THREE.Matrix4().multiplyMatrices(frame.matrixWorld.clone().invert(),mesh.matrixWorld);
 const parent=Array.from({length:p.count},(_,i)=>i),find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;},join=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent[b]=a;};
 const points=[],weld=new Map();
 for(let i=0;i<p.count;i++){const v=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(xf);points.push(v);const key=v.toArray().map(x=>Math.round(x*10000)).join(',');if(weld.has(key))join(i,weld.get(key));else weld.set(key,i);}
 const triangles=[];for(let i=0;i<(idx?.count||p.count);i+=3){const t=[0,1,2].map(k=>idx?idx.getX(i+k):i+k);join(t[0],t[1]);join(t[0],t[2]);triangles.push(t);}
 const groups=new Map();for(const t of triangles){const id=find(t[0]);if(!groups.has(id))groups.set(id,{indices:[],box:new THREE.Box3()});const c=groups.get(id);c.indices.push(...t);for(const j of t)c.box.expandByPoint(points[j]);}
 return [...groups.values()];
}
