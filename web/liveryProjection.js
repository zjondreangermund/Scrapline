import * as T from 'three';
import {DecalGeometry} from 'three/addons/geometries/DecalGeometry.js';
import {PANELS} from './liverySchema.js';
export const supportsLivery=car=>!!car?.userData?.vehicleId&&!!car.userData.preparedAsset;
const fittedPanels=new WeakMap();
export function liveryPanel(car,panel){
 if(car.userData.vehicleId==='golf-mk1')return panel;let panels=fittedPanels.get(car);if(!panels){car.updateWorldMatrix(true,true);const inverse=car.matrixWorld.clone().invert(),bounds=new T.Box3();car.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||o.userData.isLivery||!/bodypaint|body.paint|carpaint/i.test((Array.isArray(o.material)?o.material:[o.material]).map(m=>m.name).join(' ')))return;o.geometry.computeBoundingBox();bounds.union(o.geometry.boundingBox.clone().applyMatrix4(inverse.clone().multiply(o.matrixWorld)));});if(bounds.isEmpty())return panel;const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());panels=new Map(PANELS.map(p=>[p.id,{...p,generic:true,center:[center.x+p.center[0]/1.64*size.x,bounds.min.y+p.center[1]/1.34*size.y,center.z+p.center[2]/4.15*size.z],size:[p.size[0]*(p.view==='left'||p.view==='right'?size.z/4.15:size.x/1.64),p.size[1]*(p.view.startsWith('top')?size.z/4.15:size.y/1.34),p.size[2]*Math.max(size.x/1.64,size.y/1.34)],rotation:p.rotation}]));fittedPanels.set(car,panels);}return panels.get(panel.id)||panel;
}
export function liveryTextureSize(panel,{edge=globalThis.navigator?.deviceMemory&&navigator.deviceMemory<=4?1024:2048}={}){return {width:Math.max(64,Math.round(edge*Math.min(1,panel.size[0]/panel.size[1]))),height:Math.max(64,Math.round(edge*Math.min(1,panel.size[1]/panel.size[0])))};}
export function paintable(mesh,panel){
 if(!mesh?.isMesh||mesh.userData?.isLivery)return false;
 if(panel.id==='bonnet'&&!panel.generic&&!/^Bonnet_.*BodyPaint/i.test(mesh.name))return false;
 const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];
 return mats.every(m=>/bodypaint|body.paint|carpaint/i.test(m?.name||'')||panel.id.includes('bumper')&&/Golf1001|Golf1kuzov/i.test(mesh.name));
}
export function panelFrame(car,panel){
 panel=liveryPanel(car,panel);car.updateWorldMatrix(true,true);const scale=car.getWorldScale(new T.Vector3()).x;
 const position=new T.Vector3(...panel.center).applyMatrix4(car.matrixWorld),q=car.getWorldQuaternion(new T.Quaternion()).multiply(new T.Quaternion().setFromEuler(new T.Euler(...panel.rotation))),orientation=new T.Euler().setFromQuaternion(q),size=new T.Vector3(...panel.size).multiplyScalar(scale);
 const matrix=new T.Matrix4().makeRotationFromQuaternion(q).setPosition(position);
 return {position,orientation,size,matrix,inverse:matrix.clone().invert(),normal:new T.Vector3(0,0,1).applyQuaternion(q)};
}
function meshes(car){const list=[];car.traverseVisible(o=>{if(o.isMesh&&!o.isSkinnedMesh&&!o.userData?.isLivery&&!/shadow/i.test(o.name)&&o.geometry?.attributes.normal)list.push(o);});return list;}
// Orthographic z-buffer of the ACTUAL model. Glass, lights, tyres and trim win
// depth tests as occluders, and therefore cut holes out of the paint mask.
export function surfaceMask(car,panel,resolution=256){
 panel=liveryPanel(car,panel);const f=panelFrame(car,panel),depth=new Float32Array(resolution*resolution).fill(-Infinity),alpha=new Uint8Array(resolution*resolution),point=new T.Vector3(),normal=new T.Vector3();
 for(const mesh of meshes(car)){
  const matrix=f.inverse.clone().multiply(mesh.matrixWorld),normalMatrix=new T.Matrix3().getNormalMatrix(matrix),pos=mesh.geometry.attributes.position,norm=mesh.geometry.attributes.normal,projected=new Float32Array(pos.count*4),allowed=paintable(mesh,panel);
  for(let i=0;i<pos.count;i++){point.fromBufferAttribute(pos,i).applyMatrix4(matrix);normal.fromBufferAttribute(norm,i).applyNormalMatrix(normalMatrix);projected.set([(point.x/f.size.x+.5)*resolution,(.5-point.y/f.size.y)*resolution,point.z/f.size.z,normal.z],i*4);}
  const index=mesh.geometry.index,count=index?index.count:pos.count;
  for(let i=0;i<count;i+=3){const a=(index?index.getX(i):i)*4,b=(index?index.getX(i+1):i+1)*4,c=(index?index.getX(i+2):i+2)*4;
   const facing=projected[a+3]+projected[b+3]+projected[c+3],twoSided=panel.generic&&(Array.isArray(mesh.material)?mesh.material:[mesh.material]).every(m=>m.side===T.DoubleSide);if((twoSided?Math.abs(facing):facing)<.15)continue;
   const ax=projected[a],ay=projected[a+1],bx=projected[b],by=projected[b+1],cx=projected[c],cy=projected[c+1];
   const minX=Math.max(0,Math.floor(Math.min(ax,bx,cx))),maxX=Math.min(resolution-1,Math.ceil(Math.max(ax,bx,cx))),minY=Math.max(0,Math.floor(Math.min(ay,by,cy))),maxY=Math.min(resolution-1,Math.ceil(Math.max(ay,by,cy))),den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
   if(Math.abs(den)<1e-7)continue;
   for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
    const u=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/den,v=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/den,w=1-u-v;if(u<0||v<0||w<0)continue;
    const z=u*projected[a+2]+v*projected[b+2]+w*projected[c+2];if(z<-.5||z>2)continue;const at=y*resolution+x;if(z<depth[at]-1e-5)continue;
    depth[at]=z;let paint=allowed&&z<=.5001;
    // Leave narrow authored door shut lines unpainted even on a continuous
    // exported body shell. Other holes come from actual geometry/occlusion.
    if(paint&&!panel.generic&&panel.id.endsWith('-side')){const longitudinal=panel.center[2]+(x/resolution-.5)*panel.size[0]*(panel.id.startsWith('left')?1:-1);if([-.68,.92].some(seam=>Math.abs(longitudinal-seam)<.018))paint=false;}
    alpha[at]=paint?255:0;
   }
  }
 }
 return {alpha,width:resolution,height:resolution};
}
export function projectedParts(car,panel){
 panel=liveryPanel(car,panel);const f=panelFrame(car,panel),parts=[];
 for(const mesh of meshes(car).filter(m=>paintable(m,panel))){
  const source=new DecalGeometry(mesh,f.position,f.orientation,f.size),p=source.attributes.position,n=source.attributes.normal,uv=source.attributes.uv,vertices=[],normals=[],coords=[];
  for(let i=0;i<p.count;i+=3){let facing=0;for(let j=0;j<3;j++)facing+=normalDot(n,i+j,f.normal);const twoSided=panel.generic&&(Array.isArray(mesh.material)?mesh.material:[mesh.material]).every(m=>m.side===T.DoubleSide);if((twoSided?Math.abs(facing):facing)<.15)continue;const sign=twoSided&&facing<0?-1:1;for(let j=0;j<3;j++){vertices.push(p.getX(i+j),p.getY(i+j),p.getZ(i+j));normals.push(sign*n.getX(i+j),sign*n.getY(i+j),sign*n.getZ(i+j));coords.push(uv.getX(i+j),uv.getY(i+j));}}
  source.dispose();if(!vertices.length)continue;
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(coords,2));geometry.applyMatrix4(mesh.matrixWorld.clone().invert());parts.push({parent:mesh,geometry});
 }
 return parts;
}
const normalDot=(n,i,v)=>n.getX(i)*v.x+n.getY(i)*v.y+n.getZ(i)*v.z;
export function panelCoordinates(car,panel,worldPoint){const f=panelFrame(car,panel),p=worldPoint.clone().applyMatrix4(f.inverse);return {x:Math.max(-.5,Math.min(.5,p.x/f.size.x)),y:Math.max(-.5,Math.min(.5,p.y/f.size.y))};}
const states=new WeakMap();
function stateFor(car){let s=states.get(car);if(!s){s={panels:new Map(),groups:new Map()};states.set(car,s);}return s;}
export function clearLivery(car,{geometry=false}={}){
 const state=states.get(car);if(!state)return;
 for(const group of state.groups.values()){group.meshes.forEach(o=>o.removeFromParent());group.material.dispose();group.texture.dispose();}state.groups.clear();
 if(geometry){for(const p of state.panels.values())p.parts.forEach(p=>p.geometry.dispose());state.panels.clear();states.delete(car);}
}
function panelData(car,panel,state){let data=state.panels.get(panel.id);if(data)return data;const mask=surfaceMask(car,panel),canvas=document.createElement('canvas');canvas.width=mask.width;canvas.height=mask.height;const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(mask.width,mask.height);for(let i=0;i<mask.alpha.length;i++){pixels.data[i*4]=pixels.data[i*4+1]=pixels.data[i*4+2]=255;pixels.data[i*4+3]=mask.alpha[i];}ctx.putImageData(pixels,0,0);data={mask:canvas,parts:projectedParts(car,panel)};state.panels.set(panel.id,data);return data;}
export function paintLivery(car,design,images){
 if(!supportsLivery(car))return;const state=stateFor(car),groups=new Map();
 let previousKey='',run=-1;for(const layer of design.layers){const base=[layer.panel,layer.finish,layer.blend].join(':');if(base!==previousKey){run++;previousKey=base;}const key=base+':'+run;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(layer);}
 for(const [key,group] of state.groups)if(!groups.has(key)){group.meshes.forEach(m=>m.removeFromParent());group.material.dispose();group.texture.dispose();state.groups.delete(key);}
 for(const [key,layers] of groups){const signature=JSON.stringify(layers);let group=state.groups.get(key);const sources=layers.map(l=>images.get(l.asset));if(group?.signature===signature&&sources.every((s,i)=>group.sources[i]===s&&group.revisions[i]===(s?.liveryRevision||0)))continue;
  const layer=layers[0],panel=PANELS.find(p=>p.id===layer.panel),data=panelData(car,panel,state);
  if(!group){const canvas=document.createElement('canvas');Object.assign(canvas,liveryTextureSize(panel));const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=true;texture.anisotropy=4;
   const material=new T.MeshPhysicalMaterial({name:'AirbrushFinish',map:texture,side:T.DoubleSide,forceSinglePass:true,transparent:true,alphaTest:.015,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,roughness:layer.finish==='matte'?.9:layer.finish==='satin'?.55:.3,metalness:.03,clearcoat:layer.finish==='gloss'?.65:layer.finish==='satin'?.18:0,clearcoatRoughness:.3,blending:layer.blend==='multiply'?T.MultiplyBlending:T.NormalBlending});
   const rendered=data.parts.map(p=>{const m=new T.Mesh(p.geometry,material);m.name='Airbrush_'+panel.id;m.userData.isLivery=true;m.renderOrder=2+Number(key.split(':').at(-1))*.001;p.parent.add(m);return m;});group={canvas,texture,material,meshes:rendered};state.groups.set(key,group);
  }
  const c=group.canvas.getContext('2d'),width=group.canvas.width,height=group.canvas.height;c.clearRect(0,0,width,height);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  for(const l of layers){const image=images.get(l.asset);if(!image)continue;c.save();c.translate((.5+l.x)*width,(.5-l.y)*height);c.rotate(l.rotation*Math.PI/180);c.scale(l.mirror?-1:1,1);c.globalAlpha=l.opacity;c.filter=l.softness?`blur(${l.softness*width/512}px)`:'none';const size=l.scale*width;c.drawImage(image,-size/2,-size/2,size,size);c.restore();}
  c.globalCompositeOperation='destination-in';c.drawImage(data.mask,0,0,width,height);c.globalCompositeOperation='source-over';group.texture.needsUpdate=true;group.signature=signature;group.sources=sources;group.revisions=sources.map(s=>s?.liveryRevision||0);
 }
}
export async function decodeAssets(design){const images=new Map();try{await Promise.all(Object.entries(design.assets).map(async([id,data])=>{const image=new Image();image.src=data;await image.decode();images.set(id,image);}));return images;}catch(error){throw Error('Could not decode artwork: '+error.message);}}
export async function applyLivery(car,design){if(car.userData.vehicleId!==design.vehicle)throw Error('Artwork belongs to a different vehicle.');const images=await decodeAssets(design);paintLivery(car,design,images);return images;}
