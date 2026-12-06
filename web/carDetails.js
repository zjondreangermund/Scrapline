import {repairA45Model} from './a45Repair.js';
import {isRacerResource} from './racerResources.js';
import {repairCamaroWheels} from './camaroWheels.js';
import * as THREE from 'three';
const anchorName=/^(?:tire|tyre)(?:[._ -]?\d+)?$/i;
const wheelPart=/tyre|tire|alloy|wheel|lugbolt|treadgroove|brakedisc/i;

// Center each spinning assembly in world space. Never spin its GLB object origin:
// that origin may be at the car centre and its local Z may not be the axle.
export function rigWheels(car){
  if(car.getObjectByName('ScraplineWheelRig'))return;
  repairCamaroWheels(car);repairA45Model(car);
  car.updateWorldMatrix(true,true);
  // E39 wheel origins are exported at the hubs with local X along the axle.
  // Its asymmetric rim/brake detail biases whole-assembly PCA by 6–8 degrees.
  const exportedHubs=(car.userData.vehicleId||car.getObjectByName('ScraplinePreparedVehicle')?.userData.vehicleId)==='bmw-e39';
  const anchors=[];
  car.traverse(o=>{if(!isRacerResource(o)&&anchorName.test(o.name))anchors.push(o);});
  const roots=anchors.filter(o=>{for(let p=o.parent;p&&p!==car;p=p.parent)if(anchors.includes(p))return false;return true;});
  const extra=[];car.traverse(o=>{if(o.isMesh&&!isRacerResource(o)&&!o.userData.stationaryWheelDetail&&wheelPart.test(o.name)&&!roots.some(r=>r===o||isChildOf(o,r)))extra.push(o);});
  const candidates=roots.map(root=>{
    const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3());
    const centre=(exportedHubs||root.userData.preparedWheelCentre)?root.getWorldPosition(new THREE.Vector3()):bounds.getCenter(new THREE.Vector3());
    const dimensions=[size.x,size.y,size.z],thin=dimensions.indexOf(Math.min(...dimensions));
    const radius=Math.max(...dimensions)/2;
    return {root,centre,size,thin,radius,worldAxis:exportedHubs?new THREE.Vector3(1,0,0).transformDirection(root.matrixWorld):Array.isArray(root.userData.preparedWheelAxis)?new THREE.Vector3().fromArray(root.userData.preparedWheelAxis).transformDirection(root.matrixWorld):wheelAxis(root,centre,thin),parts:[root]};
  }).filter(r=>r.radius>.12&&r.radius<.65);
  // The included model exports spokes/tread as sibling meshes. Attach only nearby
  // wheel-labelled parts, leaving stationary calipers and the body untouched.
  for(const mesh of extra){
    if(/caliper/i.test(mesh.name))continue;
    const centre=new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3());
    let best=null,distance=Infinity;
    for(const r of candidates){const d=centre.distanceTo(r.centre);if(d<distance){distance=d;best=r;}}
    if(best&&distance<best.radius*1.45)best.parts.push(mesh);
  }
  const rig=new THREE.Group();rig.name='ScraplineWheelRig';car.add(rig);car.updateWorldMatrix(true,true);
  const inverseRotation=car.getWorldQuaternion(new THREE.Quaternion()).invert();
  for(const [index,r] of candidates.entries()){
    const pivot=new THREE.Group();pivot.name='WheelSpin_'+index;
    pivot.position.copy(car.worldToLocal(r.centre.clone()));rig.add(pivot);
    const axis=r.worldAxis.clone().applyQuaternion(inverseRotation).normalize();
    pivot.userData.spinAxis=axis.toArray();pivot.userData.radius=r.radius;
    pivot.updateWorldMatrix(true,false);
    for(const part of r.parts)pivot.attach(part);
  }
}
// Smallest principal axis of the wheel's transformed vertices is its axle.
// This preserves camber/toe instead of assuming every imported wheel is axis-aligned.
export function wheelAxis(root,centre,fallback){
  const a=[[0,0,0],[0,0,0],[0,0,0]],v=[[1,0,0],[0,1,0],[0,0,1]],point=new THREE.Vector3();let count=0;
  root.traverse(o=>{
    const attr=o.geometry?.attributes.position;if(!o.isMesh||!attr)return;
    for(let i=0;i<attr.count;i+=Math.max(1,Math.floor(attr.count/2000))){
      point.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld).sub(centre);
      const p=point.toArray();for(let r=0;r<3;r++)for(let c=0;c<3;c++)a[r][c]+=p[r]*p[c];count++;
    }
  });
  if(!count){const axis=new THREE.Vector3();return axis.setComponent(fallback,1);}
  for(let n=0;n<20;n++){
    let p=0,q=1;
    for(const [r,c] of [[0,2],[1,2]])if(Math.abs(a[r][c])>Math.abs(a[p][q])){p=r;q=c;}
    if(Math.abs(a[p][q])<1e-10)break;
    const angle=.5*Math.atan2(2*a[p][q],a[q][q]-a[p][p]),c=Math.cos(angle),s=Math.sin(angle);
    const pp=a[p][p],qq=a[q][q],pq=a[p][q];
    a[p][p]=c*c*pp-2*s*c*pq+s*s*qq;a[q][q]=s*s*pp+2*s*c*pq+c*c*qq;a[p][q]=a[q][p]=0;
    for(let k=0;k<3;k++){
      if(k!==p&&k!==q){const kp=a[k][p],kq=a[k][q];a[k][p]=a[p][k]=c*kp-s*kq;a[k][q]=a[q][k]=s*kp+c*kq;}
      const vp=v[k][p],vq=v[k][q];v[k][p]=c*vp-s*vq;v[k][q]=s*vp+c*vq;
    }
  }
  const index=[a[0][0],a[1][1],a[2][2]].indexOf(Math.min(a[0][0],a[1][1],a[2][2]));
  const axis=new THREE.Vector3(v[0][index],v[1][index],v[2][index]).normalize();
  const values=axis.toArray(),dominant=values.reduce((best,x,i)=>Math.abs(x)>Math.abs(values[best])?i:best,0);
  if(values[dominant]<0)axis.negate();return axis;
}
function isChildOf(o,parent){for(let p=o.parent;p;p=p.parent)if(p===parent)return true;return false;}
const spinAxes=new WeakMap();
export function spinWheel(wheel,travel,extraAngle=0){
  let axis=spinAxes.get(wheel);if(!axis){axis=new THREE.Vector3();spinAxes.set(wheel,axis);}axis.fromArray(wheel.userData.spinAxis);
  const radius=Math.max(.12,wheel.userData.radius||.30);
  wheel.rotateOnAxis(axis,travel/radius+extraAngle);
}

