import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {groundVehicle} from './carDetails.js';
import {modularSetup} from './modularStyles.js';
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
 if(rig){const calipers=[];car.traverse(o=>{if(o.isMesh&&/caliper|^GolfMk1BlackSnow_chassis18$/i.test(o.name))calipers.push(o);});for(const o of calipers)rig.attach(o);}
 const affected=[],roof=[];
 car.traverse(o=>{
  if(!o.isMesh)return;const mats=Array.isArray(o.material)?o.material:[o.material];
  if(mats.some(m=>/^BodyPaint$/i.test(m?.name||''))&&!o.name.startsWith('Bonnet'))roof.push(o);
  const changed=mats.map(m=>{
   const n=m?.name||'';let key=null;
   if(/^Golf1_glass$/i.test(n))key='tint';
   else if(/^Golf1(?:headlight|lightglass3)$/i.test(n))key='lamps';
   else if(/^Golf1lightglass$/i.test(n))key='tails';
   else if(/^mirror$/i.test(n))key='mirrors';
   if(!key||!m.color)return m;
   const c=m.clone();affected.push({key,mat:c,color:c.color.clone(),opacity:c.opacity,transparent:c.transparent,depthWrite:c.depthWrite,roughness:c.roughness});return c;
  });o.material=Array.isArray(o.material)?changed:changed[0];
 });
 const s={root,rig,baseY:rig?.position.y||0,center,size,roof,affected,previous:null};
 cache.set(car,s);return s;
}
function clear(root){for(const child of [...root.children]){child.removeFromParent();child.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}}
function build(s,setup,car,paint){
 clear(s.root);
 const root=s.root,scale=s.size.z/4.15,w=s.size.x,front=s.size.z*.5-.08,rear=-s.size.z*.5+.08;
 const black=()=>material('ModularTrim','#171a20',.50,.08);
 const colour=()=>material('ModularBody',paint,.37,.16);
 const add=(name,geo,mat,x,y,z)=>{const mesh=new THREE.Mesh(geo,mat);mesh.name=name;mesh.position.set(x,y,z);root.add(mesh);return mesh;};
 const box=(name,x,y,z,a,b,c,mat)=>add(name,new RoundedBoxGeometry(a,b,c,2,Math.min(.025,b*.3,c*.25)),mat,x,y,z);
 if(setup.front!=='original'){
  const track=setup.front==='track';
  box('FrontBumperLip',0,.28,front,w*.84,.075,track?.30:.17,black());
  if(track)for(const x of [-1,1])box('SplitterEndPlate',x*w*.40,.35,front,.065,.12,.26,black());
 }
 if(setup.rear!=='original'){
  box('RearValance',0,.30,rear,w*.80,.10,.15,setup.rear==='sport'?colour():black());
  if(setup.rear==='track')for(const x of [-.45,-.2,.2,.45])box('DiffuserFin',x,.24,rear,.035,.13,.20,black());
 }
 if(setup.skirts!=='original')for(const x of [-1,1]){
  const track=setup.skirts==='track';box('SideSkirt',x*w*.45,.25,0,track?.13:.085,.095,2.0*scale,track?black():colour());
 }
 if(setup.exhaust!=='original'){
  const positions=setup.exhaust==='twin'?[-.42,-.28]:[-.36];
  for(const x of positions){
   const tip=new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(.043,-.085),new THREE.Vector2(.057,-.085),new THREE.Vector2(.057,.085),new THREE.Vector2(.049,.085),new THREE.Vector2(.049,-.075),new THREE.Vector2(.043,-.085)],32),material('ExhaustTip',setup.exhaust==='burnt'?'#526ca0':'#bfc5ca',.24,.86));
   tip.name='MufflerTip';tip.rotation.x=-Math.PI/2;tip.position.set(x,.235,rear-.07);root.add(tip);
  }
 }
 if(setup.spoiler!=='original'){
  const wing=setup.spoiler==='wing',height=wing?1.37:1.23,z=-1.48*scale;
  box('HatchSpoiler',0,height,z,w*.70,.065,wing?.28:.18,black());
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
 const s=init(car);if(!s)return false;const setup=modularSetup(value);
 if(s.rig){s.rig.position.y=s.baseY-setup.height/1000/car.getWorldScale(new THREE.Vector3()).y;groundVehicle(car,.006);}
 for(const a of s.affected){const m=a.mat,id=setup[a.key];m.color.copy(a.color);m.opacity=a.opacity;m.transparent=a.transparent;m.depthWrite=a.depthWrite;m.roughness=a.roughness;
  if(a.key==='tint'&&id!=='original'){m.color.set({light:'#8293a2',medium:'#48515d',dark:'#222932'}[id]);m.opacity={light:.68,medium:.79,dark:.93}[id];m.transparent=true;m.depthWrite=false;}
  if(a.key==='lamps'&&id!=='original')m.color.set(id==='clear'?'#f4f6ff':'#777f8d');
  if(a.key==='tails'&&id!=='original')m.color.set(id==='red'?'#dd3030':'#68616c');
  if(a.key==='mirrors'&&id!=='original'){m.color.set(id==='paint'?paint:'#16191f');m.roughness=.24;}
  m.needsUpdate=true;
 }
 const key=JSON.stringify({...setup,height:0,paint});if(key!==s.previous){build(s,setup,car,paint);s.previous=key;}
 car.userData.modular=setup;return true;
}
