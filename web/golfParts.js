import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {bonnetStyle,interiorStyle} from './golfPartStyles.js';
const state=new WeakMap();
const golf=car=>car?.userData?.vehicleId==='golf-mk1'&&!!car.userData.preparedAsset;
const trimPattern=/seat|upholster|leather|fabric|interior|carpet|alcantara|cabin|salon|sitz|stoff|recaro/i;
const exclude=/glass|window|rubber|tire|tyre|exterior|bodypaint|alloy|wheel|brake|light|chrome|dashboard|instrument|steering|skin|driverhead/i;
const materials=o=>Array.isArray(o.material)?o.material:[o.material];
function initialize(car){
 if(!golf(car))return null;
 if(state.has(car))return state.get(car);
 const hood=car.getObjectByName('Bonnet');const hoodMeshes=[],trim=[];
 if(hood)hood.traverse(o=>{if(o.isMesh)hoodMeshes.push(o);});
 // Clone materials only for the affected meshes. Preserve authored maps and
 // original values independently of other body panels sharing a material.
 for(const o of hoodMeshes){
  const original=o.material;
  const copies=materials(o).map(m=>m.clone());o.material=Array.isArray(original)?copies:copies[0];
 }
 car.traverse(o=>{
  if(!o.isMesh||hoodMeshes.includes(o))return;
  const mats=materials(o),matched=m=>!!m?.color&&trimPattern.test((m.name||'')+' '+o.name)&&!exclude.test((m.name||'')+' '+o.name);
  if(!mats.some(matched))return;
  const copies=mats.map(m=>{if(!matched(m))return m;const c=m.clone();trim.push({mat:c,color:c.color.clone(),roughness:c.roughness,metalness:c.metalness});return c;});
  o.material=Array.isArray(o.material)?copies:copies[0];
 });
 let insert=null;
 if(!trim.length){
  car.updateWorldMatrix(true,true);
  const bounds=new THREE.Box3().setFromObject(car),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
  const scale=car.getWorldScale(new THREE.Vector3());
  insert=new THREE.Group();insert.name='GolfSportInterior';car.add(insert);insert.position.copy(car.worldToLocal(new THREE.Vector3(center.x,bounds.min.y,center.z)));insert.scale.set(1/scale.x,1/scale.y,1/scale.z);
  const upholstery=new THREE.MeshStandardMaterial({name:'GolfSportUpholstery',color:'#292b30',roughness:.78});
  const backing=new THREE.MeshStandardMaterial({name:'GolfSportSeatShell',color:'#15191f',roughness:.85});
  const add=(name,w,h,d,x,y,z,mat,angle=0)=>{const mesh=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,2,.025),mat);mesh.name=name;mesh.position.set(x,y,z);mesh.rotation.x=angle;insert.add(mesh);return mesh;};
  // Fitted compact hatchback cabin, inside the window line. Right/left front
  // buckets, centre console and rear bench. Keep the factory mesh underneath.
  for(const side of [-1,1]){const x=side*size.x*.215,z=size.z*.035;
   add('SportSeatBase',size.x*.24,.13,.43,x,.53,z,upholstery);
   add('SportSeatShell',size.x*.25,.53,.14,x,.80,z-.20,backing,-.12);
   add('SportSeatBack',size.x*.21,.47,.10,x,.81,z-.12,upholstery,-.12);
   add('SportHeadrest',.22,.18,.13,x,1.12,z-.20,upholstery,-.12);
   for(const b of [-1,1])add('SportSideBolster',.07,.36,.15,x+b*size.x*.091,.79,z-.07,backing,-.12);
  }
  add('SportRearBench',size.x*.70,.12,.36,0,.53,-size.z*.20,upholstery);
  add('SportRearBack',size.x*.70,.41,.14,0,.75,-size.z*.25,upholstery,-.10);
  add('SportConsole',.17,.18,.48,0,.57,0,backing);
  trim.push({mat:upholstery,color:upholstery.color.clone(),roughness:upholstery.roughness,metalness:upholstery.metalness});insert.visible=false;
 }
 const data={hood,hoodMeshes,insert,hoodMaterials:hoodMeshes.flatMap(materials).map(mat=>({mat,color:mat.color?.clone(),map:mat.map,roughness:mat.roughness,metalness:mat.metalness})),trim};
 state.set(car,data);return data;
}
export function partSupport(car){const s=initialize(car);return {bonnet:!!s?.hoodMeshes.length,interior:!!s?.trim.length};}
function clearAccessories(hood){const prev=hood.getObjectByName('GolfBonnetAccessories');if(prev){prev.removeFromParent();prev.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}}
function carbonMap(){
 const pixels=new Uint8Array(16*16*4);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const i=(y*16+x)*4;const woven=((Math.floor(x/4)+Math.floor(y/4))%2===0);const band=woven?x%4:y%4;const v=band===0?34:band===3?48:68;pixels.set([v,v,v,255],i);}
 const tex=new THREE.DataTexture(pixels,16,16);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(22,22);tex.colorSpace=THREE.SRGBColorSpace;tex.needsUpdate=true;return tex;
}
function accessories(s,style){
 const hood=s.hood;hood.updateWorldMatrix(true,true);
 const bounds=new THREE.Box3();for(const m of s.hoodMeshes)bounds.union(new THREE.Box3().setFromObject(m));
 if(bounds.isEmpty())return;
 const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
 // Sample the actual top surface so trim is placed on the original curved hood.
 const ray=new THREE.Raycaster();const group=new THREE.Group();group.name='GolfBonnetAccessories';hood.add(group);
 const inverse=hood.getWorldQuaternion(new THREE.Quaternion()).invert(),scale=hood.getWorldScale(new THREE.Vector3());
 const locate=(mesh,x,z,lift)=>{
  ray.set(new THREE.Vector3(x,bounds.max.y+.5,z),new THREE.Vector3(0,-1,0));
  const hits=ray.intersectObjects(s.hoodMeshes,false);const y=hits[0]?.point.y??center.y;
  mesh.position.copy(hood.worldToLocal(new THREE.Vector3(x,y+lift,z)));mesh.quaternion.copy(inverse);mesh.scale.set(1/scale.x,1/scale.y,1/scale.z);group.add(mesh);
 };
 const mat=()=>new THREE.MeshStandardMaterial({color:'#161b20',metalness:.25,roughness:.43});
 if(style==='vented'){
  for(const side of [-1,1]){
   const x=center.x+side*size.x*.24,z=center.z;
   const base=new THREE.Mesh(new RoundedBoxGeometry(size.x*.20,.024,size.z*.36,2,.009),mat());base.name='RaisedVentTrim';locate(base,x,z,.023);
   for(let i=0;i<4;i++){const slat=new THREE.Mesh(new RoundedBoxGeometry(size.x*.165,.020,.024,2,.006),new THREE.MeshStandardMaterial({color:'#424b52',roughness:.58}));slat.name='VentLouvre';locate(slat,x,z+(i-1.5)*size.z*.075,.042);}
  }
 }else if(style==='scoop'){
  const width=size.x*.36,length=size.z*.48,height=.10;
  // Raised tapered intake with dark grille on its forward (+Z) face.
  const shape=new THREE.Shape();shape.moveTo(-width/2,0);shape.lineTo(-width*.46,height*.65);shape.quadraticCurveTo(0,height*1.35,width*.46,height*.65);shape.lineTo(width/2,0);shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth:length,bevelEnabled:true,bevelSize:.009,bevelThickness:.008,bevelSegments:2,steps:1});g.translate(0,0,-length/2);
  const scoop=new THREE.Mesh(g,mat());scoop.name='RaisedBonnetScoop';locate(scoop,center.x,center.z,.018);
  const inlet=new THREE.Mesh(new RoundedBoxGeometry(width*.78,height*.5,.016,2,.007),new THREE.MeshStandardMaterial({color:'#040506',roughness:.95}));inlet.name='ScoopDarkIntake';locate(inlet,center.x,center.z+length/2+.01,.056);
 }
}
export function applyGolfParts(car,hoodId,trimId,paint='#dfded8'){
 const s=initialize(car);if(!s)return false;
 hoodId=bonnetStyle(hoodId);trimId=interiorStyle(trimId);
 if(s.hood){
  for(const {mat,color,map,roughness,metalness} of s.hoodMaterials){
   if(mat.map?.userData?.customCarbon&&mat.map!==map){mat.map.dispose();}
   mat.map=map;mat.roughness=roughness;mat.metalness=metalness;
   if(color&&mat.color)mat.color.copy(color);
   if(/bodypaint|body.paint|carpaint/i.test(mat.name||''))mat.color?.set(paint);
   if(hoodId==='carbon'&&mat.color&&/bodypaint|body.paint|carpaint/i.test(mat.name||'')){mat.map=carbonMap();mat.map.userData.customCarbon=true;mat.color.set('#b4b4b4');mat.roughness=.43;mat.metalness=.28;}
   mat.needsUpdate=true;
  }
  if(car.userData.bonnetStyle!==hoodId){clearAccessories(s.hood);if(['vented','scoop'].includes(hoodId))accessories(s,hoodId);}
 }
 if(s.insert)s.insert.visible=trimId!=='original';
 const palette={black:'#292b30',red:'#8d252d',tan:'#b98c60',blue:'#294b83'};
 for(const {mat,color,roughness,metalness} of s.trim){mat.color.copy(color);mat.roughness=roughness;mat.metalness=metalness;if(trimId!=='original'){mat.color.set(palette[trimId]);mat.roughness=.78;mat.metalness=0;}}
 car.userData.bonnetStyle=hoodId;car.userData.interiorStyle=trimId;return true;
}
