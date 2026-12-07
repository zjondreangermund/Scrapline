import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {wheelStyle} from './wheelStyles.js';
import {BMW_WHEEL_PREVIEWS,buildBMWWheelPreview} from './bmwFactoryWheelPreviews.js';
import {applyE92Preview,applyBMWPreview,restoreE92Preview,tintE92Preview,buildE92Style260M} from './e92Style260M.js';
// Original, reusable procedural meshes. Face lies in XY, axle points +Z.
// Geometry is normalized to the existing alloy's radius and fitted per wheel.
const v2=(x,y)=>new THREE.Vector2(x,y);
const alloyPattern=/machinedalloy|wheelhub|wheelout/i;
function cylinder(radius,depth,z,segments=32){
 const g=new THREE.CylinderGeometry(radius,radius,depth,segments);
 g.rotateX(Math.PI/2);g.translate(0,0,z);return g;
}
function ring(points){const g=new THREE.LatheGeometry(points.map(p=>v2(...p)),48);g.rotateX(Math.PI/2);return g;}
function polygon(points,z,depth=.055,bevel=.018){
 const shape=new THREE.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
 const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,steps:1,curveSegments:8});g.translate(0,0,z);return g;
}
function spoke(angle,inner,outer,w1,w2,sweep,z,depth=.065){
 const g=polygon([[inner,-w1],[outer,-w2+sweep],[outer,w2+sweep],[inner,w1]],z,depth,.014);
 g.rotateZ(angle);return g;
}
function mergeParts(parts){
 const normalized=parts.map(g=>{const n=g.index?g.toNonIndexed():g.clone();for(const key of Object.keys(n.attributes))if(!['position','normal','uv'].includes(key))n.deleteAttribute(key);return n;});
 const result=mergeGeometries(normalized);normalized.forEach(g=>g.dispose());parts.forEach(g=>g.dispose());
 if(!result)throw Error('Rim geometry merge failed');result.computeBoundingSphere();return result;
}
export function buildRim(style,dark=false){
 style=wheelStyle(style);if(BMW_WHEEL_PREVIEWS[style]){const g=buildBMWWheelPreview(style);g.scale.setScalar(2/g.userData.rimDiameter);g.userData.wheelStyle=style;tintE92Preview(g,dark);return g;}if(style==='e92-260m-preview'){const g=buildE92Style260M('front');g.scale.setScalar(1/.2286);tintE92Preview(g,dark);return g;}if(style==='e36-stock')return buildE36StandardRim(dark);if(style==='e36-m3-preview')return buildE36RestorationRim(dark);const group=new THREE.Group();group.name='ScraplineCustomRim';
 const metal=[],lip=[],detail=[];
 // Rolled barrel and polished outer flange. Back side remains hollow.
 lip.push(ring([[.81,-.35],[.90,-.35],[.98,-.29],[1,-.20],[1,-.025],[.98,0],[.89,0],[.87,-.035],[.87,-.26],[.81,-.35]]));
 let hub=.25,face=-.12;
 const repeat=(count,fn)=>{for(let i=0;i<count;i++)fn(i*Math.PI*2/count,i);};
 if(style==='concave-five'){
  hub=.24;face=-.30;repeat(5,a=>{const g=spoke(a,.17,.90,.105,.095,.025,face,.075),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+.23*Math.max(0,Math.min(1,(Math.hypot(p.getX(i),p.getY(i))-.17)/.73)));g.computeVertexNormals();metal.push(g);});
 }else if(style==='split-six'){
  hub=.23;face=-.19;repeat(6,a=>{for(const side of [-1,1])metal.push(spoke(a+side*.065,.18,.9,.045,.030,side*.09,face,.06));});
 }else if(style==='retro-three'){
  hub=.28;face=-.20;repeat(3,a=>{const g=polygon([[.16,-.12],[.55,-.22],[.90,-.17],[.9,.17],[.55,.22],[.16,.12]],face,.085,.02);g.rotateZ(a);metal.push(g);});
 }else if(style==='rally-disc'){
  hub=.26;face=-.10;const disc=new THREE.Shape();disc.absarc(0,0,.88,0,Math.PI*2,false);repeat(10,a=>{const hole=new THREE.Path();hole.absellipse(.68*Math.cos(a),.68*Math.sin(a),.073,.14,0,Math.PI*2,true,a);disc.holes.push(hole);});const g=new THREE.ExtrudeGeometry(disc,{depth:.055,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:2,curveSegments:12});g.translate(0,0,face);metal.push(g);
 }else if(style==='twin-five'){
  hub=.23;face=-.29;repeat(5,a=>{for(const offset of [-.075,.075]){const g=spoke(a+offset,.18,.90,.047,.036,offset*.3,face,.055),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+.22*Math.max(0,Math.min(1,(Math.hypot(p.getX(i),p.getY(i))-.18)/.72)));g.computeVertexNormals();metal.push(g);}});
 }else if(style==='light-six'){
  hub=.22;face=-.14;repeat(6,a=>metal.push(spoke(a,.18,.90,.063,.055,-.025,face,.055)));
 }else if(style==='racing-twelve'){
  hub=.23;face=-.16;repeat(12,a=>metal.push(spoke(a,.19,.90,.036,.032,.035,face,.05)));
 }else if(style==='mesh-lock'){
  hub=.24;face=-.17;repeat(16,a=>{metal.push(spoke(a,.21,.89,.033,.025,.14,face,.045));metal.push(spoke(a,.21,.89,.033,.025,-.14,face,.045));});detail.push(cylinder(.13,.06,face+.1,6));
 }else if(style==='stock-steel'){
  hub=.30;face=-.12;
  const disc=new THREE.Shape();disc.absarc(0,0,.84,0,Math.PI*2,false);
  repeat(12,a=>{const h=new THREE.Path();h.absarc(.64*Math.cos(a),.64*Math.sin(a),.098,0,Math.PI*2,true);disc.holes.push(h);});
  const disk=new THREE.ExtrudeGeometry(disc,{depth:.07,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2,curveSegments:16});disk.translate(0,0,face);metal.push(disk);
 }else if(style==='classic-mesh'){
  hub=.28;face=-.12;
  repeat(12,a=>{metal.push(spoke(a,.20,.89,.052,.037,.14,face));metal.push(spoke(a,.20,.89,.052,.037,-.14,face));});
  repeat(24,a=>{const g=cylinder(.027,.027,-.015,8);g.translate(.935*Math.cos(a),.935*Math.sin(a),0);detail.push(g);});
 }else if(style==='deep-dish'){
  hub=.27;face=-.28;repeat(5,a=>metal.push(spoke(a,.18,.9,.13,.10,.045,face,.09)));
 }else if(style==='motorsport'){
  hub=.23;face=-.105;repeat(6,a=>metal.push(spoke(a,.17,.89,.082,.095,.035,face,.075)));
 }else if(style==='split-spoke'){
  hub=.24;face=-.12;repeat(5,a=>{metal.push(spoke(a-.09,.18,.88,.065,.048,-.08,face));metal.push(spoke(a+.09,.18,.88,.065,.048,.08,face));});
 }else if(style==='basketweave'){
  hub=.28;face=-.095;repeat(16,a=>{metal.push(spoke(a,.24,.89,.039,.031,.11,face));metal.push(spoke(a,.24,.89,.039,.031,-.11,face));});
 }else if(style==='dish-four'){
  hub=.29;face=-.23;repeat(4,a=>metal.push(spoke(a,.20,.90,.15,.12,.025,face,.095)));
 }else if(style==='rally-eight'){
  hub=.23;face=-.085;repeat(8,a=>metal.push(spoke(a,.18,.89,.08,.068,0,face,.08)));
 }else if(style==='directional'){
  hub=.24;face=-.085;repeat(7,a=>metal.push(spoke(a,.18,.89,.09,.07,.24,face,.085)));
 }else if(style==='turbofan'||style==='steelie'){
  hub=.36;face=-.12;
  // Individual thick segments create genuine openings, rather than a flat texture.
  repeat(style==='turbofan'?18:10,a=>{
   const g=polygon([[.28,-.075],[.56,-.10],[.87,-.07],[.87,.09],[.57,.13],[.28,.085]],face,.065,.012);g.rotateZ(a);metal.push(g);
  });
  metal.push(ring([[.65,face-.03],[.85,face-.03],[.89,face+.025],[.82,face+.045],[.65,face+.045],[.65,face-.03]]));
 }else repeat(5,a=>metal.push(spoke(a,.2,.88,.10,.10,0,face)));
 metal.push(cylinder(hub,.13,face-.005));
 detail.push(cylinder(.085,.035,face+.08,24));
 repeat(style==='mesh-lock'?0:['twin-five','light-six','concave-five','split-six','rally-disc'].includes(style)?5:4,a=>{const bolt=cylinder(.047,.042,face+.075,6);bolt.translate(.155*Math.cos(a+Math.PI/4),.155*Math.sin(a+Math.PI/4),0);detail.push(bolt);});
 const material=new THREE.MeshStandardMaterial({name:'CustomRimFace',color:dark?'#252c35':style==='classic-mesh'?'#c7a56c':'#adb9c6',metalness:.78,roughness:.28});
 const edge=new THREE.MeshStandardMaterial({name:'CustomRimLip',color:'#c5ccd3',metalness:.87,roughness:.22});
 const hardware=new THREE.MeshStandardMaterial({name:'CustomRimHardware',color:'#69747c',metalness:.8,roughness:.35});
 if(style==='stock-steel'){
  material.color.set('#42484d');material.metalness=.47;material.roughness=.55;edge.color.set('#596066');edge.roughness=.48;
 }
 for(const [name,parts,mat] of [['Face',metal,material],['Lip',lip,edge],['Hardware',detail,hardware]]){
  const mesh=new THREE.Mesh(mergeParts(parts),mat);mesh.name='CustomRim'+name;group.add(mesh);
 }
 if(style==='stock-steel'){
  for(const mesh of group.children)mesh.scale.setScalar(.79);
  const tyre=new THREE.Mesh(ring([[.76,-.19],[.79,-.035],[.88,.005],[1.025,-.005],[1.08,-.10],[1.025,-.22],[.76,-.19]]),new THREE.MeshStandardMaterial({name:'StockSidewallRubber',color:'#111216',roughness:.96}));
  tyre.name='CustomRimStockSidewall';group.add(tyre);
 }
 return group;
}
function originalRims(pivot){const meshes=[];pivot.traverse(o=>{
 if(!o.isMesh||o.name.startsWith('CustomRim'))return;
 const materials=Array.isArray(o.material)?o.material:[o.material];
 if(materials.length&&materials.every(m=>alloyPattern.test((m?.name||'')+' '+o.name)&&!/rubber|tyre|tire|brake|caliper/i.test(m?.name||'')))meshes.push(o);
 });return meshes;
}
function fit(pivot,car,original){
 const worldCentre=pivot.getWorldPosition(new THREE.Vector3());
 const centre=car.getWorldPosition(new THREE.Vector3());
 const outward=new THREE.Vector3().fromArray(pivot.userData.spinAxis).normalize();
 const worldDirection=outward.clone().applyQuaternion(pivot.getWorldQuaternion(new THREE.Quaternion()));
 if(worldDirection.dot(worldCentre.clone().sub(centre))<0)outward.negate();
 const inverse=pivot.matrixWorld.clone().invert();let radius=0,front=-Infinity;
 const point=new THREE.Vector3();
 for(const mesh of original){const attr=mesh.geometry.attributes.position;const transform=new THREE.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld);
  for(let i=0;i<attr.count;i++){point.fromBufferAttribute(attr,i).applyMatrix4(transform);const axial=point.dot(outward);front=Math.max(front,axial);radius=Math.max(radius,Math.sqrt(Math.max(0,point.lengthSq()-axial*axial)));}
 }
 if(!Number.isFinite(front)||!(radius>0))return null;
 return {outward,radius,front};
}
export function supportsRims(car){if(!car?.userData?.vehicleId||!car.userData.preparedAsset||!car.getObjectByName('ScraplineWheelRig'))return false;const pivots=[];car.traverse(o=>{if(o.name.startsWith('WheelSpin_'))pivots.push(o);});return pivots.length===4&&pivots.every(p=>originalRims(p).length>0);}
export function applyRims(car,style,dark=false){
 if(!supportsRims(car))return false;
 style=wheelStyle(style);if(style==='e92-260m-preview')return applyE92Preview(car,dark);if(BMW_WHEEL_PREVIEWS[style])return applyBMWPreview(car,style,dark);restoreE92Preview(car);if(['e36-stock','e36-m3-preview'].includes(style))return applyE36RestorationWheels(car,dark,style);restoreE36ImportedWheels(car);car.updateWorldMatrix(true,true);
 const pivots=[];car.traverse(o=>{if(o.name.startsWith('WheelSpin_'))pivots.push(o)});
 if(pivots.length!==4)return false;
 const plans=pivots.map(pivot=>({pivot,original:originalRims(pivot)}));
 if(plans.some(p=>!p.original.length))return false;
 // Verify all four fits before changing anything.
 for(const p of plans){p.fit=fit(p.pivot,car,p.original);if(!p.fit)return false;}
 for(const {pivot,original,fit:pose} of plans){
  const old=pivot.getObjectByName('ScraplineCustomRim');
  if(old){old.removeFromParent();old.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}
  for(const mesh of original){if(mesh.userData.originalRimVisible===undefined)mesh.userData.originalRimVisible=mesh.visible;mesh.visible=style==='original'?mesh.userData.originalRimVisible:false;}
  if(style==='original')continue;
  const rim=buildRim(style,dark);rim.scale.setScalar(pose.radius);rim.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),pose.outward);
  // Keep the replacement's outside flange ahead of the retained tyre sidewall
  // and its original alloy plane. A small clearance prevents black intersections.
  rim.position.copy(pose.outward).multiplyScalar(pose.front+.075*pose.radius);
  pivot.add(rim);
 }
 car.userData.wheelStyle=style;return true;
}
export function tintRims(car,dark){tintE92Preview(car,dark);car?.traverse(o=>{if(o.name==='CustomRimFace'&&o.material?.color)o.material.color.set(dark?'#252c35':car.userData.wheelStyle==='stock-steel'?'#42484d':car.userData.wheelStyle==='classic-mesh'?'#c7a56c':'#adb9c6');});}

