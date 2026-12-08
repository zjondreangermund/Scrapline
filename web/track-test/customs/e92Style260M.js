import * as T from 'three';
import {BMW_WHEEL_PREVIEWS,buildBMWWheelPreview,wheelPreviewFor} from './bmwFactoryWheelPreviews.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Private development prototype, metres; local axle +Z points outboard.
// BMW MY2008 fitment table and manufacturer's Style 260M image:
// https://myair-bdr.bmwgroup.com/static/manual/RadReif/RadReif/00/M-GmbH/MJ2008/e92_m3_2008.htm
// Authored approximation, not a scan. Do not attach to the imported E92 until
// its hub positions, arch clearance and source-wheel restoration are measured.
export const E92_260M=Object.freeze({
 front:Object.freeze({rimDiameter:18*.0254,rimWidth:8.5*.0254,offset:.029,tyreWidth:.245,aspect:.40}),
 rear:Object.freeze({rimDiameter:18*.0254,rimWidth:9.5*.0254,offset:.023,tyreWidth:.265,aspect:.40})
});
export function e92WheelDimensions(axle){
 const spec=E92_260M[axle];if(!spec)throw new RangeError('Expected front or rear axle');
 return {...spec,beadRadius:spec.rimDiameter/2,tyreRadius:spec.rimDiameter/2+spec.tyreWidth*spec.aspect};
}
const lathe=points=>{const g=new T.LatheGeometry(points.map(([r,z])=>new T.Vector2(r,z)),64);g.rotateX(Math.PI/2);return g;};
function cylinder(r,h,z){const g=new T.CylinderGeometry(r,r,h,32);g.rotateX(Math.PI/2);g.translate(0,0,z);return g;}
function combine(gs){const pieces=gs.map(g=>g.index?g.toNonIndexed():g.clone());const merged=mergeGeometries(pieces);pieces.forEach(g=>g.dispose());gs.forEach(g=>g.dispose());if(!merged)throw new Error('260M geometry merge failed');merged.computeBoundingBox();merged.computeBoundingSphere();return merged;}
const material=(name,color,metalness,roughness)=>new T.MeshStandardMaterial({name,color,metalness,roughness});
function mesh(parent,name,geometry,mat){const m=new T.Mesh(geometry,mat);m.name=name;parent.add(m);return m;}
function spoke(side,angle,outer,face,hubFace){
 // Ten narrow twin-spoke groups, curved cast profiles and real openings.
 const s=new T.Shape();const y=side;
 s.moveTo(.073,y*.012);s.quadraticCurveTo(.105,y*.020,.15,y*.018);
 s.quadraticCurveTo(.20,y*.015,outer-.004,y*.012);
 s.lineTo(outer-.004,y*.025);s.quadraticCurveTo(.18,y*.030,.14,y*.030);
 s.quadraticCurveTo(.10,y*.035,.073,y*.032);s.closePath();
 const g=new T.ExtrudeGeometry(s,{depth:.009,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:2,curveSegments:8});
 const p=g.attributes.position;for(let i=0;i<p.count;i++){
  const t=T.MathUtils.smoothstep(p.getX(i),.075,outer-.006);
  p.setZ(i,p.getZ(i)+T.MathUtils.lerp(hubFace,face,t)-.009);
 }
 g.computeVertexNormals();g.rotateZ(angle);return g;
}
export function buildE92Style260M(axle='front'){
 const d=e92WheelDimensions(axle),r=d.beadRadius,half=d.rimWidth/2,outer=r+.010,front=half+.003,back=-front,hubFace=d.offset+.018;
 const group=new T.Group();group.name='E92_260M_Prototype';
 group.userData={axle,...d,spokePairs:10,fitVerified:false};
 const alloy=material('E92_260M_FerricGrey','#777c82',.78,.34);
 const barrel=lathe([[r-.015,back],[r+.004,back],[outer,back+.006],[outer,back+.012],[r-.003,back+.020],[r-.004,front-.020],[outer,front-.012],[outer,front-.005],[r+.004,front],[r-.014,front],[r-.019,front-.013],[r-.019,back+.013],[r-.015,back]]);
 mesh(group,'E92_260M_Barrel',barrel,alloy);
 const hub=new T.Shape();hub.absarc(0,0,.088,0,Math.PI*2,false);
 for(let i=0;i<5;i++){const a=Math.PI/2+i*2*Math.PI/5,h=new T.Path();h.absarc(.060*Math.cos(a),.060*Math.sin(a),.012,0,Math.PI*2,true);hub.holes.push(h);}
 const hubGeo=new T.ExtrudeGeometry(hub,{depth:.012,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:2,curveSegments:32});hubGeo.translate(0,0,hubFace-.012);
 const cast=[hubGeo];for(let i=0;i<10;i++)for(const side of [-1,1])cast.push(spoke(side,i*Math.PI/5,outer,front-.003,hubFace));
 mesh(group,'E92_260M_CastFace',combine(cast),alloy);
 const bolts=[];for(let i=0;i<5;i++){const a=Math.PI/2+i*2*Math.PI/5,g=cylinder(.008,.009,hubFace-.005);g.translate(.060*Math.cos(a),.060*Math.sin(a),0);bolts.push(g);}
 mesh(group,'E92_260M_LugBolts',combine(bolts),material('E92_LugSteel','#35383c',.7,.4));
 mesh(group,'E92_260M_CentreCap',cylinder(.034,.005,hubFace+.003),material('E92_CentreCap','#22272c',.4,.36));
 const t=d.tyreRadius,w=d.tyreWidth/2;
 const tyre=lathe([[r-.002,-half],[r+.012,-w+.004],[t-.020,-w],[t-.004,-w*.86],[t,-w*.70],[t,w*.70],[t-.004,w*.86],[t-.020,w],[r+.012,w-.004],[r-.002,half],[r-.002,-half]]);
 mesh(group,'E92_260M_Tyre',tyre,material('E92_StockTyre','#151719',0,.94));
 return group;
}

 // A selectable private visual trial, NOT a certified factory fit. The
 // source hubs and offset displacement were measured in the asset audit.
 const activeE92=new WeakMap();
 const rollingSurface=o=>{const n=o.name+' '+[].concat(o.material||[]).map(m=>m.name).join(' ');return /alloy|wheelout|wheelhub|tyre|tire|lugbolt|treadgroove/i.test(n)&&!/brake|caliper/i.test(n);};
 function disposeWheel(w){w.removeFromParent();const materials=new Set();w.traverse(o=>{if(o.isMesh){o.geometry.dispose();materials.add(o.material);}});materials.forEach(m=>m.dispose());}
 export function tintE92Preview(car,dark){car?.traverse(o=>{if(!o.isMesh)return;if(o.material?.name==='E92_260M_FerricGrey')o.material.color.set(dark?'#252c35':'#777c82');if(o.material?.name==='BMWFactoryPreviewAlloy')o.material.color.set(dark?'#252c35':car.userData.wheelStyle==='f82-513m-preview'?'#777e86':'#b9bec4');});}
 export function restoreE92Preview(car){
  const state=activeE92.get(car);if(!state)return;
  for(const {pivot,wheel,visibility,axis,radius} of state.records){disposeWheel(wheel);for(const [o,v] of visibility)o.visible=v;pivot.userData.spinAxis=[...axis];pivot.userData.radius=radius;}
  activeE92.delete(car);car.userData.factoryRideHeight=0;
 }
 export function applyE92Preview(car,dark=false){return applyBMWPreview(car,'e92-260m-preview',dark);}
 export function applyBMWPreview(car,style,dark=false){
  const e92=style==='e92-260m-preview';if(e92?car?.userData.vehicleId!=='bmw-m3-e92':!wheelPreviewFor(style,car?.userData.vehicleId))return false;
  if(activeE92.has(car)){if(activeE92.get(car).style===style){car.userData.wheelStyle=style;tintE92Preview(car,dark);return true;}restoreE92Preview(car);}
  car.updateWorldMatrix(true,true);
  const pivots=[];car.traverse(o=>{if(o.name.startsWith('WheelSpin_'))pivots.push(o);});if(pivots.length!==4)return false;
  // The prepared BMWs face +Z (lamp/bonnet geometry), including the E92.
  const fronts=new Set([...pivots].sort((a,b)=>b.position.z-a.position.z).slice(0,2));
  // Validate each hub and rolling assembly before mutating any source.
  const plans=pivots.map(pivot=>{
   const previous=pivot.getObjectByName('ScraplineCustomRim'),visibility=new Map();
   pivot.traverse(o=>{if(!o.isMesh)return;for(let p=o;p&&p!==pivot;p=p.parent)if(p===previous)return;if(rollingSurface(o))visibility.set(o,o.userData.originalRimVisible??o.visible);});
   return {pivot,previous,visibility,scale:pivot.getWorldScale(new T.Vector3()),side:Math.sign(pivot.position.x)||1,axle:fronts.has(pivot)?'front':'rear'};
  });
  if(plans.some(p=>!p.visibility.size||Math.min(p.scale.x,p.scale.y,p.scale.z)<=0))return false;
  const records=[];
  for(const p of plans){
   const {pivot,previous,visibility,scale,side,axle}=p,wheel=e92?buildE92Style260M(axle):buildBMWWheelPreview(style,axle);
   wheel.name='ScraplineCustomRim';wheel.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(side,0,0));wheel.scale.set(1/scale.x,1/scale.y,1/scale.z);
   wheel.position.x=-side*(wheel.userData.offset??0)/scale.x;
   if(previous)disposeWheel(previous);
   for(const o of visibility.keys())o.visible=false;
   records.push({pivot,wheel,visibility,axis:[...pivot.userData.spinAxis],radius:pivot.userData.radius});
   pivot.userData.spinAxis=[1,0,0];pivot.userData.radius=wheel.userData.tyreRadius;pivot.add(wheel);
  }
  activeE92.set(car,{records,style});car.userData.wheelStyle=style;tintE92Preview(car,dark);return true;
 }
