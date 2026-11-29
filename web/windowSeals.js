import * as THREE from 'three';
const glass=/window|windscreen|windshield|glass/i;
const notWindow=/headlight|headlamp|lamp|lens|mirror|instrument|rubber|seal|gasket|weatherstrip/i;

// Extract each pane separately, including disconnected panes sharing one GLB mesh.
// Welding by position removes exporter UV/normal splits before boundary detection.
export function windowContours(mesh){
  const geometry=mesh.geometry,position=geometry?.attributes.position;if(!position)return [];
  const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
  const explicitGlass=materials.some(m=>m&&glass.test(m.name)&&!notWindow.test(m.name));
  const vertices=[],parents=[],weld=new Map(),triangles=[];
  const id=index=>{
    const p=new THREE.Vector3().fromBufferAttribute(position,index).applyMatrix4(mesh.matrixWorld);
    const key=p.toArray().map(x=>Math.round(x/.0005)).join(',');
    if(!weld.has(key)){const n=vertices.length;weld.set(key,n);vertices.push(p);parents.push(n);}
    return weld.get(key);
  };
  const find=i=>{while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i];}return i;};
  const index=geometry.index,count=index?index.count:position.count;
  const groups=geometry.groups.length?geometry.groups:[{start:0,count,materialIndex:0}];
  for(const group of groups){
    const material=materials[group.materialIndex||0];
    if(!material||!(glass.test(material.name)||!explicitGlass&&glass.test(mesh.name))||notWindow.test(material.name+' '+mesh.name))continue;
    for(let i=group.start;i+2<Math.min(count,group.start+group.count);i+=3){
      const ids=[id(index?index.getX(i):i),id(index?index.getX(i+1):i+1),id(index?index.getX(i+2):i+2)];
      if(new Set(ids).size<3)continue;
      parents[find(ids[1])]=find(ids[0]);parents[find(ids[2])]=find(ids[0]);triangles.push(ids);
    }
  }
  const panes=new Map();
  for(const triangle of triangles){const root=find(triangle[0]);if(!panes.has(root))panes.set(root,[]);panes.get(root).push(triangle);}
  const contours=[];
  for(const faces of panes.values()){
    const edges=new Map(),ids=new Set();
    for(const face of faces){face.forEach(x=>ids.add(x));for(let j=0;j<3;j++){
      const a=face[j],b=face[(j+1)%3],key=a<b?a+':'+b:b+':'+a;
      const old=edges.get(key);if(old)old.count++;else edges.set(key,{a,b,count:1});
    }}
    const boundary=[...edges.values()].filter(e=>e.count===1),adjacency=new Map();
    for(const {a,b} of boundary){if(!adjacency.has(a))adjacency.set(a,[]);if(!adjacency.has(b))adjacency.set(b,[]);adjacency.get(a).push(b);adjacency.get(b).push(a);}
    if(boundary.length&&[...adjacency.values()].every(v=>v.length===2)){
      const visited=new Set();
      for(const start of adjacency.keys()){
        if(visited.has(start))continue;
        const loop=[];let current=start,previous=-1;
        do {visited.add(current);loop.push(vertices[current].clone());const next=adjacency.get(current).find(x=>x!==previous);previous=current;current=next;}while(current!==start&&!visited.has(current));
        if(loop.length>=3)contours.push(loop);
      }
    }else{
      // Closed, thin glass solids have no open edges. Project their outer hull.
      let normal=new THREE.Vector3(),area=0;
      for(const [a,b,c] of faces){const n=new THREE.Vector3().subVectors(vertices[b],vertices[a]).cross(new THREE.Vector3().subVectors(vertices[c],vertices[a]));if(n.lengthSq()>area){area=n.lengthSq();normal.copy(n).normalize();}}
      if(!area)continue;
      const u=new THREE.Vector3(Math.abs(normal.x)<.8?1:0,Math.abs(normal.x)<.8?0:1,0).cross(normal).normalize(),v=normal.clone().cross(u);
      const points=[...ids].map(i=>({x:vertices[i].dot(u),y:vertices[i].dot(v),p:vertices[i]})).sort((a,b)=>a.x-b.x||a.y-b.y);
      const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
      const half=list=>{const h=[];for(const p of list){while(h.length>1&&cross(h.at(-2),h.at(-1),p)<=1e-9)h.pop();h.push(p);}return h;};
      const lower=half(points),upper=half([...points].reverse());lower.pop();upper.pop();const hull=[...lower,...upper].map(p=>p.p.clone());
      if(hull.length>=3)contours.push(hull);
    }
  }
  return contours;
}

export function installWindowSeals(car){
  if(car.getObjectByName('ScraplineWindowSeals'))return;
  car.updateWorldMatrix(true,true);
  const black=new THREE.MeshStandardMaterial({name:'WindowRubber',color:0x010102,roughness:1,metalness:0,envMapIntensity:.015});
  const carBounds=new THREE.Box3().setFromObject(car),minimumY=carBounds.min.y+(carBounds.max.y-carBounds.min.y)*.52;
  const contours=[];
  car.traverse(o=>{
    if(!o.isMesh)return;
    if(/window.?seal|window.?trim|window.?rubber|rubber.?window|weatherstrip|rubberseal|gasket/i.test(o.name)){
      o.material=black;return;
    }
    contours.push(...windowContours(o));
  });
  const seals=new THREE.Group();seals.name='ScraplineWindowSeals';car.add(seals);
  seals.matrixAutoUpdate=false;seals.matrix.copy(car.matrixWorld).invert();
  for(const points of contours){
    const bounds=new THREE.Box3().setFromPoints(points),size=bounds.getSize(new THREE.Vector3());
    if(Math.max(size.x,size.y,size.z)<.15||bounds.getCenter(new THREE.Vector3()).y<minimumY)continue;
    const path=new THREE.CurvePath();for(let i=0;i<points.length;i++)path.add(new THREE.LineCurve3(points[i],points[(i+1)%points.length]));
    const ring=new THREE.Mesh(new THREE.TubeGeometry(path,Math.min(256,Math.max(32,points.length*8)),.012,6,true),black);
    ring.name='BlackWindowGasket';seals.add(ring);
  }
}
