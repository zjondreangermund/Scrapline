import {applyBodyKit,skirtGeometry,lipGeometry} from './bodyKit.js';
import {aerofoilGeometry} from './bodyPanelMeshes.js';
import {prepareEngineBay} from './engineModels.js';
import {isRacerResource} from './racerResources.js';
import {applyReplacementBumpers} from './bumperSlots.js';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {groundVehicle} from './carDetails.js';
import {modularSetup} from './modularStyles.js';
import {components} from './golfComponents.js';
const cache=new WeakMap();
export const supportsModular=car=>car?.userData?.vehicleId==='golf-mk1'&&!!car.userData.preparedAsset;
const material=(name,color,roughness=.4,metalness=.15)=>new THREE.MeshStandardMaterial({name,color,roughness,metalness});
function init(car){
 if(!supportsModular(car))return null;
 if(cache.has(car))return cache.get(car);
 car.updateWorldMatrix(true,true);
 const b=new THREE.Box3().setFromObject(car),center=b.getCenter(new THREE.Vector3()),size=b.getSize(new THREE.Vector3());
 const origin=car.worldToLocal(new THREE.Vector3(center.x,b.min.y,center.z));
 const root=new THREE.Group();root.name='GolfModularParts';root.position.copy(origin);root.scale.setScalar(1/car.getWorldScale(new THREE.Vector3()).x);car.add(root);
 const rig=car.getObjectByName('ScraplineWheelRig');
 // Brakes must follow the suspension, but calipers must never spin.
 if(rig){const calipers=[];car.traverse(o=>{if(o.isMesh&&!isRacerResource(o)&&/caliper|^GolfMk1BlackSnow_chassis18$/i.test(o.name))calipers.push(o);});for(const o of calipers)rig.attach(o);}
 const affected=[],roof=[];
 car.traverse(o=>{
  if(!o.isMesh||isRacerResource(o))return;const mats=Array.isArray(o.material)?o.material:[o.material];
  if(mats.some(m=>/^BodyPaint$/i.test(m?.name||''))&&!o.name.startsWith('Bonnet'))roof.push(o);
  const changed=mats.map(m=>{
   const n=m?.name||'';let key=null;
   if(/^Golf1_glass$/i.test(n))key='tint';
   else if(/^Golf1(?:headlight|lightglass3)$/i.test(n))key='lamps';
   else if(/^Golf1lightglass$/i.test(n))key='tails';
   else if(/^mirror$/i.test(n))key='mirrors';
   if(!key||!m.color)return m;
   const c=m.clone();affected.push({key,mat:c,color:c.color.clone(),opacity:c.opacity,transparent:c.transparent,depthWrite:c.depthWrite,roughness:c.roughness,map:c.map});return c;
  });o.material=Array.isArray(o.material)?changed:changed[0];
 });
 // The imported model combines the spoiler and exhaust into the etk800 atlas.
 // Identify only the disconnected authored islands by their measured bounds.
 car.updateWorldMatrix(true,true);const atlas=car.getObjectByName('GolfMk1BlackSnow_etk800');
 let originalParts=null;
 if(atlas?.isMesh&&!Array.isArray(atlas.material)){
  const islands=components(atlas,root),unit=size.z/4.15;
  const spoiler=islands.filter(c=>{const a=c.box.min,b=c.box.max;return a.y>1.22*unit&&b.y<1.43*unit&&a.z> -1.65*unit&&b.z< -1.27*unit&&b.x-a.x>.85*unit&&b.y-a.y<.18*unit;});
  const outlet=islands.filter(c=>{const a=c.box.min,b=c.box.max;return a.x>.30*unit&&b.x<.64*unit&&a.y>.10*unit&&b.y<.27*unit&&a.z< -1.85*unit&&b.z> -1.72*unit&&b.z< -1.45*unit&&b.x-a.x>.12*unit;});
  const outletBox=new THREE.Box3();for(const c of outlet)outletBox.union(c.box);
  originalParts={atlas,islands,spoiler,outlet,outletBox,geometry:atlas.geometry,mask:null};
 }
 const s={root,rig,baseY:rig?.position.y||0,center,size,roof,affected,originalParts,previous:null};
 cache.set(car,s);return s;
}
function clear(root){for(const child of [...root.children]){child.removeFromParent();child.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}}
function toggleAuthored(s,setup){
 const p=s.originalParts;if(!p)return;
 const remove=new Set();
 if(setup.spoiler!=='imported')for(const c of p.spoiler)remove.add(c);
 if(setup.exhaust!=='original'&&!p.outletBox.isEmpty())for(const c of p.outlet)remove.add(c);
 const mask=[...remove].map(c=>p.islands.indexOf(c)).sort((a,b)=>a-b).join(',');
 if(mask===p.mask)return;
 const old=p.atlas.geometry;
 if(!remove.size)p.atlas.geometry=p.geometry;
 else{const g=p.geometry.clone();g.setIndex(p.islands.filter(c=>!remove.has(c)).flatMap(c=>c.indices));g.clearGroups();g.computeBoundingSphere();p.atlas.geometry=g;}
 if(old!==p.geometry)old.dispose();
 p.mask=mask;
 p.atlas.userData.removedSpoilerTriangles=[...remove].filter(c=>p.spoiler.includes(c)).reduce((n,c)=>n+c.indices.length/3,0);
 p.atlas.userData.removedExhaustTriangles=[...remove].filter(c=>p.outlet.includes(c)).reduce((n,c)=>n+c.indices.length/3,0);
}
function build(s,setup,car,paint){
 clear(s.root);
 const root=s.root,scale=s.size.z/4.15,w=s.size.x,front=s.size.z*.5-.08,rear=-s.size.z*.5+.08;
 const black=()=>material('ModularTrim','#171a20',.50,.08);
 const colour=()=>material('ModularBody',paint,.37,.16);
 const add=(name,geo,mat,x,y,z)=>{const mesh=new THREE.Mesh(geo,mat);mesh.name=name;mesh.position.set(x,y,z);root.add(mesh);return mesh;};
 const box=(name,x,y,z,a,b,c,mat)=>add(name,new RoundedBoxGeometry(a,b,c,2,Math.min(.025,b*.3,c*.25)),mat,x,y,z);
 if(['sport','track'].includes(setup.front)){
  const track=setup.front==='track';
  add('FrontBumperLip',lipGeometry(w*.84,(track?.30:.17)*scale,scale),black(),0,.28,front);
  if(track)for(const x of [-1,1])box('SplitterEndPlate',x*w*.40,.35,front,.065,.12,.26,black());
 }
 if(['sport','track'].includes(setup.rear)){
  box('RearValance',0,.30,rear,w*.80,.10,.15,setup.rear==='sport'?colour():black());
  if(setup.rear==='track')for(const x of [-.45,-.2,.2,.45])box('DiffuserFin',x,.24,rear,.035,.13,.20,black());
 }
 if(setup.skirts!=='original')for(const x of [-1,1]){
  const track=setup.skirts==='track';add('SideSkirt',skirtGeometry(2.0*scale,(track?.13:.085)*scale,.095*scale),track?black():colour(),x*w*.45,.25,0);
 }
 if(setup.exhaust!=='original'&&s.originalParts&&!s.originalParts.outletBox.isEmpty()){
  const b=s.originalParts.outletBox,anchor=b.getCenter(new THREE.Vector3()),exit=b.min.z;
  // Connect to the real outlet on the right-hand side of the model (+X),
  // under the rear bumper. Short tubes have open dark interiors and no float.
  const twin=setup.exhaust==='twin',r=twin?.032:.046,offsets=twin?[-.038,.038]:[0];
  for(const dx of offsets){
   const x=anchor.x+dx,y=anchor.y,z=exit-.025;
   const length=Math.max(.10,Math.min(.18,b.max.z-exit));
   const outer=material('ExhaustTip',setup.exhaust==='burnt'?'#526ca0':'#a8adb1',.30,.80);
   const tip=new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(r-.005,-length/2),new THREE.Vector2(r,-length/2),new THREE.Vector2(r+.005,-length/2+.012),new THREE.Vector2(r+.005,length/2),new THREE.Vector2(r-.005,length/2),new THREE.Vector2(r-.005,-length/2)],32),outer);
   tip.name='MufflerTip';tip.rotation.x=-Math.PI/2;tip.position.set(x,y,z+length/2);root.add(tip);
   const connector=new THREE.Mesh(new THREE.CylinderGeometry(r*.78,r*.78,Math.max(.12,b.max.z-exit),20),material('ExhaustConnector','#383b3d',.65,.45));connector.name='MufflerConnector';connector.rotation.x=Math.PI/2;connector.position.set(x,y,(b.max.z+exit)/2+.035);root.add(connector);
   const throat=new THREE.Mesh(new THREE.CircleGeometry(r-.006,24),material('ExhaustInterior','#090a0b',.95,0));throat.name='MufflerDarkThroat';throat.rotation.y=Math.PI;throat.position.set(x,y,exit+.065);root.add(throat);
  }
 }
 if(['lip','wing'].includes(setup.spoiler)){
  const wing=setup.spoiler==='wing',height=wing?1.37:1.23,z=-1.48*scale;
  add('HatchSpoiler',aerofoilGeometry(w*.70,wing?.28:.18,.065),black(),0,height,z);
  if(wing)for(const x of [-.43,.43])box('WingMount',x,height-.10,z,.055,.20,.10,black());
 }
 // Closed sunroof styling follows the sampled actual roof; no floating planes,
 // holes or interior geometry are added. Both panels ride with the shell.
 if(setup.roof!=='original'){
  root.updateWorldMatrix(true,true);car.updateWorldMatrix(true,true);const ray=new THREE.Raycaster();
  const panels=setup.roof==='double'?[[-.40,.43],[.18,.38]]:[[-.02,.65]];
  for(const [z,len] of panels){
   const geo=new THREE.PlaneGeometry(.86*scale,len*scale,14,10);geo.rotateX(-Math.PI/2);const p=geo.attributes.position,v=new THREE.Vector3();
   for(let i=0;i<p.count;i++){
    v.set(p.getX(i),0,p.getZ(i)+z*scale);root.localToWorld(v);
    ray.set(new THREE.Vector3(v.x,s.center.y+s.size.y+1,v.z),new THREE.Vector3(0,-1,0));
    const hit=ray.intersectObjects(s.roof,false)[0];v.y=(hit?.point.y??s.center.y+s.size.y*.49)+.003;
    root.worldToLocal(v);p.setXYZ(i,v.x,v.y,v.z);
   }
   geo.computeVertexNormals();geo.computeBoundingSphere();add('SunroofGlassPanel',geo,material('SunroofGlass','#151d28',.20,.36),0,0,0);
  }
 }
}
export function applyModular(car,value,paint='#dfded8'){
 if(!supportsModular(car))return applyBodyKit(car,value,paint);
 if(supportsModular(car))prepareEngineBay(car);
 const s=init(car);if(!s)return false;const setup=modularSetup(value);
 if(s.rig){s.rig.position.y=s.baseY-setup.height/1000/car.getWorldScale(new THREE.Vector3()).y;groundVehicle(car,.006);}
 for(const a of s.affected){const m=a.mat,id=setup[a.key];m.color.copy(a.color);m.opacity=a.opacity;m.transparent=a.transparent;m.depthWrite=a.depthWrite;m.roughness=a.roughness;m.map=a.map;
  if(a.key==='tint'){m.map=null;m.color.set({original:'#dbe6ee',light:'#9eacb9',medium:'#65707e',dark:'#222932'}[id]);m.opacity={original:.22,light:.38,medium:.62,dark:.88}[id];m.transparent=true;m.depthWrite=false;}
  if(a.key==='lamps'&&id!=='original')m.color.set(id==='clear'?'#f4f6ff':'#777f8d');
  if(a.key==='tails'&&id!=='original')m.color.set(id==='red'?'#dd3030':'#68616c');
  if(a.key==='mirrors'&&id!=='original'){m.color.set(id==='paint'?paint:'#16191f');m.roughness=.24;}
  m.needsUpdate=true;
 }
 toggleAuthored(s,setup);
 const key=JSON.stringify({...setup,height:0,paint});if(key!==s.previous){build(s,setup,car,paint);s.previous=key;}
 applyReplacementBumpers(car,setup,paint);
 car.userData.modular=setup;return true;
}
