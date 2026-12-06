import {supportsE36Bumpers,applyE36Bumpers,restoreE36Bumpers} from './e36Bumpers.js';
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from 'three';
import {components} from './golfComponents.js';
// Measured disconnected painted bumper islands in these exact prepared assets.
// A connected fender/shell never passes the slot zone, so it is left intact.
import {BUMPER_FITS,hasBumperFit} from './bodyBumperCatalog.js';
const cache=new WeakMap();
function prepare(car){
 if(cache.has(car))return cache.get(car);const fits=BUMPER_FITS[car.userData.vehicleId];if(!fits)return null;car.updateWorldMatrix(true,true);const sources=[],bounds={front:new T.Box3(),rear:new T.Box3()};
 car.traverse(mesh=>{if(!mesh.isMesh||Array.isArray(mesh.material)||mesh.userData.isLivery||!/bodypaint/i.test(mesh.material?.name||''))return;const islands=components(mesh,car);let found=false;for(const island of islands){for(const [slot,zone] of Object.entries(fits)){const b=island.box;if(b.max.y<=zone.maxY&&(zone.minZ===undefined||b.min.z>=zone.minZ)&&(zone.maxZ===undefined||b.max.z<=zone.maxZ)){island.slot=slot;bounds[slot].union(b);found=true;break;}}}if(found)sources.push({mesh,islands,original:mesh.geometry,masked:null});});
 for(const slot of ['front','rear'])if(!bounds[slot].isEmpty()&&bounds[slot].getSize(new T.Vector3()).x<1.1)bounds[slot].makeEmpty();
 const root=new T.Group();root.name='VehicleReplacementBumpers';car.add(root);const state={sources,bounds,root,key:null};cache.set(car,state);return state;
}
export function bumperDesignGeometry(width,height,wrap,{circuit=false,honda=false,rear=false}={}){
 const w=width/2,h=height/2,s=new T.Shape();s.moveTo(-w*.91,-h*.88);s.quadraticCurveTo(-w*1.01,-h*.5,-w,h*.72);s.quadraticCurveTo(-w*.97,h,w*.0,h);s.quadraticCurveTo(w*.97,h,w,h*.72);s.quadraticCurveTo(w*1.01,-h*.5,w*.91,-h*.88);s.quadraticCurveTo(0,-h*(circuit?1.03:.92),-w*.91,-h*.88);
 const hole=(x,y,a,b)=>{const p=new T.Path();p.moveTo(x-a,y-b);p.lineTo(x+a,y-b);p.quadraticCurveTo(x+a*1.08,y,x+a*.88,y+b);p.lineTo(x-a*.88,y+b);p.quadraticCurveTo(x-a*1.08,y,x-a,y-b);p.closePath();s.holes.push(p);};
 if(rear){for(const side of [-1,1])hole(side*w*.67,-h*.48,w*.15,h*.22);}else{hole(0,-h*.25,w*(honda?.57:.47),h*(circuit?.43:.30));for(const side of [-1,1])hole(side*w*.78,-h*.16,w*(circuit?.12:.10),h*(circuit?.34:.24));}
 // Subdivide cap triangles before wrapping the bumper around the corners.
 // Smooth normals follow the bend; long, flat cap triangles otherwise crease
 // across the paint and can intersect the recessed intake backing.
 const unit=width/1.7,source=new T.ExtrudeGeometry(s,{depth:.045*unit,bevelEnabled:true,bevelSize:.009*unit,bevelThickness:.008*unit,bevelSegments:3,curveSegments:20});
 // Collinear cap triangles have no area in the flat shape. Bending those
 // triangles would turn them into overlapping slivers and cause flicker.
 const positions=source.attributes.position,keep=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 for(let i=0;i<positions.count;i+=3){
  a.fromBufferAttribute(positions,i);b.fromBufferAttribute(positions,i+1).sub(a);c.fromBufferAttribute(positions,i+2).sub(a);
  if(b.cross(c).lengthSq()>1e-16*Math.pow(unit,4))keep.push(i,i+1,i+2);
 }
 source.setIndex(keep);source.clearGroups();
 const g=new TessellateModifier(.10*unit,12).modify(source);source.dispose();
 const p=g.attributes.position,n=g.attributes.normal,normal=new T.Vector3();
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),dx=-4*wrap*Math.pow(x,3)/Math.pow(w,4),dy=-.012*unit/h*Math.sin(y/h);
  p.setZ(i,p.getZ(i)-wrap*Math.pow(Math.abs(x)/w,4)+.012*unit*Math.cos(y/h));
  normal.fromBufferAttribute(n,i);normal.set(normal.x-dx*normal.z,normal.y-dy*normal.z,normal.z).normalize();n.setXYZ(i,normal.x,normal.y,normal.z);
 }
 g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function clearParts(root){for(const o of [...root.children]){o.removeFromParent();o.traverse(m=>{if(m.isMesh){m.geometry.dispose();for(const mat of Array.isArray(m.material)?m.material:[m.material])mat.dispose();}});}}
