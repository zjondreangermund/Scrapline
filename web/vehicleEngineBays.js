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
const accessViews=new WeakMap();
export function setEngineAccessView(car,open){
 if(!car)return false;const old=accessViews.get(car);if(!open){if(old)for(const [mesh,visible] of old)mesh.visible=visible;accessViews.delete(car);return !!old;}
 if(old)return true;const frame=vehicleEngineFrame(car);if(!frame)return false;const hidden=[];
 for(const mesh of frame.meshes){const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material],paint=materials.some(m=>/bodypaint|body.paint|carpaint/i.test(m?.name||''));
  if(paint||/^Bonnet$/.test(mesh.name)||/^Bonnet_/.test(mesh.name)){hidden.push([mesh,mesh.visible]);mesh.visible=false;}
 }
 accessViews.set(car,hidden);return true;
}
