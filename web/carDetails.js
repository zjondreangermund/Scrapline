import * as THREE from 'three';
const anchorName=/^(?:tire|tyre)(?:[._ -]?\d+)?$/i;
const wheelPart=/tyre|tire|alloy|wheel|lugbolt|treadgroove|brakedisc/i;
const sizeVector=new THREE.Vector3();

// Center each spinning assembly in world space. Never spin its GLB object origin:
// that origin may be at the car centre and its local Z may not be the axle.
export function rigWheels(car){
  if(car.getObjectByName('ScraplineWheelRig'))return;
  car.updateWorldMatrix(true,true);
  const anchors=[];
  car.traverse(o=>{if(anchorName.test(o.name))anchors.push(o);});
  const roots=anchors.filter(o=>{for(let p=o.parent;p&&p!==car;p=p.parent)if(anchors.includes(p))return false;return true;});
  const extra=[];car.traverse(o=>{if(o.isMesh&&wheelPart.test(o.name)&&!roots.some(r=>r===o||isChildOf(o,r)))extra.push(o);});
  const candidates=roots.map(root=>{
    const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3());
    const centre=bounds.getCenter(new THREE.Vector3());
    const dimensions=[size.x,size.y,size.z],thin=dimensions.indexOf(Math.min(...dimensions));
    const radius=Math.max(...dimensions)/2;
    return {root,centre,size,thin,radius,worldAxis:wheelAxis(root,centre,thin),parts:[root]};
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
function wheelAxis(root,centre,fallback){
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
export function spinWheel(wheel,travel,extraAngle=0){
  const axis=new THREE.Vector3().fromArray(wheel.userData.spinAxis);
  const radius=Math.max(.12,wheel.userData.radius||.30);
  wheel.rotateOnAxis(axis,travel/radius+extraAngle);
}

export function installBlackTrim(car){
  if(car.getObjectByName('ScraplineExteriorTrim'))return;
  car.updateWorldMatrix(true,true);
  const bounds=new THREE.Box3().setFromObject(car),size=bounds.getSize(sizeVector),centre=bounds.getCenter(new THREE.Vector3());
  const black=new THREE.MeshStandardMaterial({name:'ExteriorBlackTrim',color:0x111214,roughness:.82,metalness:.02});
  let bumpers=0,sides=0;const surfaces=[];
  car.traverse(o=>{
    if(!o.isMesh)return;
    surfaces.push(o);
    if(/bumper|moulding|molding|rubstrip|windowseal|spoiler/i.test(o.name)&&!Array.isArray(o.material)){
      o.material=black;if(/bumper/i.test(o.name))bumpers++;if(/mould|mold|rubstrip/i.test(o.name))sides++;
    }
  });
  // Procedural fallback for monolithic imports lacking separate trim meshes.
  const trim=new THREE.Group();trim.name='ScraplineExteriorTrim';car.add(trim);
  trim.matrixAutoUpdate=false;trim.matrix.copy(car.matrixWorld).invert();
  const width=Math.min(size.x*.89,1.78),length=size.z;
  const add=(name,w,h,d,x,y,z)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),black);mesh.name=name;mesh.position.set(x,y,z);trim.add(mesh);};
  const ray=new THREE.Raycaster();
  if(!sides)for(const sign of [-1,1]){
    const y=bounds.min.y+size.y*.40;
    ray.set(new THREE.Vector3(centre.x+sign*(size.x/2+.5),y,centre.z),new THREE.Vector3(-sign,0,0));
    const hit=ray.intersectObjects(surfaces,false)[0];
    add('BlackDoorMoulding',.028,.055,length*.40,(hit?.point.x??centre.x+sign*width/2)+sign*.012,y,centre.z);
  }
  if(!bumpers)for(const sign of [-1,1]){
    const y=bounds.min.y+size.y*.26;
    ray.set(new THREE.Vector3(centre.x,y,centre.z+sign*(length/2+.5)),new THREE.Vector3(0,0,-sign));
    const hit=ray.intersectObjects(surfaces,false)[0];
    add('BlackBumperStrip',width,.105,.075,centre.x,y,(hit?.point.z??centre.z+sign*length/2)+sign*.025);
  }
}
