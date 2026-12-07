import {e36Spoiler} from './e36Accessories.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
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
 // Nine semi-transparent export sheets protrude through the side panels and
 // old fog area. They are neither body panels nor physical mounting hardware.
 if(material==='material'&&part.indices.length===[252,4,2,2,265,2,267,265,2][index]*3)return 'artifacts';
 if(material==='BodyPaint'&&index===15)return 'spoiler';
 if(material==='BMWE36_brakelight'&&index<2)return 'spoiler';
 if(material==='BMWE36_lettering')return 'badges';
 if(material==='BMWE36_signal_L.003'||material==='E36_lights.001')return part.box.getCenter(new T.Vector3()).x<0?'leftTail':'rightTail';
 if(material==='BMWE36_glass'&&[8,9].includes(index)||material==='BMWE36_chrom'&&index>=99&&index<=104||material==='BMWE36_black'&&[297,298].includes(index))return 'front';
 if(material==='BMWE36_glass'&&[5,11].includes(index)||material==='BMWE36_fara'||material==='BMWE36_headlight2'||material==='BMWE36_chrom'&&index>=13&&index<=26||material==='BMWE36_black'&&index>=42&&index<=61||material==='BMWE36_signal_L'&&index<2)return part.box.getCenter(new T.Vector3()).x<0?'leftLamp':'rightLamp';
 if(material==='BodyPaint.003'&&index<8)return index<4?'leftSkirt':'rightSkirt';
 if(material==='BodyPaint.002'&&index>=3&&index<=8)return 'mouldings';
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
 const sources=[],slots=['front','rear','leftSkirt','rightSkirt','leftLamp','rightLamp','spoiler','badges','mouldings','leftTail','rightTail','artifacts'],bounds=Object.fromEntries(slots.map(k=>[k,new T.Box3()])),paintBounds=Object.fromEntries(slots.map(k=>[k,new T.Box3()])),inverse=car.matrixWorld.clone().invert();
 const authored=/^ScraplinePreparedVehicle_/;
 const meshes=[];car.traverse(o=>{if(authored.test(o.name)&&o.isMesh&&!Array.isArray(o.material)&&!o.userData.isLivery&&(paintParts[o.material?.name]||['BMWE36_black.008','material','BMWE36_black','BMWE36_chrom','BMWE36_fara','BMWE36_glass','BMWE36_headlight2','BMWE36_signal_L','BMWE36_brakelight','BMWE36_lettering','BMWE36_carpet_tex','BMWE36_signal_L.003','E36_lights.001'].includes(o.material?.name)))meshes.push(o);});
 for(const mesh of meshes){
  const parts=components(mesh,car);parts.forEach((p,i)=>{p.slot=slotFor(mesh,p,i);if(p.slot){bounds[p.slot].union(p.box);if(paintParts[mesh.material.name])paintBounds[p.slot].union(p.box);}});
  if(!parts.some(p=>p.slot)&&mesh.material.name!=='BMWE36_carpet_tex')continue;
  sources.push({mesh,parts,original:mesh.geometry,masked:null,originalGlass:mesh.material.name==='BMWE36_glass'?{color:mesh.material.color.clone(),opacity:mesh.material.opacity,transparent:mesh.material.transparent,depthWrite:mesh.material.depthWrite,roughness:mesh.material.roughness,map:mesh.material.map}:null,matrix:inverse.clone().multiply(mesh.matrixWorld)});
 }
 // Fail closed if the asset has changed: the two complete authored shells must
 // be present. A wrong component must never remove a connected fender or lamp.
 const paint=sources.find(s=>s.mesh.material.name==='BodyPaint');
 if(!paint||paint.parts[24]?.indices.length!==1644*3||paint.parts[23]?.indices.length!==1218*3||paintBounds.front.getSize(new T.Vector3()).x<1.6||paintBounds.rear.getSize(new T.Vector3()).x<1.6)return null;
 const root=new T.Group();root.name='VehicleReplacementBumpers';car.add(root);
 const s={root,sources,bounds,paintBounds,key:null};states.set(car,s);return s;
}
// The boot liner in the uploaded asset crosses the painted deck beside the
// former wing feet. Move only those lining vertices inside the real deck;
// keep the outer metal, its panel seams, UVs and the rest of the cabin intact.
function tuckBootLining(source,s){
 const body=s.sources.find(v=>v.mesh.material.name==='BodyPaint');if(!body||source.mesh.material.name!=='BMWE36_carpet_tex'||body.parts[14]?.indices.length!==659*3||![4,6].every(i=>source.parts[i]?.indices.length===18&&source.parts[i].box.min.y>.92&&source.parts[i].box.max.y<1.0&&source.parts[i].box.max.z< -1.7))return;
 const deck=copyGeometry(body.original,body.parts[14].indices,body.matrix),material=new T.MeshBasicMaterial({side:T.DoubleSide}),surface=new T.Mesh(deck,material);surface.updateMatrixWorld(true);
 const g=source.masked,p=g.attributes.position,originalNormals=Float32Array.from({length:g.attributes.normal.count*3},(_,i)=>g.attributes.normal.getComponent(Math.floor(i/3),i%3)),inverse=source.matrix.clone().invert(),ray=new T.Raycaster(),v=new T.Vector3(),touched=new Set();let moved=0;
 const vertices=new Set([4,6].flatMap(i=>source.parts[i]?.indices||[]));
 for(const i of vertices){v.fromBufferAttribute(p,i).applyMatrix4(source.matrix);if(Math.abs(v.x)>.57||v.z< -2.04||v.z> -1.71)continue;ray.set(new T.Vector3(v.x,1.5,v.z),new T.Vector3(0,-1,0));const hit=ray.intersectObject(surface)[0];if(!hit||v.y>hit.point.y+.03||v.y<=hit.point.y-.012)continue;v.y=hit.point.y-.012;v.applyMatrix4(inverse);p.setXYZ(i,v.x,v.y,v.z);moved++;}
 if(moved){for(const i of vertices)touched.add(i);g.computeVertexNormals();const n=g.attributes.normal;for(let i=0;i<n.count;i++)if(!touched.has(i))for(let k=0;k<3;k++)n.setComponent(i,k,originalNormals[i*3+k]);g.computeBoundingBox();g.computeBoundingSphere();}
 source.mesh.userData.factorySurfaceCorrections=moved;deck.dispose();material.dispose();
}
// Two low vertices in each inner front wheel-well form an exposed white spike.
// Tuck just that underbody tip into the rocker, preserving the fender and arch.
function tuckWheelWellTips(source){
 const body=source.mesh.material.name==='BodyPaint',liner=source.mesh.material.name==='BMWE36_black.008';
 if(body&&![30,31].every(i=>source.parts[i]?.indices.length===216*3)||liner&&source.parts[159]?.indices.length!==1010*3||!body&&!liner)return;
 const g=source.masked,p=g.attributes.position,inv=source.matrix.clone().invert(),v=new T.Vector3(),ids=new Set((body?[30,31]:[159]).flatMap(i=>source.parts[i].indices)),moved=new Set(),normals=g.attributes.normal.array.slice();
 for(const i of ids){v.fromBufferAttribute(p,i).applyMatrix4(source.matrix);if(v.y>=.255||Math.abs(v.x)<.70||v.z<.63||v.z>.9)continue;v.y=.285;v.x=Math.sign(v.x)*Math.min(Math.abs(v.x),body?.755:.740);v.applyMatrix4(inv);p.setXYZ(i,v.x,v.y,v.z);moved.add(i);}
 if(moved.size){g.computeVertexNormals();const n=g.attributes.normal;for(let i=0;i<n.count;i++)if(!moved.has(i))for(let k=0;k<3;k++)n.setComponent(i,k,normals[i*3+k]);}
 source.mesh.userData.factoryWheelWellTips=moved.size;g.computeBoundingBox();g.computeBoundingSphere();
}
function mergeTailDetail(part){const groups=new Map();for(const m of part.children){const a=m.material,key=[m.name,a.name,a.color.getHexString(),a.opacity,a.map?.uuid].join('|');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(m);}for(const group of groups.values()){if(group.length<2)continue;const geometry=mergeGeometries(group.map(m=>m.geometry));if(!geometry)continue;const first=group[0];first.geometry.dispose();first.geometry=geometry;for(const m of group.slice(1)){m.removeFromParent();m.geometry.dispose();m.material.dispose();}}}
function sourceMaterial(source){const m=source.mesh.material.clone();if(source.originalGlass){const o=source.originalGlass;m.color.copy(o.color);for(const k of ['opacity','transparent','depthWrite','roughness','map'])m[k]=o[k];}return m;}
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
   if(['e36-sculpt','e36-blade'].includes(style)){const blade=style==='e36-blade';shape.moveTo(inner,top-.004);shape.lineTo(inner+.024,top-.004);shape.quadraticCurveTo(inner+.043,top-.035,inner+.030,bottom+.024);if(blade){shape.lineTo(inner+.069,bottom+.018);shape.lineTo(inner+.069,bottom+.007);}else shape.quadraticCurveTo(inner+.070,bottom+.037,inner+.061,bottom+.010);shape.quadraticCurveTo(inner+.035,bottom-.002,inner,bottom+.003);shape.closePath();}else{shape.moveTo(inner,top-.004);shape.lineTo(outer,top-.004);shape.quadraticCurveTo(outer+.004,top-.008,outer+.004,top-.018);shape.lineTo(inner+(style==='original'?.028:.043),bottom+.012);shape.lineTo(inner+(style==='original'?.032:style==='track'?.060:.045),bottom+.008);shape.lineTo(inner+(style==='original'?.032:style==='track'?.060:.045),bottom);shape.lineTo(inner,bottom);shape.closePath();}
   g=new T.ExtrudeGeometry(shape,{depth:box.max.z-box.min.z,steps:40,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:1,curveSegments:5});g.translate(0,0,box.min.z);
   // Roll the ends back into the existing rocker/arch instead of leaving a
   // square step below it. Transform normals with the same smooth taper.
   const p=g.attributes.position,n=g.attributes.normal,f=z=>.5+.5*T.MathUtils.smoothstep(Math.min(z-box.min.z,box.max.z-z),0,.12),v=new T.Vector3();
   for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=f(z),d=(f(z+.0005)-f(z-.0005))/.001;v.fromBufferAttribute(n,i);v.set(v.x/a,v.y/a,v.z-d/a*((x-inner)*v.x+(y-top)*v.y)).normalize();n.setXYZ(i,v.x,v.y,v.z);p.setXYZ(i,inner+(x-inner)*a,top+(y-top)*a,z);}
  }
  g.computeBoundingBox();g.computeBoundingSphere();const mat=sourceMaterial(source);mat.name=['track','e36-blade'].includes(style)?'E36SkirtCarbon':'BodyPaintE36FittedSkirt';mat.color.set(['track','e36-blade'].includes(style)?'#171c22':paint);if(style!=='imported')mat.map=null;const mesh=new T.Mesh(g,mat);mesh.name='E36FittedSkirt_'+side;if(style!=='imported'&&slot==='leftSkirt')mesh.scale.x=-1;mesh.userData.authoredBumperSource=source.mesh.name;part.add(mesh);
 }s.root.add(part);
}
export function applyE36Bumpers(car,setup={},paint='#dfded8'){
 if(!supportsE36Bumpers(car))return false;const s=prepare(car);if(!s)return false;
 const key=JSON.stringify([setup.front||'original',setup.rear||'original',setup.skirts||'original',setup.lamps||'original',setup.spoiler||'original',setup.mouldings||'original',setup.tails||'original',setup.tint||'original',paint]);if(s.key===key)return true;s.key=key;
 clear(s.root);
 for(const source of s.sources){
  if(!source.masked){source.masked=source.original.clone();source.masked.setIndex(source.parts.filter(p=>!p.slot).flatMap(p=>p.indices));source.masked.clearGroups();source.masked.computeBoundingSphere();tuckBootLining(source,s);tuckWheelWellTips(source);source.mesh.geometry=source.masked;}
  source.mesh.userData.replacedBodyBumperTriangles=source.parts.filter(p=>p.slot).reduce((n,p)=>n+p.indices.length/3,0);
 }
 for(const slot of ['front','rear','leftSkirt','rightSkirt']){
  if(slot.endsWith('Skirt')){addFittedSkirt(s,slot,setup.skirts||'original',paint);continue;}
  const style=setup[slot]||'original',replacement=style!=='original',part=new T.Group();
  part.name=(replacement?'Replacement':'Factory')+(slot==='front'?'Front':'Rear')+'Bumper';part.userData={slot,style,replacesFactory:replacement,vehicleFit:'bmw-e36',assembly:true,mountBounds:{min:s.paintBounds[slot].min.toArray(),max:s.paintBounds[slot].max.toArray()}};
  if(['original','e36-aero','e36-mesh'].includes(style)){const source=s.sources.find(v=>v.mesh.material.name==='BodyPaint'),g=copyGeometry(source.original,source.parts.filter(p=>p.slot===slot).flatMap(p=>p.indices),source.matrix);standardBumper(part,slot,paint,g,style);g.dispose();s.root.add(part);continue;}
  for(const source of s.sources){
   const indices=source.parts.filter(p=>p.slot===slot).flatMap(p=>p.indices);if(!indices.length)continue;
   const geo=copyGeometry(source.original,indices,source.matrix),isPaint=!!paintParts[source.mesh.material.name],lowerLip=source.mesh.material.name==='BodyPaint.003';
   sculpt(geo,slot,style,lowerLip);
   const mat=sourceMaterial(source);if(isPaint){mat.name='BodyPaintE36FittedBumper';mat.color.set(paint);}
   if(slot==='front'&&lowerLip&&!['original','imported'].includes(style)){mat.name='E36SplitterCarbon';mat.color.set('#171c22');mat.map=null;mat.roughness=.48;}
   const mesh=new T.Mesh(geo,mat);mesh.name='E36_'+slot+'_'+(isPaint?(lowerLip?'LowerLip':'Shell'):'Trim');mesh.castShadow=source.mesh.castShadow;mesh.receiveShadow=source.mesh.receiveShadow;mesh.userData.authoredBumperSource=source.mesh.name;part.add(mesh);
  }
  if(slot==='rear'&&['track','circuit'].includes(style))addRearFins(part,s,style);
  s.root.add(part);
 }
 for(const slot of ['leftLamp','rightLamp']){
  const style=setup.lamps||'original',part=new T.Group();part.name=(style==='imported'?'Imported':style==='original'?'Factory':'Replacement')+'Headlight_'+(slot==='leftLamp'?'Left':'Right');part.userData={slot:'lamps',style,assembly:true,vehicleFit:'bmw-e36'};
  const prepared={cover:[],corner:[],backing:[]};
  for(const source of s.sources){const pieces=source.parts.filter(p=>p.slot===slot);if(!pieces.length)continue;
   if(style==='imported'){const mesh=new T.Mesh(copyGeometry(source.original,pieces.flatMap(p=>p.indices),source.matrix),sourceMaterial(source));mesh.name='E36ImportedHeadlampPart';part.add(mesh);}
   else if(['BMWE36_fara','BMWE36_signal_L','BMWE36_black'].includes(source.mesh.material.name)){
    const key=source.mesh.material.name==='BMWE36_fara'?'cover':source.mesh.material.name==='BMWE36_signal_L'?'corner':'backing';
    // Keep enclosure outlines, remove old ring/reflector internals.
    const selected=key==='backing'?pieces.filter(p=>[49,50,51,59,60,61].includes(source.parts.indexOf(p))):pieces;
    if(selected.length)prepared[key].push({g:copyGeometry(source.original,selected.flatMap(p=>p.indices),source.matrix)});
   }
  }
  if(style!=='imported')standardHeadlamp(part,slot==='leftLamp'?-1:1,paint,prepared,style);s.root.add(part);
 }
 const glass=s.sources.find(v=>v.originalGlass);if(glass){const m=glass.mesh.material,finish=setup.tint||'original',o=glass.originalGlass;if(finish==='imported'){m.color.copy(o.color);for(const k of ['opacity','transparent','depthWrite','roughness','map'])m[k]=o[k];}else{m.color.set({original:'#c9d8d0',light:'#91a4ac',medium:'#697c88',dark:'#303c49'}[finish]||'#c9d8d0');m.opacity={original:.20,light:.36,medium:.53,dark:.72}[finish]??.20;m.transparent=true;m.depthWrite=false;m.roughness=.12;m.map=null;}m.needsUpdate=true;}
 for(const slot of ['leftTail','rightTail']){
  const style=setup.tails||'original',part=new T.Group();part.name=(style==='imported'?'Imported':style==='original'?'Factory':'Replacement')+'TailLight_'+(slot==='leftTail'?'Left':'Right');part.userData={slot:'tails',style,assembly:true,vehicleFit:'bmw-e36',factoryGeometry:style==='original'};
  for(const source of s.sources)for(const piece of source.parts.filter(p=>p.slot===slot)){
   const g=copyGeometry(source.original,piece.indices,source.matrix),mat=sourceMaterial(source),i=source.parts.indexOf(piece);let name='E36ImportedTailLamp';
   if(style!=='imported'){mat.map=null;mat.roughness=.23;mat.metalness=.07;if(source.mesh.material.name==='BMWE36_signal_L.003'){mat.color.set(['smoke','e36-dark'].includes(style)?'#535b60':'#cfd8d7');mat.opacity=['smoke','e36-dark'].includes(style)?.42:style==='e36-clear'?.08:.16;mat.transparent=true;mat.depthWrite=false;name='E36StandardRearLampGlass';}else{const reverse=[2,3,9,10].includes(i),amber=[6,13].includes(i)&&style!=='red';mat.color.set(style==='e36-clear'?(reverse||amber?'#dce4e2':'#bd6b72'):reverse?'#dce0d9':amber?'#df760e':style==='e36-dark'?'#521511':'#981a13');name=reverse?'E36StandardReverseLens':amber?'E36StandardRearIndicator':'E36StandardTailLightStop';}}
   const mesh=new T.Mesh(g,mat);mesh.name=name;part.add(mesh);
  }mergeTailDetail(part);s.root.add(part);
 }
 const mouldings=new T.Group();mouldings.name='E36SideMouldings';mouldings.userData={slot:'mouldings',style:setup.mouldings||'original'};for(const source of s.sources){const indices=source.parts.filter(p=>p.slot==='mouldings').flatMap(p=>p.indices);if(!indices.length)continue;const mat=sourceMaterial(source);mat.name='E36SideMouldingFinish';mat.map=null;mat.color.set(setup.mouldings==='paint'?paint:'#222529');mat.roughness=setup.mouldings==='paint'?.34:.76;mat.metalness=setup.mouldings==='paint'?.15:.02;mouldings.add(new T.Mesh(copyGeometry(source.original,indices,source.matrix),mat));}s.root.add(mouldings);
 if(['e36-lip','e36-ducktail','e36-club','e36-gt'].includes(setup.spoiler)){const source=s.sources.find(v=>v.mesh.material.name==='BodyPaint'),deck=copyGeometry(source.original,source.parts[14].indices,source.matrix);e36Spoiler(s.root,setup.spoiler,deck);deck.dispose();}
 if(setup.spoiler==='imported')for(const slot of ['spoiler','badges']){
  const part=new T.Group();part.name=slot==='spoiler'?'ImportedRearWing':'ImportedMBadging';part.userData={slot:'spoiler',style:'imported',assembly:slot==='spoiler',vehicleFit:'bmw-e36'};
  for(const source of s.sources){const indices=source.parts.filter(p=>p.slot===slot).flatMap(p=>p.indices);if(!indices.length)continue;const mat=sourceMaterial(source);if(source.mesh.material.name==='BodyPaint')mat.color.set(paint);part.add(new T.Mesh(copyGeometry(source.original,indices,source.matrix),mat));}s.root.add(part);
 }
 return true;
}
export function restoreE36Bumpers(car,{dispose=false}={}){
 const s=states.get(car);if(!s)return;
 clear(s.root);for(const source of s.sources){if(source.mesh.geometry===source.masked)source.mesh.geometry=source.original;source.masked?.dispose();source.masked=null;if(source.originalGlass){const m=source.mesh.material,o=source.originalGlass;m.color.copy(o.color);for(const k of ['opacity','transparent','depthWrite','roughness','map'])m[k]=o[k];m.needsUpdate=true;}source.mesh.userData.replacedBodyBumperTriangles=0;source.mesh.userData.factorySurfaceCorrections=0;source.mesh.userData.factoryWheelWellTips=0;}
 s.key=null;if(dispose){s.root.removeFromParent();states.delete(car);}
}
