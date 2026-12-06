import {standardBumper,standardHeadlamp} from './e36StandardParts.js';
import * as T from 'three';
import {components} from './golfComponents.js';

// This assembly is fitted to the shipped E36, in its authored car coordinates.
// Keep the original curved shell, wheel-arch returns and mounting seams. Only
// sculpt the lower face; never replace the body with a stretched generic panel.
const states=new WeakMap();
const paintParts={BodyPaint:{front:[24],rear:[23]},'BodyPaint.002':{front:[0,9,10]},'BodyPaint.003':{front:[8]}};
export const supportsE36Bumpers=car=>car?.userData?.vehicleId==='bmw-e36';
function slotFor(mesh,part,index){
 const material=mesh.material.name,paint=paintParts[material];
 if(material==='BodyPaint'&&index===15)return 'spoiler';
 if(material==='BMWE36_brakelight'&&index<2)return 'spoiler';
 if(material==='BMWE36_lettering')return 'badges';
 if(material==='BMWE36_glass'&&[8,9].includes(index)||material==='BMWE36_chrom'&&index>=99&&index<=104||material==='BMWE36_black'&&[297,298].includes(index))return 'front';
 if(material==='BMWE36_glass'&&[5,11].includes(index)||material==='BMWE36_fara'||material==='BMWE36_headlight2'||material==='BMWE36_chrom'&&index>=13&&index<=26||material==='BMWE36_black'&&index>=42&&index<=61||material==='BMWE36_signal_L'&&index<2)return part.box.getCenter(new T.Vector3()).x<0?'leftLamp':'rightLamp';
 if(material==='BodyPaint.003'&&[0,4].includes(index))return index===0?'leftSkirt':'rightSkirt';
 if(paint)for(const slot of ['front','rear'])if(paint[slot]?.includes(index))return slot;
 if(material==='BMWE36_black.008'){
  const b=part.box;
  if(b.min.z>1.63&&b.min.y>.15&&b.max.y<.51)return 'front';
  if(b.max.z< -1.43&&b.min.y>.24&&b.max.y<.65)return 'rear';
 }
 if(material==='material'&&[7,8].includes(index))return 'front';
 return null;
}
function copyGeometry(source,indices,matrix){
 const vertices=[...new Set(indices)],lookup=new Map(vertices.map((v,i)=>[v,i])),g=new T.BufferGeometry();
 for(const [name,a] of Object.entries(source.attributes)){
  const values=new Float32Array(vertices.length*a.itemSize);
  for(let i=0;i<vertices.length;i++)for(let c=0;c<a.itemSize;c++)values[i*a.itemSize+c]=a.getComponent(vertices[i],c);
  g.setAttribute(name,new T.BufferAttribute(values,a.itemSize));
 }
 g.setIndex(indices.map(i=>lookup.get(i)));g.applyMatrix4(matrix);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function prepare(car){
 if(states.has(car))return states.get(car);car.updateWorldMatrix(true,true);
 const sources=[],slots=['front','rear','leftSkirt','rightSkirt','leftLamp','rightLamp','spoiler','badges'],bounds=Object.fromEntries(slots.map(k=>[k,new T.Box3()])),paintBounds=Object.fromEntries(slots.map(k=>[k,new T.Box3()])),inverse=car.matrixWorld.clone().invert();
 const authored=/^ScraplinePreparedVehicle_/;
 const meshes=[];car.traverse(o=>{if(authored.test(o.name)&&o.isMesh&&!Array.isArray(o.material)&&!o.userData.isLivery&&(paintParts[o.material?.name]||['BMWE36_black.008','material','BMWE36_black','BMWE36_chrom','BMWE36_fara','BMWE36_glass','BMWE36_headlight2','BMWE36_signal_L','BMWE36_brakelight','BMWE36_lettering'].includes(o.material?.name)))meshes.push(o);});
 for(const mesh of meshes){
  const parts=components(mesh,car);parts.forEach((p,i)=>{p.slot=slotFor(mesh,p,i);if(p.slot){bounds[p.slot].union(p.box);if(paintParts[mesh.material.name])paintBounds[p.slot].union(p.box);}});
  if(!parts.some(p=>p.slot))continue;
  sources.push({mesh,parts,original:mesh.geometry,masked:null,matrix:inverse.clone().multiply(mesh.matrixWorld)});
 }
 // Fail closed if the asset has changed: the two complete authored shells must
 // be present. A wrong component must never remove a connected fender or lamp.
 const paint=sources.find(s=>s.mesh.material.name==='BodyPaint');
 if(!paint||paint.parts[24]?.indices.length!==1644*3||paint.parts[23]?.indices.length!==1218*3||paintBounds.front.getSize(new T.Vector3()).x<1.6||paintBounds.rear.getSize(new T.Vector3()).x<1.6)return null;
 const root=new T.Group();root.name='VehicleReplacementBumpers';car.add(root);
 const s={root,sources,bounds,paintBounds,key:null};states.set(car,s);return s;
}
function clear(root){
 for(const part of [...root.children]){part.removeFromParent();part.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}
}
function sculpt(g,slot,style,lowerLip=false){
 if(!['sport','track','touring','circuit'].includes(style))return;
 const p=g.attributes.position,track=['track','circuit'].includes(style),replacement=['touring','circuit'].includes(style);
 // These masks leave the top body join and the rearward wheel-arch joins fixed.
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),side=1-T.MathUtils.smoothstep(Math.abs(x),slot==='front'?.70:.72,slot==='front'?.805:.825);
  if(slot==='front'&&lowerLip){
   const lower=1-T.MathUtils.smoothstep(y,.185,.204),face=T.MathUtils.smoothstep(z,1.69,2.0),f=lower*face;
   p.setXYZ(i,x*(1+(track?.018:.007)*f),y-(track?.012:.004)*f,z+(track?.055:.018)*f);
  }else if(replacement){
   const face=T.MathUtils.smoothstep(slot==='front'?z:-z,slot==='front'?1.70:1.53,2.0),lower=1-T.MathUtils.smoothstep(y,slot==='front'?.30:.32,slot==='front'?.45:.49),f=side*face*lower;
   const intake=slot==='front'?Math.max(0,1-Math.abs(Math.abs(x)-.30)/.19)*face*(1-T.MathUtils.smoothstep(y,.37,.45))*T.MathUtils.smoothstep(y,.20,.24):0;
   const channel=slot==='rear'&&track?(1-T.MathUtils.smoothstep(Math.abs(x),.40,.63))*(1-T.MathUtils.smoothstep(y,.28,.36))*.045:0;
   p.setXYZ(i,x+Math.sign(x)*(track?.125:.012)*intake,y-(track?.025:.002)*f+channel,z+(slot==='front'?1:-1)*(track?.070:.008)*f);
  }else if(slot==='rear'){
   const f=side*T.MathUtils.smoothstep(-z,1.53,2.0)*(1-T.MathUtils.smoothstep(y,.32,.49));
   p.setXYZ(i,x,y-(track?.008:.003)*f,z-(track?.018:.008)*f);
  }
 }
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
}
function addRearFins(part,s,style){
 // Raycast the actual deformed lower insert for each fin's mounting surface.
 // Basing this on a nearest vertex could select the hidden back face instead.
 const source=s.sources.find(s=>s.mesh.material.name==='BMWE36_black.008'),insert=source?.parts[49];if(!insert)return;
 const g=copyGeometry(source.original,insert.indices,source.matrix);sculpt(g,'rear',style);
 const material=new T.MeshBasicMaterial({side:T.DoubleSide}),mount=new T.Mesh(g,material);mount.updateMatrixWorld(true);
 for(const x of [-.44,-.18,.18,.44]){
  const y=insert.box.min.y+.025,ray=new T.Raycaster(new T.Vector3(x,y,-3),new T.Vector3(0,0,1)),hit=ray.intersectObject(mount)[0];if(!hit)continue;
  const z=hit.point.z+.008,shape=new T.Shape();shape.moveTo(z+.105,y+.008);shape.lineTo(z-.070,y+.008);shape.quadraticCurveTo(z-.09,y-.015,z-.07,y-.040);shape.lineTo(z+.075,y-.067);shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:.009,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:1,curveSegments:5});
  // Rotate (shape z, shape y, extrusion) into car coordinates, preserving winding.
  const a=geo.attributes.position;for(let i=0;i<a.count;i++){const zz=a.getX(i),yy=a.getY(i),xx=a.getZ(i);a.setXYZ(i,x-xx+.0045,yy,zz);}geo.computeVertexNormals();
  const fin=new T.Mesh(geo,new T.MeshStandardMaterial({name:'E36DiffuserCarbon',color:'#151a20',roughness:.5,metalness:.12}));fin.name='E36MountedDiffuserFin';fin.userData.mount=hit.point.toArray();part.add(fin);
 }
 g.dispose();material.dispose();
}
function addFittedSkirt(s,slot,style,paint){
 const part=new T.Group(),side=slot==='leftSkirt'?'Left':'Right';part.name=(style==='original'?'Factory':'Replacement')+'SideSkirt_'+side;part.userData={assembly:true,slot:'skirts',style,vehicleFit:'bmw-e36'};
 for(const source of s.sources){const pieces=source.parts.filter(p=>p.slot===slot);if(!pieces.length)continue;const box=s.bounds[slot];let g;
  if(style==='imported')g=copyGeometry(source.original,pieces.flatMap(p=>p.indices),source.matrix);
  else{
   // A narrow closed sill with a straight lower edge, fitted to the authored
   // skirt's ends/top join. The bulky imported skirt is completely removed.
   const inner=Math.min(Math.abs(box.min.x),Math.abs(box.max.x)),top=box.max.y+.003,outer=inner+(style==='original'?.038:.062),bottom=top-(style==='original'?.085:style==='track'?.115:.105),shape=new T.Shape();
   shape.moveTo(inner,top-.004);shape.lineTo(outer,top-.004);shape.quadraticCurveTo(outer+.004,top-.008,outer+.004,top-.018);shape.lineTo(inner+(style==='original'?.028:.043),bottom+.012);shape.lineTo(inner+(style==='original'?.032:style==='track'?.060:.045),bottom+.008);shape.lineTo(inner+(style==='original'?.032:style==='track'?.060:.045),bottom);shape.lineTo(inner,bottom);shape.closePath();
   g=new T.ExtrudeGeometry(shape,{depth:box.max.z-box.min.z,steps:12,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:1,curveSegments:5});g.translate(0,0,box.min.z);
  }
  g.computeBoundingBox();g.computeBoundingSphere();const mat=source.mesh.material.clone();mat.name=style==='track'?'E36SkirtCarbon':'BodyPaintE36FittedSkirt';mat.color.set(style==='track'?'#171c22':paint);if(style!=='imported')mat.map=null;const mesh=new T.Mesh(g,mat);mesh.name='E36FittedSkirt_'+side;if(style!=='imported'&&slot==='leftSkirt')mesh.scale.x=-1;mesh.userData.authoredBumperSource=source.mesh.name;part.add(mesh);
 }s.root.add(part);
}
export function applyE36Bumpers(car,setup={},paint='#dfded8'){
 if(!supportsE36Bumpers(car))return false;const s=prepare(car);if(!s)return false;
 const key=JSON.stringify([setup.front||'original',setup.rear||'original',setup.skirts||'original',setup.lamps||'original',setup.spoiler||'original',paint]);if(s.key===key)return true;s.key=key;
 clear(s.root);
 for(const source of s.sources){
  if(!source.masked){source.masked=source.original.clone();source.masked.setIndex(source.parts.filter(p=>!p.slot).flatMap(p=>p.indices));source.masked.clearGroups();source.masked.computeBoundingSphere();source.mesh.geometry=source.masked;}
  source.mesh.userData.replacedBodyBumperTriangles=source.parts.filter(p=>p.slot).reduce((n,p)=>n+p.indices.length/3,0);
 }
 for(const slot of ['front','rear','leftSkirt','rightSkirt']){
  if(slot.endsWith('Skirt')){addFittedSkirt(s,slot,setup.skirts||'original',paint);continue;}
  const style=setup[slot]||'original',replacement=style!=='original',part=new T.Group();
  part.name=(replacement?'Replacement':'Factory')+(slot==='front'?'Front':'Rear')+'Bumper';part.userData={slot,style,replacesFactory:replacement,vehicleFit:'bmw-e36',assembly:true,mountBounds:{min:s.paintBounds[slot].min.toArray(),max:s.paintBounds[slot].max.toArray()}};
  if(style==='original'){const source=s.sources.find(v=>v.mesh.material.name==='BodyPaint'),g=copyGeometry(source.original,source.parts.filter(p=>p.slot===slot).flatMap(p=>p.indices),source.matrix);standardBumper(part,slot,paint,g);g.dispose();s.root.add(part);continue;}
  for(const source of s.sources){
   const indices=source.parts.filter(p=>p.slot===slot).flatMap(p=>p.indices);if(!indices.length)continue;
   const geo=copyGeometry(source.original,indices,source.matrix),isPaint=!!paintParts[source.mesh.material.name],lowerLip=source.mesh.material.name==='BodyPaint.003';
   sculpt(geo,slot,style,lowerLip);
   const mat=source.mesh.material.clone();if(isPaint){mat.name='BodyPaintE36FittedBumper';mat.color.set(paint);}
   if(slot==='front'&&lowerLip&&!['original','imported'].includes(style)){mat.name='E36SplitterCarbon';mat.color.set('#171c22');mat.map=null;mat.roughness=.48;}
   const mesh=new T.Mesh(geo,mat);mesh.name='E36_'+slot+'_'+(isPaint?(lowerLip?'LowerLip':'Shell'):'Trim');mesh.castShadow=source.mesh.castShadow;mesh.receiveShadow=source.mesh.receiveShadow;mesh.userData.authoredBumperSource=source.mesh.name;part.add(mesh);
  }
  if(slot==='rear'&&['track','circuit'].includes(style))addRearFins(part,s,style);
  s.root.add(part);
 }
 for(const slot of ['leftLamp','rightLamp']){
  const style=setup.lamps||'original',part=new T.Group();part.name=(style==='imported'?'Imported':'Factory')+'Headlight_'+(slot==='leftLamp'?'Left':'Right');part.userData={slot:'lamps',style,assembly:true,vehicleFit:'bmw-e36'};
  const prepared={cover:[],corner:[],backing:[]};
  for(const source of s.sources){const pieces=source.parts.filter(p=>p.slot===slot);if(!pieces.length)continue;
   if(style==='imported'){const mesh=new T.Mesh(copyGeometry(source.original,pieces.flatMap(p=>p.indices),source.matrix),source.mesh.material.clone());mesh.name='E36ImportedHeadlampPart';part.add(mesh);}
   else if(['BMWE36_fara','BMWE36_signal_L','BMWE36_black'].includes(source.mesh.material.name)){
    const key=source.mesh.material.name==='BMWE36_fara'?'cover':source.mesh.material.name==='BMWE36_signal_L'?'corner':'backing';
    // Keep enclosure outlines, remove old ring/reflector internals.
    const selected=key==='backing'?pieces.filter(p=>[49,50,51,59,60,61].includes(source.parts.indexOf(p))):pieces;
    if(selected.length)prepared[key].push({g:copyGeometry(source.original,selected.flatMap(p=>p.indices),source.matrix)});
   }
  }
  if(style!=='imported')standardHeadlamp(part,slot==='leftLamp'?-1:1,paint,prepared,style);s.root.add(part);
 }
 if(setup.spoiler==='imported')for(const slot of ['spoiler','badges']){
  const part=new T.Group();part.name=slot==='spoiler'?'ImportedRearWing':'ImportedMBadging';part.userData={slot:'spoiler',style:'imported',assembly:slot==='spoiler',vehicleFit:'bmw-e36'};
  for(const source of s.sources){const indices=source.parts.filter(p=>p.slot===slot).flatMap(p=>p.indices);if(!indices.length)continue;const mat=source.mesh.material.clone();if(source.mesh.material.name==='BodyPaint')mat.color.set(paint);part.add(new T.Mesh(copyGeometry(source.original,indices,source.matrix),mat));}s.root.add(part);
 }
 return true;
}
export function restoreE36Bumpers(car,{dispose=false}={}){
 const s=states.get(car);if(!s)return;
 clear(s.root);for(const source of s.sources){if(source.mesh.geometry===source.masked)source.mesh.geometry=source.original;source.masked?.dispose();source.masked=null;source.mesh.userData.replacedBodyBumperTriangles=0;}
 s.key=null;if(dispose){s.root.removeFromParent();states.delete(car);}
}
