import * as T from 'three';
import {components} from './golfComponents.js';

const states=new WeakMap();
const rear=p=>p.box.max.z< -2&&p.box.min.y>.55&&p.box.max.y<.76;
function subset(source,indices,matrix){
 const vertices=[...new Set(indices)],lookup=new Map(vertices.map((v,i)=>[v,i])),g=new T.BufferGeometry();
 for(const [name,a]of Object.entries(source.attributes)){const values=new Float32Array(vertices.length*a.itemSize);for(let i=0;i<vertices.length;i++)for(let c=0;c<a.itemSize;c++)values[i*a.itemSize+c]=a.getComponent(vertices[i],c);g.setAttribute(name,new T.BufferAttribute(values,a.itemSize));}
 g.setIndex(indices.map(i=>lookup.get(i)));g.applyMatrix4(matrix);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function rearLensMap(style){
 // BMW's production E30 M3: inner white reversing strip, red stop/tail
 // section and full-height amber outer indicator, on the existing curved lens.
 // Reference: bmw-m.com/.../bmw-m3-e30-article-image-01.jpg
 const w=512,h=64,pixels=new Uint8Array(w*h*4),colors=['#d6d7c6','#9e1720','#dd860f'].map(c=>new T.Color(c).convertLinearToSRGB());
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/(w-1),c=colors[u<.14?0:u>.82?2:1],rib=(y%4===0?.83:1)*(x%6===0?.94:1),shade=style==='smoke'?.42:1,i=(y*w+x)*4;
  for(let k=0;k<3;k++)pixels[i+k]=Math.round([c.r,c.g,c.b][k]*255*rib*shade);pixels[i+3]=255;
 }
 const texture=new T.DataTexture(pixels,w,h,T.RGBAFormat);texture.colorSpace=T.SRGBColorSpace;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;texture.needsUpdate=true;return texture;
}
function e30(car,setup){
 let s=states.get(car);if(!s){
  car.updateWorldMatrix(true,true);const inverse=car.matrixWorld.clone().invert(),sources=[];
  car.traverse(mesh=>{if(mesh.isMesh&&['BMW_E30_M3_LENS','BMW_E30_M3_TAILLIGHT_REFLECTOR'].includes(mesh.material?.name)){const parts=components(mesh,car);sources.push({mesh,parts,original:mesh.geometry,matrix:inverse.clone().multiply(mesh.matrixWorld)});}});
  const lens=sources.find(s=>s.mesh.material.name==='BMW_E30_M3_LENS'),reflector=sources.find(s=>s.mesh.material.name==='BMW_E30_M3_TAILLIGHT_REFLECTOR');
  // Do not touch a changed asset, front lamps, bumpers or a connected panel.
  if(!lens||!reflector||lens.parts.filter(rear).length!==2||reflector.parts.filter(rear).length!==2||!lens.parts.filter(rear).every(p=>p.indices.length===442*3))return false;
  const root=new T.Group();root.name='BMWFactorySurfaceParts';car.add(root);s={sources,lens,root,key:null};states.set(car,s);
 }
 const style=['imported','red','smoke'].includes(setup.tails)?setup.tails:'original';if(s.key===style)return true;s.key=style;
 for(const part of [...s.root.children]){part.removeFromParent();part.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}});}
 for(const source of s.sources){
  if(style==='imported')source.mesh.geometry=source.original;
  else{if(!source.masked){source.masked=source.original.clone();source.masked.setIndex(source.parts.filter(p=>!rear(p)).flatMap(p=>p.indices));source.masked.clearGroups();source.masked.computeBoundingSphere();}source.mesh.geometry=source.masked;}
 }
 if(style==='imported')return true;
 for(const p of s.lens.parts.filter(rear)){
  const group=new T.Group(),side=p.box.getCenter(new T.Vector3()).x<0?'Left':'Right';group.name='FactoryTailLight_'+side;group.userData={assembly:true,slot:'tails',style,vehicleFit:'bmw-m3-e30'};
  const g=subset(s.lens.original,p.indices,s.lens.matrix),position=g.attributes.position,uv=g.attributes.uv||new T.BufferAttribute(new Float32Array(position.count*2),2),width=p.box.max.x-p.box.min.x;
  for(let i=0;i<position.count;i++)uv.setXY(i,(Math.abs(position.getX(i))-Math.min(Math.abs(p.box.min.x),Math.abs(p.box.max.x)))/width,(position.getY(i)-p.box.min.y)/(p.box.max.y-p.box.min.y));g.setAttribute('uv',uv);
  const mat=new T.MeshPhysicalMaterial({name:'E30FactoryTailLightLens',color:style==='red'?'#bb3038':'#ffffff',map:rearLensMap(style),roughness:.25,metalness:.04,clearcoat:.65,clearcoatRoughness:.18});
  const mesh=new T.Mesh(g,mat);mesh.name='E30ConformedRearLens';group.add(mesh);s.root.add(group);
 }
 return true;
}
function e92(car,setup,paint){
 let s=states.get(car);if(!s){const sources=[];let body;car.traverse(o=>{if(!o.isMesh)return;if(o.material?.name==='BodyPaint')body=o.material;if(['Bonnet_e92_paint001','ScraplinePreparedVehicle_e92_paint001'].includes(o.name))sources.push({mesh:o,original:o.material});});if(!body||sources.length!==2)return false;
  for(const source of sources){source.replacement=body.clone();source.replacement.name='BodyPaintBMWFactorySubpanels';source.replacement.vertexColors=false;}s={sources,body,vertexColors:body.vertexColors};states.set(car,s);
 }
 const imported=setup.mouldings==='paint';s.body.vertexColors=imported?s.vertexColors:false;s.body.needsUpdate=true;
 for(const source of s.sources){source.replacement.color.set(paint);source.mesh.material=imported?source.original:source.replacement;}
 return true;
}
export function applyBMWFactorySurfaces(car,setup={},paint='#dfded8'){
 if(car?.userData.vehicleId==='bmw-m3-e30')return e30(car,setup);
 if(car?.userData.vehicleId==='bmw-m3-e92')return e92(car,setup,paint);
 return false;
}
export function restoreBMWFactorySurfaces(car){
 const s=states.get(car);if(!s)return;
 if(s.root){e30(car,{tails:'imported'});for(const source of s.sources)source.masked?.dispose();s.root.removeFromParent();}
 else{for(const source of s.sources){source.mesh.material=source.original;source.replacement.dispose();}s.body.vertexColors=s.vertexColors;s.body.needsUpdate=true;}
 states.delete(car);
}
