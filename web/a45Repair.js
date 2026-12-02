import * as T from 'three';
// A45-only repair: the prepared asset retained its detailed alloy faces but
// reduced each tyre to 78 triangles. Keep the alloys, brakes and paint.
function localBounds(object,root){
 root.updateWorldMatrix(true,true);
 const transform=new T.Matrix4().copy(root.matrixWorld).invert().multiply(object.matrixWorld),p=object.geometry.attributes.position,box=new T.Box3(),v=new T.Vector3();
 for(let i=0;i<p.count;i++)box.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(transform));
 return box;
}
function tyreGeometry(radius,width,inner){
 const h=width/2,r=radius,points=[
 [inner,-h*.83],[r*.86,-h*.97],[r*.94,-h],[r*.985,-h*.72],[r,-h*.48],[r,h*.48],[r*.985,h*.72],[r*.94,h],[r*.86,h*.97],[inner,h*.83],[inner,-h*.83]
 ].map(([x,y])=>new T.Vector2(x,y));
 return new T.LatheGeometry(points,64).rotateZ(-Math.PI/2);
}
// Weld only for boundary detection: retain original UVs and normals. Close
// enclosed holes on the central door skin, never wheel arches or window openings.
function doorPatches(mesh,root){
 const p=mesh.geometry.attributes.position,ix=mesh.geometry.index,matrix=root.matrixWorld.clone().invert().multiply(mesh.matrixWorld),inverse=matrix.clone().invert();
 const vertices=[],ids=[],weld=new Map(),edges=new Map(),v=new T.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(matrix);const key=v.toArray().map(x=>Math.round(x*10000)).join(',');if(!weld.has(key)){weld.set(key,vertices.length);vertices.push(v.clone());}ids.push(weld.get(key));}
 const n=ix?ix.count:p.count;
 for(let i=0;i<n;i+=3){const a=[0,1,2].map(j=>ids[ix?ix.getX(i+j):i+j]);for(let j=0;j<3;j++){const x=a[j],y=a[(j+1)%3];if(x===y)continue;const key=Math.min(x,y)+':'+Math.max(x,y);const e=edges.get(key);if(e)e.count++;else edges.set(key,{x,y,count:1});}}
 const adjacent=new Map();for(const e of edges.values())if(e.count===1){for(const [a,b] of [[e.x,e.y],[e.y,e.x]]){if(!adjacent.has(a))adjacent.set(a,[]);adjacent.get(a).push(b);}}
 const visited=new Set(),triangles=[];
 for(const start of adjacent.keys()){if(visited.has(start)||adjacent.get(start).length!==2)continue;let at=start,prev=-1,loop=[],closed=false;
  for(let i=0;i<1000;i++){if(visited.has(at)){closed=at===start;break;}visited.add(at);loop.push(vertices[at]);const next=adjacent.get(at);if(next?.length!==2)break;const candidate=next.find(x=>x!==prev);prev=at;at=candidate;}
  if(!closed||loop.length<3)continue;const side=Math.sign(loop[0].x);
  if(!side||!loop.every(v=>v.x*side>.68&&v.y>.34&&v.y<.93&&v.z>-1.10&&v.z<1.05))continue;
  const flat=loop.map(v=>new T.Vector2(v.z,v.y)),area=Math.abs(T.ShapeUtils.area(flat));
  if(area<.0008||area>.28)continue;
  for(const face of T.ShapeUtils.triangulateShape(flat,[])){let a=loop[face[0]],b=loop[face[1]],c=loop[face[2]];if(b.clone().sub(a).cross(c.clone().sub(a)).x*side<0)[b,c]=[c,b];for(const q of [a,b,c])triangles.push(...q.clone().applyMatrix4(inverse).toArray());}
 }
 if(!triangles.length)return 0;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(triangles,3));g.computeVertexNormals();
 const patch=new T.Mesh(g,mesh.material);patch.name='A45DoorSkinRepair';mesh.add(patch);return triangles.length/9;
}
export function repairA45Model(car){
 const root=car.getObjectByName('ScraplinePreparedVehicle');if(root?.userData.vehicleId!=='mercedes-a45-2018'||root.userData.a45VisualRepair)return false;
 root.updateWorldMatrix(true,true);
 for(const anchor of root.children.filter(o=>/^Tire\d+$/.test(o.name))){
  const tyre=anchor.children.find(o=>o.isMesh&&/^TyreRubber/.test(o.material?.name||'')),rim=anchor.children.find(o=>o.isMesh&&/^MachinedAlloy/.test(o.material?.name||''));
  if(!tyre||!rim)continue;
  const tb=localBounds(tyre,anchor),rb=localBounds(rim,anchor),ts=tb.getSize(new T.Vector3()),rs=rb.getSize(new T.Vector3()),center=tb.getCenter(new T.Vector3()),hub=rb.getCenter(new T.Vector3());
  center.y=hub.y;center.z=hub.z;
  const radius=Math.max(ts.z*.5,rs.z*.5+.035),width=ts.x;
  if(radius<.2||radius>.45||width<.12||width>.4)continue;
  // Set the spinning hub to the actual rim axis, preserving every rim vertex.
  const delta=new T.Vector3(0,hub.y,hub.z);anchor.position.add(delta);for(const child of anchor.children)child.position.sub(delta);
  const material=tyre.material.clone();material.name='TyreRubber';material.color.set('#161719');material.map=null;material.roughness=.94;material.metalness=0;material.needsUpdate=true;
  const replacement=new T.Mesh(tyreGeometry(radius,width,Math.max(.12,rs.z*.5-.009)),material);replacement.name=tyre.name;replacement.position.copy(center.sub(delta));replacement.castShadow=tyre.castShadow;replacement.receiveShadow=tyre.receiveShadow;
  tyre.removeFromParent();anchor.add(replacement);
  // Explicitly preserve the stationary four-wheel detail mesh. Its name is
  // generic and must not be attached to one hub by the fallback name heuristic.
 }
 root.traverse(o=>{if(o.isMesh&&/^wheel\.001$/i.test(o.material?.name||''))o.userData.stationaryWheelDetail=true;});
 const body=root.children.find(o=>o.isMesh&&/^BodyPaint/.test(o.material?.name||''));
 if(body){root.updateWorldMatrix(true,true);root.userData.a45PatchedTriangles=doorPatches(body,root);body.material.side=T.DoubleSide;body.material.needsUpdate=true;}
 root.userData.a45VisualRepair=1;root.updateWorldMatrix(true,true);return true;
}