export function groundVehicle(car,surfaceY=0){
  car.updateWorldMatrix(true,true);
  const wheels=[];car.traverse(o=>{if(o.name.startsWith('WheelSpin_'))wheels.push(o);});
  const bounds=new THREE.Box3();
  if(wheels.length)wheels.forEach(w=>bounds.union(new THREE.Box3().setFromObject(w)));
  else bounds.setFromObject(car);
  if(bounds.isEmpty())return;
  const target=car.getWorldPosition(new THREE.Vector3());target.y+=surfaceY-bounds.min.y;
  car.position.copy(car.parent?car.parent.worldToLocal(target):target);
  car.updateWorldMatrix(true,true);
}

// Separate steering from the spinning hub. Preserve each imported wheel axis,
// camber and fitment; never rotate the tyre mesh itself to steer.
export function prepareFrontSteering(car,wheels){
 if(car.frontSteeringPivots)return car.frontSteeringPivots;
 car.updateWorldMatrix(true,true);
 const forward=new THREE.Vector3(0,0,-1).transformDirection(car.matrixWorld);
 const up=new THREE.Vector3(0,1,0).transformDirection(car.matrixWorld);
 const front=[...wheels].sort((a,b)=>b.getWorldPosition(new THREE.Vector3()).dot(forward)-a.getWorldPosition(new THREE.Vector3()).dot(forward)).slice(0,2);
 car.frontSteeringPivots=front.filter(w=>w.parent).map(w=>{
  const parent=w.parent,pivot=new THREE.Group();pivot.name='FrontSteeringPivot';pivot.position.copy(w.position);
  const axis=up.clone().applyQuaternion(parent.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
  parent.add(pivot);pivot.add(w);w.position.set(0,0,0);
  return {pivot,axis};
 });
 return car.frontSteeringPivots;
}
export function setFrontSteering(car,angle=0){
 const yaw=Number.isFinite(angle)?Math.max(-.48,Math.min(.48,angle)):0;
 for(const {pivot,axis} of car?.frontSteeringPivots||[])pivot.quaternion.setFromAxisAngle(axis,yaw);
}
export function burnoutCountersteer(yaw=0){return Math.max(-.48,Math.min(.48,-1.65*(Number.isFinite(yaw)?yaw:0)));}