// Model-specific restoration preview. Keep the imported assemblies untouched so
// their original tyres, aftermarket alloys, camber and visibility are reversible.
const e36Wheels=new WeakMap();
export function buildE36RestorationRim(dark=false){
 const group=new THREE.Group();group.name='ScraplineCustomRim';
 const mat=new THREE.MeshStandardMaterial({name:'E36RestorationAlloy',color:dark?'#252c35':'#b9bdc1',metalness:.76,roughness:.30});
 const metal=[ring([[.84,-.72],[.96,-.72],[1,-.68],[1,-.01],[.97,.015],[.89,.015],[.85,-.025],[.84,-.72]])];
 // Rounded five-spoke face with a shallow raised outer shoulder and recessed
 // centre, following the factory M3 silhouette. This is labelled a preview,
 // not an OEM scan or a verified factory part number.
 for(let i=0;i<5;i++){
  const shape=new THREE.Shape();shape.moveTo(.15,-.11);shape.quadraticCurveTo(.50,-.15,.91,-.10);shape.lineTo(.94,.09);shape.quadraticCurveTo(.56,.12,.18,.14);shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth:.075,bevelEnabled:true,bevelSize:.018,bevelThickness:.012,bevelSegments:3,curveSegments:10});
  const p=g.attributes.position;for(let j=0;j<p.count;j++)p.setZ(j,p.getZ(j)-.13+.13*THREE.MathUtils.smoothstep(p.getX(j),.20,.85));g.computeVertexNormals();g.rotateZ(i*Math.PI*2/5);metal.push(g);
 }
 metal.push(cylinder(.27,.07,-.08));const face=new THREE.Mesh(mergeParts(metal),mat);face.name='CustomRimFace';group.add(face);
 const details=[];for(let i=0;i<5;i++){const a=i*Math.PI*2/5+.35,g=cylinder(.032,.018,-.025,12);g.translate(.185*Math.cos(a),.185*Math.sin(a),0);details.push(g);}
 const bolts=new THREE.Mesh(mergeParts(details),new THREE.MeshStandardMaterial({color:'#42484e',metalness:.8,roughness:.38}));bolts.name='CustomRimLugBolts';group.add(bolts);
 const cap=new THREE.Mesh(cylinder(.095,.02,-.018,24),new THREE.MeshStandardMaterial({color:'#293038',metalness:.35,roughness:.4}));cap.name='CustomRimCentreCap';group.add(cap);return group;
}
function restoreE36ImportedWheels(car){
 const state=e36Wheels.get(car);if(!state?.active)return;
 for(const r of state.records){r.wheel.removeFromParent();r.wheel.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});for(const [o,visible] of r.visibility)o.visible=visible;r.pivot.userData.spinAxis=[...r.axis];r.pivot.userData.radius=r.radius;}
 state.active=false;car.userData.factoryRideHeight=0;
}
function applyE36RestorationWheels(car,dark,style='e36-stock'){
 if(car.userData.vehicleId!=='bmw-e36')return false;
 let state=e36Wheels.get(car);if(state?.active&&state.style!==style)restoreE36ImportedWheels(car);if(state?.active){for(const r of state.records)r.wheel.traverse(o=>{if(o.name==='CustomRimFace')o.material.color.set(dark?'#252c35':'#b9bdc1');});car.userData.wheelStyle=style;return true;}
 const pivots=[];car.traverse(o=>{if(o.name.startsWith('WheelSpin_'))pivots.push(o);});if(pivots.length!==4)return false;
 car.updateWorldMatrix(true,true);const scale=car.getWorldScale(new THREE.Vector3()).x,records=[],m3=style==='e36-m3-preview',rimRadius=m3?.2159:.1905,tyreRadius=m3?.3099:.3135,halfWidth=m3?.1175:.1025;
 for(const pivot of pivots){
  const old=pivot.getObjectByName('ScraplineCustomRim');if(old){old.removeFromParent();old.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}
  const visibility=new Map();pivot.traverse(o=>{if(o.isMesh){visibility.set(o,o.visible);o.visible=false;}});
  // A previous rim choice hid the imported alloys. Capture the authored rim
  // visibility rather than that temporary selection when leaving this preview.
  for(const [o] of visibility)if(o.userData.originalRimVisible!==undefined)visibility.set(o,o.userData.originalRimVisible);
  const wheel=new THREE.Group();wheel.name='ScraplineCustomRim';const side=Math.sign(pivot.position.x)||1;wheel.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(side,0,0));wheel.scale.setScalar(1/scale);
  const rim=m3?buildE36RestorationRim(dark):buildE36StandardRim(dark);rim.name='E36RestorationRim';rim.scale.setScalar(rimRadius);rim.position.z=halfWidth;wheel.add(rim);
  const tyre=new THREE.Mesh(ring([[rimRadius-.005,-halfWidth*.78],[rimRadius+.018,-halfWidth],[tyreRadius-.025,-halfWidth],[tyreRadius-.003,-halfWidth*.81],[tyreRadius,-halfWidth*.64],[tyreRadius,halfWidth*.64],[tyreRadius-.003,halfWidth*.81],[tyreRadius-.025,halfWidth],[rimRadius+.018,halfWidth],[rimRadius-.005,halfWidth*.78],[rimRadius-.005,-halfWidth*.78]]),new THREE.MeshStandardMaterial({name:'E36RestorationTyreRubber',color:'#17191b',roughness:.91}));tyre.name='CustomRimRestorationTyre';wheel.add(tyre);
  const disc=new THREE.Mesh(cylinder(.136,.012,.015,48),new THREE.MeshStandardMaterial({name:'E36RestorationBrakeDisc',color:'#5c6064',metalness:.78,roughness:.58}));disc.name='CustomRimRestorationBrake';wheel.add(disc);
  records.push({pivot,wheel,visibility,axis:[...pivot.userData.spinAxis],radius:pivot.userData.radius});pivot.userData.spinAxis=[1,0,0];pivot.userData.radius=tyreRadius;pivot.add(wheel);
 }
 state={records,active:true,style};car.userData.factoryRideHeight=m3?0:.06;e36Wheels.set(car,state);car.userData.wheelStyle=style;return true;
}

