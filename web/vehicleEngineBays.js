import * as T from 'three';
import {components} from './golfComponents.js';
import {subsetGeometry} from './golfEngineSeparation.js';
import {stockEngineSpec} from './stockEngineCatalog.js';
// All prepared cars face +Z. Work in car-local coordinates to remain correct
// under a translated/rotated/scaled display root. Equipment is never measured.
export function vehicleEngineFrame(car){
 const spec=stockEngineSpec(car?.userData?.vehicleId);if(!spec)return null;car.updateWorldMatrix(true,true);
 const inverse=car.matrixWorld.clone().invert(),bounds=new T.Box3(),meshes=[];
 car.traverse(o=>{if(!o.isMesh)return;for(let p=o;p&&p!==car;p=p.parent)if(/EngineBayMount|EngineStorage|EngineStand|Hoist|Racer|Driver/.test(p.name))return;o.geometry.computeBoundingBox();bounds.union(o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld)));meshes.push(o);});
 if(bounds.isEmpty())return null;const scale=car.getWorldScale(new T.Vector3()),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());if(![...scale,...size].every(n=>Number.isFinite(n)&&n>0))return null;
 const length=size.z*scale.z,width=size.x*scale.x,height=size.y*scale.y;
 const point=new T.Vector3(center.x,bounds.min.y+Math.min(.92,Math.max(.52,height*.43))/scale.y,center.z+size.z*(spec.position==='rear'?-.33:spec.position==='mid'?-.17:.27));
 const engineSize=new T.Vector3(Math.min(1.05,width*.57),spec.layout.includes('flat')?.42:.62,spec.orientation==='transverse'?.73:1.0);
 const zone=new T.Box3().setFromCenterAndSize(point,new T.Vector3(Math.min(1.4,width*.8)/scale.x,.93/scale.y,Math.min(1.45,length*.34)/scale.z));
 return {spec,point,size:engineSize,scale,zone,meshes,bounds};
}
// Measure the closed exterior in the car's own coordinate system. Only body
// paint and explicitly named bonnet/deck meshes qualify, not engines or wheels.
// Cached by the bay owner before engine access is opened.
export function engineBayClearance(car,frame,point=frame.point,size=frame.size){
 const {bounds,scale,meshes}=frame;
 const body=meshes.filter(o=>{const materials=Array.isArray(o.material)?o.material:[o.material];return /bonnet|(?:^|_)hood(?:_|$)|engine.?lid|deck.?lid/i.test(o.name)||materials.some(m=>/bodypaint|body.paint|carpaint/i.test(m?.name||''));});
 const ray=new T.Raycaster(),inverse=car.matrixWorld.clone().invert();
 const direction=new T.Vector3(0,-1,0).transformDirection(car.matrixWorld);
 let top=size.y*.5-.04;
 const bottom=Math.max(-size.y*.5,(bounds.min.y-point.y)*scale.y+.15);
 if(body.length){
  for(const x of [-.42,0,.42])for(const z of [-.42,0,.42]){
   const origin=new T.Vector3(point.x+x*size.x/scale.x,bounds.max.y+.25/scale.y,point.z+z*size.z/scale.z).applyMatrix4(car.matrixWorld);
   ray.set(origin,direction);
   const hit=ray.intersectObjects(body,false)[0];if(!hit)continue;
   const y=(hit.point.clone().applyMatrix4(inverse).y-point.y)*scale.y;
   // Ignore undertray/floor hits in gaps in the body surface.
   if(y>bottom+.10)top=Math.min(top,y-.035);
  }
 }
 // Leave a finite positive envelope even on incomplete imported body meshes.
 if(top<=bottom+.03)top=bottom+.03;
 return {size:new T.Vector3(size.x*.94,top-bottom,size.z*.94),centerY:(top+bottom)/2};
}
export function extractNamedMotorIslands(car,storage,frame){
 const moved=[];car.updateWorldMatrix(true,true);
 for(const mesh of frame.meshes){
  // Engine-named atlases can include body/chassis. Move only entire connected
  // islands inside the bay; never cut a connected body panel or delete its mesh.
  if(!/engine|(?:^|_)motor(?:_|$)|dviglo/i.test(mesh.name)||/hood_logo/i.test(mesh.name)||Array.isArray(mesh.material))continue;
  const islands=components(mesh,car),take=[],keep=[];
  for(const island of islands){const c=island.box.getCenter(new T.Vector3()),s=island.box.getSize(new T.Vector3()).multiply(frame.scale);(frame.zone.containsPoint(c)&&s.x<1.40&&s.y<.88&&s.z<1.40?take:keep).push(island);}
  if(!take.length)continue;const source=mesh.geometry,indices=take.flatMap(c=>c.indices),part=new T.Mesh(subsetGeometry(source,indices),mesh.material.clone());
  part.name=mesh.name+'_StoredMotorIslands';part.userData.sourceMesh=mesh.name;part.userData.authoredMotorTriangles=indices.length/3;part.position.copy(mesh.position);part.quaternion.copy(mesh.quaternion);part.scale.copy(mesh.scale);mesh.parent.add(part);storage.attach(part);
  mesh.geometry=subsetGeometry(source,keep.flatMap(c=>c.indices));if(!keep.length)mesh.visible=false;source.dispose();moved.push(part);
 }
 return moved;
}
// Temporary hinged cover made from the vehicle's own meshes. Keep the
// original geometries/materials and restore them on close; never hide a shell.
// A merged donor mesh has no authored hinge: isolate the upper bay surface.
// Workshop display angles, not measured OEM hinge specifications.
// Short hatchback bonnets use less travel; long front bays keep a little
// more room for the lifting slings. Rear covers open in the opposite direction.
const BONNET_TRAVEL=Object.freeze({
 'golf-mk1':39,'golf-gti-mk1-1976':39,'golf-gti-mk2':39,'golf-gti-mk5':37,'golf-mk7':37,'golf-clubsport-mk7':37,'golf-r32-mk4':39,'golf-r-2025':37,
 'honda-dc5':38,'honda-ek9-2000':38,'honda-ek9-1998':38,'honda-civic-si-1999':38,'honda-db8':38,'honda-fk8-2018':35,'honda-s2000':40,
 'bmw-m3-e30':40,'bmw-e36':41,'bmw-m3-e46':41,'bmw-m3-e92':42,'bmw-e39':42,'bmw-m4-f82':42,'bmw-z4-35is':40,
 'supra-mk4':42,'toyota-ae86':39,'toyota-runx-2001':37,'toyota-hilux-2022':43,'mazda-rx7':40,'nissan-300zx':41,'skyline-r33':42,'skyline-r35':42,
 'audi-tt-rs-2010':38,'ford-focus-st-2006':38,'ford-fiesta-st-2014':36,'mercedes-a45-2018':37,'audi-rs3-2018':38,'audi-rs4-2008':42,'audi-rs7-r-2022':42,'audi-r8-gt-2011':39,'porsche-gt3-rs':39,'porsche-930':39,'ford-raptor':43,'camaro-ss-1967':42,'mercedes-g63-amg':43
});
export const engineCoverTravelDegrees=id=>BONNET_TRAVEL[id]??40;
const accessViews=new WeakMap();
const coverName=/bonnet|(?:^|[^a-z])hood(?:[^a-z]|$)|engine.?cover|engine.?lid|deck.?lid|engine.?hatch|motorhaube|kapot/i;
const excluded=/wheel|tyre|tire|brake|rim|seat|driver|racer|interior|headlight|taillight|exhaust|radiator|engineassembly|enginebaymount|enginestorage|bumper|door|mirror|spoiler|wing|undertray/i;
export function engineAccessCover(car){return accessViews.get(car)?.pivot||null;}
export function setEngineAccessView(car,open){
 if(!car)return false;const old=accessViews.get(car);
 if(!open){if(!old)return false;old.pivot.removeFromParent();for(const r of old.records){r.mesh.visible=r.visible;if(r.original){r.mesh.geometry=r.original;r.remaining.dispose();r.panel.geometry.dispose();}}accessViews.delete(car);car.updateWorldMatrix(true,true);return true;}
 if(old)return true;const frame=vehicleEngineFrame(car);if(!frame)return false;
 const {bounds,point,meshes,spec}=frame,sz=bounds.getSize(new T.Vector3()),c=bounds.getCenter(new T.Vector3()),front=spec.position==='front',direction=front?1:-1;
 const inverse=car.matrixWorld.clone().invert(),records=[],coverBounds=new T.Box3();
 const eligible=meshes.filter(m=>m.visible&&m.geometry?.attributes.position&&!excluded.test(m.name));
 const boxOf=m=>m.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld));
 const named=eligible.filter(m=>{let found=false;for(let p=m;p&&p!==car;p=p.parent)if(coverName.test(p.name)){found=true;break;}const b=boxOf(m),s=b.getSize(new T.Vector3()),p=b.getCenter(new T.Vector3());return found&&direction*(p.z-c.z)>sz.z*.06&&s.z<sz.z*.55&&s.x<sz.x*1.04&&s.y<sz.y*.55;});
 const pivot=new T.Group();pivot.name='EngineAccessHinge';
 function add(mesh,indices=null,rest=null,materialGroups=null){
  const original=indices?mesh.geometry:null,remaining=indices?subsetGeometry(original,rest):null,geometry=indices?subsetGeometry(original,indices):mesh.geometry;
  if(indices&&materialGroups){for(const g of materialGroups.take)geometry.addGroup(g.start,g.count,g.materialIndex);for(const g of materialGroups.keep)remaining.addGroup(g.start,g.count,g.materialIndex);}
  const panel=new T.Mesh(geometry,mesh.material);panel.name='OpeningEngineCover';panel.castShadow=mesh.castShadow;panel.receiveShadow=mesh.receiveShadow;
  const matrix=new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld);matrix.decompose(panel.position,panel.quaternion,panel.scale);
  geometry.computeBoundingBox();coverBounds.union(geometry.boundingBox.clone().applyMatrix4(matrix));pivot.add(panel);
  const visible=mesh.visible;if(indices){mesh.geometry=remaining;mesh.visible=rest.length>0;}else mesh.visible=false;
  records.push({mesh,visible,original,remaining,panel});
 }
 if(named.length){for(const m of named)add(m);}
 else {
  // Restrict the inferred cover to the top of the correct engine compartment.
  // On a mid-engine car include the rear glass, but not its passenger windshield.
  const z0=front?c.z+sz.z*.12:spec.position==='mid'?c.z-sz.z*.36:c.z-sz.z*.48;
  const z1=front?c.z+sz.z*.47:spec.position==='mid'?c.z-sz.z*.065:c.z-sz.z*.18;
  const xHalf=sz.x*.40,yMin=bounds.min.y+sz.y*(spec.position==='mid'?.48:.38);
  for(const m of eligible){
   const box=boxOf(m);if(box.max.z<z0||box.min.z>z1||box.max.y<yMin||box.max.x<c.x-xHalf||box.min.x>c.x+xHalf)continue;
   const g=m.geometry,pos=g.attributes.position,idx=g.index,xf=new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld),take=[],keep=[],tg=[],kg=[];
   const verts=Array.from({length:pos.count},(_,i)=>new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(xf));const n=idx?.count||pos.count,groups=Array.isArray(m.material)?g.groups:[{start:0,count:n,materialIndex:0}];
   for(const group of groups){let ti=take.length,ki=keep.length;for(let i=group.start;i+2<Math.min(n,group.start+group.count);i+=3){const tri=[0,1,2].map(k=>idx?idx.getX(i+k):i+k),[a,b,d]=tri.map(j=>verts[j]),mid=a.clone().add(b).add(d).multiplyScalar(1/3),normal=b.clone().sub(a).cross(d.clone().sub(a)).normalize();
    const inside=mid.z>=z0&&mid.z<=z1&&Math.abs(mid.x-c.x)<=xHalf&&mid.y>=yMin&&Math.abs(normal.y)>.28&&tri.every(j=>Math.abs(verts[j].x-c.x)<=sz.x*.49&&verts[j].z>=z0-sz.z*.045&&verts[j].z<=z1+sz.z*.045);
    (inside?take:keep).push(...tri);
   }if(take.length>ti)tg.push({start:ti,count:take.length-ti,materialIndex:group.materialIndex});if(keep.length>ki)kg.push({start:ki,count:keep.length-ki,materialIndex:group.materialIndex});}
   if(take.length)add(m,take,keep,{take:tg,keep:kg});
  }
 }
 if(!records.length)return false;
 const hinge=new T.Vector3(c.x,coverBounds.min.y,front?coverBounds.min.z:coverBounds.max.z);
 // Move each panel into hinge-local coordinates without changing its closed pose.
 for(const panel of pivot.children)panel.position.sub(hinge);
 pivot.position.copy(hinge);car.add(pivot);const travelDegrees=engineCoverTravelDegrees(car.userData.vehicleId);pivot.rotation.x=T.MathUtils.degToRad((front?-1:1)*travelDegrees);
 pivot.userData={engineAccess:true,inferred:!named.length,position:spec.position,travelDegrees};accessViews.set(car,{pivot,records});car.updateWorldMatrix(true,true);return true;
}