export function applyBodyBumpers(car,setup,paint){
 if(supportsE36Bumpers(car))return applyE36Bumpers(car,setup,paint);
 const requested=['front','rear'].filter(slot=>['touring','circuit'].includes(setup[slot])&&hasBumperFit(car.userData.vehicleId,slot));let state=cache.get(car);if(!state&&!requested.length)return true;state||=prepare(car);if(!state)return false;const key=JSON.stringify([setup.front,setup.rear,paint]);if(key===state.key)return true;state.key=key;
 const active=new Set(requested.filter(slot=>!state.bounds[slot].isEmpty()));for(const source of state.sources){if(source.masked){source.mesh.geometry=source.original;source.masked.dispose();source.masked=null;}const keep=source.islands.filter(p=>!active.has(p.slot));if(keep.length!==source.islands.length){source.masked=source.original.clone();source.masked.setIndex(keep.flatMap(p=>p.indices));source.masked.clearGroups();source.masked.computeBoundingSphere();source.mesh.geometry=source.masked;}source.mesh.userData.replacedBodyBumperTriangles=source.islands.filter(p=>active.has(p.slot)).reduce((n,p)=>n+p.indices.length/3,0);}
 clearParts(state.root);for(const slot of active){const b=state.bounds[slot],size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3()),front=slot==='front',circuit=setup[slot]==='circuit',part=new T.Group();part.name=front?'ReplacementFrontBumper':'ReplacementRearBumper';part.userData.replacesFactory=true;part.userData.slot=slot;const skin=new T.Mesh(bumperDesignGeometry(size.x,size.y,Math.max(.08,size.z-.045),{circuit,honda:car.userData.vehicleId.startsWith('honda-'),rear:!front}),new T.MeshPhysicalMaterial({name:'BodyPaintReplacementBumper',color:paint||'#dfded8',roughness:.32,metalness:.16,clearcoat:.65,clearcoatRoughness:.24}));skin.name=(front?'Front':'Rear')+'Bumper_'+setup[slot];skin.position.set(center.x,center.y,front?b.max.z-.02:b.min.z+.02);skin.rotation.y=front?0:Math.PI;part.add(skin);const grille=new T.Group();grille.name='RecessedBumperGrille';grille.position.copy(skin.position);grille.rotation.y=skin.rotation.y;const curve=g=>{const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)-Math.max(.08,size.z-.045)*Math.pow(Math.abs(p.getX(i))/(size.x/2),4)-.025);g.computeVertexNormals();return g;};const w=size.x/2,h=size.y/2,honda=car.userData.vehicleId.startsWith('honda-'),holes=front?[[0,-h*.25,w*(honda?.57:.47),h*(circuit?.43:.30)],...[-1,1].map(side=>[side*w*.78,-h*.16,w*(circuit?.12:.10),h*(circuit?.34:.24)])]:[-1,1].map(side=>[side*w*.67,-h*.48,w*.15,h*.22]),backs=[],slats=[];for(const [x,y,a,b] of holes){const plane=new T.PlaneGeometry(a*2,b*2,16,4);plane.translate(x,y,0);backs.push(curve(plane));for(let row=y-b*.85;row<y+b;row+=.025){const rib=new T.PlaneGeometry(a*1.95,.0045,16,1);rib.translate(x,row,.003);slats.push(curve(rib));}}const backingGeometry=mergeGeometries(backs);backs.forEach(g=>g.dispose());const backing=new T.Mesh(backingGeometry,new T.MeshStandardMaterial({color:'#080c11',roughness:.85,side:T.DoubleSide}));backing.name='BumperIntakeBacking';grille.add(backing);const combined=mergeGeometries(slats);slats.forEach(g=>g.dispose());grille.add(new T.Mesh(combined,new T.MeshStandardMaterial({color:'#293038',roughness:.43,metalness:.65})));part.add(grille);state.root.add(part);}
 return active.size===requested.length;
}
export function restoreBodyBumpers(car,{dispose=false}={}){if(supportsE36Bumpers(car))return restoreE36Bumpers(car,{dispose});const state=cache.get(car);if(!state)return;for(const source of state.sources){if(source.mesh.geometry===source.masked)source.mesh.geometry=source.original;source.masked?.dispose();source.masked=null;source.mesh.userData.replacedBodyBumperTriangles=0;}clearParts(state.root);state.key=null;if(dispose){state.root.removeFromParent();cache.delete(car);}}