// Rounded five-spoke production alloy, referenced against genuine BMW Style 18.
export function buildE36StandardRim(dark=false){
 const group=new THREE.Group();group.name='ScraplineCustomRim';const parts=[ring([[.86,-.70],[.96,-.70],[1,-.65],[1,-.005],[.975,.025],[.90,.025],[.865,-.025],[.86,-.70]]),cylinder(.36,.075,-.080)];
 for(let i=0;i<5;i++){const s=new THREE.Shape();s.moveTo(.20,-.15);s.quadraticCurveTo(.45,-.20,.82,-.14);s.quadraticCurveTo(.94,-.14,.94,-.085);s.lineTo(.94,.085);s.quadraticCurveTo(.94,.14,.82,.14);s.quadraticCurveTo(.45,.20,.20,.15);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:.065,bevelEnabled:true,bevelSize:.028,bevelThickness:.024,bevelSegments:4,curveSegments:10}),p=g.attributes.position;for(let j=0;j<p.count;j++)p.setZ(j,p.getZ(j)-.12+.10*THREE.MathUtils.smoothstep(p.getX(j),.3,.9));g.computeVertexNormals();g.rotateZ(i*2*Math.PI/5);parts.push(g);}
 const face=new THREE.Mesh(mergeParts(parts),new THREE.MeshStandardMaterial({name:'E36StandardProductionAlloy',color:dark?'#252c35':'#b9bdc1',roughness:.34,metalness:.74}));face.name='CustomRimFace';group.add(face);
 const bolts=[];for(let i=0;i<5;i++){const a=i*2*Math.PI/5+.6,g=cylinder(.045,.012,-.015,12);g.translate(.255*Math.cos(a),.255*Math.sin(a),0);bolts.push(g);}const lugs=new THREE.Mesh(mergeParts(bolts),new THREE.MeshStandardMaterial({color:'#343b40',metalness:.7,roughness:.4}));lugs.name='CustomRimLugBolts';group.add(lugs);const cap=new THREE.Mesh(cylinder(.13,.018,-.018,24),new THREE.MeshStandardMaterial({color:'#303942',roughness:.4,metalness:.45}));cap.name='CustomRimCentreCap';group.add(cap);return group;
}
