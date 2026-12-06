import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {bikeEntry} from './world-bike-catalog.js';
export {BIKES,bikeEntry,bikeProfile} from './world-bike-catalog.js';
const draco=new DRACOLoader().setDecoderPath('/vendor/three/examples/jsm/libs/draco/gltf/').setWorkerLimit(1);
const loader=new GLTFLoader().setDRACOLoader(draco),v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),q4=()=>new T.Quaternion();
loader.register(parser=>({name:'KHR_materials_pbrSpecularGlossiness',async afterRoot(result){const converted=new Map();const meshes=[];result.scene.traverse(o=>{if(o.isMesh)meshes.push(o);});async function convert(m){if(converted.has(m))return converted.get(m);const index=parser.associations.get(m)?.materials,def=parser.json.materials?.[index],old=def?.extensions?.KHR_materials_pbrSpecularGlossiness;if(!old)return m;const material=new T.MeshStandardMaterial({name:m.name,side:m.side,transparent:m.transparent,opacity:old.diffuseFactor?.[3]??m.opacity,roughness:1-(old.glossinessFactor??.5),metalness:0});material.color.fromArray(old.diffuseFactor||[1,1,1]);if(old.diffuseTexture){material.map=await parser.getDependency('texture',old.diffuseTexture.index);material.map.colorSpace=T.SRGBColorSpace;}material.normalMap=m.normalMap;material.aoMap=m.aoMap;material.emissive.copy(m.emissive);material.emissiveMap=m.emissiveMap;converted.set(m,material);return material;}for(const o of meshes)o.material=Array.isArray(o.material)?await Promise.all(o.material.map(convert)):await convert(o.material);}}));
export async function availableBikeIds(fetcher=fetch){const {BIKES}=await import('./world-bike-catalog.js');const results=await Promise.all(BIKES.map(async b=>{try{const r=await fetcher('./motorcycles/'+b.file,{method:'HEAD',cache:'no-store'});return r.ok?b.id:null;}catch{return null;}}));return new Set(results.filter(Boolean));}
function alignBone(bone,child,target){bone.updateWorldMatrix(true,true);const pos=bone.getWorldPosition(v3()),from=child.getWorldPosition(v3()).sub(pos).normalize(),to=target.clone().sub(pos).normalize();if(from.lengthSq()<.01||to.lengthSq()<.01)return;const q=q4().setFromUnitVectors(from,to).multiply(bone.getWorldQuaternion(q4()));bone.quaternion.copy(bone.parent.getWorldQuaternion(q4()).invert().multiply(q));bone.updateWorldMatrix(true,true);}
export function jointPoint(start,target,l1,l2,pole){const delta=target.clone().sub(start),d=Math.max(.0001,Math.min(l1+l2-.0001,Math.max(Math.abs(l1-l2)+.0001,delta.length()))),axis=delta.normalize();const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a)),bend=pole.clone().sub(start);bend.addScaledVector(axis,-bend.dot(axis));if(bend.lengthSq()<1e-8)bend.set(0,0,1).addScaledVector(axis,-axis.z);return start.clone().addScaledVector(axis,a).addScaledVector(bend.normalize(),h);}
function solveLimb(a,b,c,target,pole){if(!a||!b||!c)throw Error('Racer limb bones unavailable');const start=a.getWorldPosition(v3()),mid=b.getWorldPosition(v3()),end=c.getWorldPosition(v3()),elbow=jointPoint(start,target,start.distanceTo(mid),mid.distanceTo(end),pole);alignBone(a,b,elbow);alignBone(b,c,target);}
const bounds=o=>new T.Box3().setFromObject(o,true);
function materialName(o){return (Array.isArray(o.material)?o.material:[o.material]).map(m=>m?.name||'').join(' ');}
function worldCentre(o){return bounds(o).getCenter(v3());}
function worldSize(o){return bounds(o).getSize(v3());}
function meshNamed(model,test){let result=null;model.traverse(o=>{if(o.isMesh&&test(o))result=o;});return result;}
function boneMap(rider){const bones={};rider.traverse(o=>{if(!o.isBone)return;const match=o.name.match(/(?:mixamorig\d*[:_]?)?((?:Left|Right)(?:UpLeg|Leg|Foot|ToeBase|Arm|ForeArm|Hand(?:Thumb[1-4]|Index[1-4]|Middle[1-4]|Ring[1-4]|Pinky[1-4])?)|Hips|Spine|Neck|Head)(?:_\d+)?$/i);if(match)bones[match[1]]=o;});return bones;}
export async function fitRider(root,b,model,source){
 const rider=source||(await loader.loadAsync('/assets/workshop/racer_bikecar.glb')).scene;rider.name='PrivateWorldBikeRider';rider.userData.racerResource=true;root.add(rider);const bones=boneMap(rider);
 if(!bones.Hips||!bones.Head||!bones.LeftFoot||!bones.LeftToeBase)throw Error('racer_bikecar skeleton unavailable');
 rider.updateWorldMatrix(true,true);const head=bones.Head.getWorldPosition(v3()),foot=bones.LeftFoot.getWorldPosition(v3()),fwd=bones.LeftToeBase.getWorldPosition(v3()).sub(foot);rider.rotation.y=Math.atan2(-fwd.x,-fwd.z);rider.scale.multiplyScalar((b.riderHeight||1.58)/Math.max(.01,head.distanceTo(foot)));rider.updateWorldMatrix(true,true);
 const hipTarget=root.localToWorld(v3(...b.seat).add(v3(0,.085,0))),hip=bones.Hips.getWorldPosition(v3());rider.position.add(root.worldToLocal(hipTarget.clone()).sub(root.worldToLocal(hip)));rider.updateWorldMatrix(true,true);
 if(bones.Spine&&bones.Neck)alignBone(bones.Spine,bones.Neck,root.localToWorld(v3(0,b.seat[1]+(b.atv?.49:.42),b.seat[2]-(b.atv?.23:b.torsoReach??(b.id==='r6-2015'?.54:.52)))));
 const contacts=[];
 for(const [side,sign] of [['Left',-1],['Right',1]]){
  const authored=null;
  const hand=authored?root.worldToLocal(authored.getWorldPosition(v3())):v3(sign*b.grip[0],b.grip[1],b.grip[2]);
  const foot=v3(sign*b.peg[0],b.peg[1]+.055,b.peg[2]+.035),elbow=v3(sign*.48,b.grip[1]-.20,.12),knee=v3(sign*(b.atv?.43:.33),b.seat[1]-.20,-.13);
  solveLimb(bones[side+'Arm'],bones[side+'ForeArm'],bones[side+'Hand'],root.localToWorld(hand.clone()),root.localToWorld(elbow.clone()));
  solveLimb(bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'],root.localToWorld(foot.clone()),root.localToWorld(knee.clone()));
  alignBone(bones[side+'Foot'],bones[side+'ToeBase'],root.localToWorld(foot.clone().add(v3(0,0,-.18))));
  const palm=new T.Object3D();palm.name=side+'GripContact';const middle=bones[side+'HandMiddle1'];palm.position.set(0,(middle?.position.y||8)*.7,1.2);bones[side+'Hand'].add(palm);
  // Curl each finger around the grip rather than leaving the exported flat hand.
  for(const finger of ['Index','Middle','Ring','Pinky'])for(const [joint,angle] of [[1,.45],[2,1.05],[3,.75]]){const bone=bones[side+'Hand'+finger+joint];if(bone)bone.quaternion.multiply(q4().setFromAxisAngle(v3(1,0,0),angle));}
  contacts.push({side,hand,foot,elbow,knee,authored,palm,currentHand:hand.clone(),currentFoot:foot.clone()});
 }
 rider.userData.contacts=contacts;rider.userData.bones=bones;rider.userData.spineBase=bones.Spine.quaternion.clone();rider.userData.spineForward=v3(1,0,0).applyQuaternion(bones.Spine.parent.getWorldQuaternion(q4()).invert());rider.userData.spineAxis=v3(0,1,0).applyQuaternion(bones.Spine.parent.getWorldQuaternion(q4()).invert());return rider;
}
// Split combined rim/brake exports by actual triangle location; preserve every
// triangle, attribute and material. This also separates the ATV's merged rear wheel.
export function splitMesh(mesh,root,classify){const geo=mesh.geometry,pos=geo.getAttribute('position'),index=geo.index?.array||Array.from({length:pos.count},(_,i)=>i),groups=new Map(),point=v3();mesh.updateWorldMatrix(true,false);root.updateWorldMatrix(true,false);
 for(let i=0;i<index.length;i+=3){point.set(0,0,0);for(let j=0;j<3;j++)point.add(v3().fromBufferAttribute(pos,index[i+j]));point.multiplyScalar(1/3).applyMatrix4(mesh.matrixWorld);root.worldToLocal(point);const group=classify(point);if(!groups.has(group))groups.set(group,[]);groups.get(group).push(index[i],index[i+1],index[i+2]);}
 const result=new Map();for(const [key,indices] of groups){const part=new T.BufferGeometry(),vertices=[...new Set(indices)],remap=new Map(vertices.map((v,i)=>[v,i]));const compact=attribute=>{const source=attribute.isInterleavedBufferAttribute?attribute.data.array:attribute.array,stride=attribute.isInterleavedBufferAttribute?attribute.data.stride:attribute.itemSize,offset=attribute.isInterleavedBufferAttribute?attribute.offset:0,array=new source.constructor(vertices.length*attribute.itemSize);for(const [i,old] of vertices.entries())for(let c=0;c<attribute.itemSize;c++)array[i*attribute.itemSize+c]=source[old*stride+offset+c];return new T.BufferAttribute(array,attribute.itemSize,attribute.normalized);};for(const [name,attribute] of Object.entries(geo.attributes))part.setAttribute(name,compact(attribute));for(const [name,attributes] of Object.entries(geo.morphAttributes))part.morphAttributes[name]=attributes.map(compact);part.morphTargetsRelative=geo.morphTargetsRelative;part.setIndex(indices.map(i=>remap.get(i)));part.computeBoundingBox();part.computeBoundingSphere();const child=new T.Mesh(part,mesh.material);child.name=mesh.name+'_'+key;child.position.copy(mesh.position);child.quaternion.copy(mesh.quaternion);child.scale.copy(mesh.scale);mesh.parent.add(child);result.set(key,child);}mesh.removeFromParent();return result;
}
function hub(root,parts,name,front,radius,center){const spin=new T.Group(),steer=new T.Group();steer.name=name+'Steer';spin.name=name+'Spin';steer.position.copy(center);root.add(steer);steer.add(spin);root.updateWorldMatrix(true,true);for(const part of parts)spin.attach(part);return {bone:spin,axis:v3(1,0,0),radius,steer:front?steer:null,base:spin.quaternion.clone(),angle:0};}
function prepareWheels(root,model,b){const wheels=[],steering=[];
 if(b.wheelNodes){
  for(const [i,name] of b.wheelNodes.entries()){const tyre=model.getObjectByName(name);if(!tyre?.isMesh)throw Error('Uploaded wheel unavailable: '+name);const parts=[tyre,...(b.rimNodes?.[i]||[]).map(n=>model.getObjectByName(n)).filter(Boolean)],w=hub(root,parts,'BikeWheel'+i,i===0,worldSize(tyre).y/2,root.worldToLocal(worldCentre(tyre)));wheels.push(w);if(w.steer)steering.push({node:w.steer,base:w.steer.quaternion.clone(),axis:v3(0,1,0)});}
  const handle=new T.Group();handle.position.set(0,b.grip[1],b.grip[2]);root.add(handle);root.updateWorldMatrix(true,true);for(const name of b.barNodes||[]){const part=model.getObjectByName(name);if(part)handle.attach(part);}steering.push({node:handle,base:handle.quaternion.clone(),axis:v3(0,1,0)});return {wheels,steering};
 }
 const tyres=b.atv?['Object_6','Object_12','Object_7'].map(n=>model.getObjectByName(n)):[meshNamed(model,o=>/fronttyre|Wheel_F.*tyres/i.test(materialName(o)+' '+o.name)),meshNamed(model,o=>/backtyre|Wheel_B.*tyres/i.test(materialName(o)+' '+o.name))];
 // Suzuki uses one shared tyre material, so names take priority.
 if(b.id==='gsxr750'){tyres[0]=model.getObjectByName('Wheel_F_tyres');tyres[1]=model.getObjectByName('Wheel_B_tyres');}
 if(b.id==='hayabusa'){tyres[0]=model.getObjectByName('Wheel_F_pivot_tyres');tyres[1]=model.getObjectByName('Wheel_B_Motion_pivot_tyres');}
 if(tyres.some(t=>!t))throw Error('Motorcycle tyre meshes unavailable');
 if(b.atv){const mesh=model.getObjectByName('Object_2'),rear=splitMesh(mesh,root,p=>p.x<-.22&&p.z>.38&&p.y<.65?'wheel':'body').get('wheel');if(!rear)throw Error('ATV rear tyre unavailable');tyres.push(rear);}
 const centers=tyres.map(t=>root.worldToLocal(worldCentre(t))),parts=tyres.map(t=>[t]);
 if(b.id==='gsxr750'||b.id==='hayabusa'){for(const [i,name] of (b.id==='gsxr750'?['Wheel_F_rims','Wheel_B_rims']:['Wheel_F_pivot_rims','Wheel_B_pivot_rims']).entries()){const rim=model.getObjectByName(name);if(rim)parts[i].push(rim);}}
 else if(!b.atv){const combined=[];model.traverse(o=>{if(o.isMesh&&/mat_(?:rim|brake)/i.test(materialName(o)))combined.push(o);});for(const mesh of combined){const split=splitMesh(mesh,root,p=>p.z<(centers[0].z+centers[1].z)/2?0:1);for(const [i,part] of split)parts[i].push(part);}}
 for(let i=0;i<parts.length;i++){if(b.atv){for(const part of parts[i]){const paint=part.material.clone();paint.name='BansheeWheelRubber';paint.color.set('#1b2024');paint.roughness=.9;paint.metalness=.08;part.material=paint;}}const front=b.atv?i<2:i===0,w=hub(root,parts[i],'BikeWheel'+i,front,worldSize(tyres[i]).y/2,centers[i]);wheels.push(w);if(w.steer)steering.push({node:w.steer,base:w.steer.quaternion.clone(),axis:v3(0,1,0)});}
 if(b.atv){const source=model.getObjectByName('Object_5'),bar=source&&splitMesh(source,root,p=>p.y>.73&&p.z<0?'bar':'frame').get('bar');if(bar){const handle=new T.Group();handle.position.set(0,b.grip[1],b.grip[2]);root.add(handle);root.updateWorldMatrix(true,true);handle.attach(bar);steering.push({node:handle,base:handle.quaternion.clone(),axis:v3(0,1,0)});}}
 if(!b.atv){const cockpit=meshNamed(model,o=>/mat_cockpit/.test(materialName(o)));if(cockpit){const steer=new T.Group();steer.position.set(0,b.grip[1],b.grip[2]);root.add(steer);root.updateWorldMatrix(true,true);steer.attach(cockpit);steering.push({node:steer,base:steer.quaternion.clone(),axis:v3(0,1,0)});}}
 return {wheels,steering};
}
export function spinBike(rig,travel){for(const wheel of rig?.wheels||[]){wheel.angle=(wheel.angle-travel/Math.max(.15,wheel.radius))%(Math.PI*2);wheel.bone.quaternion.copy(wheel.base).multiply(q4().setFromAxisAngle(wheel.axis,wheel.angle));}}
export function bikeLean(b,steer,speed,direction=1){return b?.atv||speed<1.5?0:Math.max(-.48,Math.min(.48,steer*direction*Math.min(.48,speed*.035)));}
export function steerBike(rig,angle){if(!rig||Math.abs(angle-(rig.steerAngle??Infinity))<.001)return;rig.steerAngle=angle;for(const s of rig.steering)s.node.quaternion.copy(q4().setFromAxisAngle(s.axis,angle).multiply(s.base));rig.assembly.updateWorldMatrix(true,true);const bones=rig.rider.userData.bones;bones.Spine.quaternion.copy(q4().setFromAxisAngle(rig.rider.userData.spineAxis,angle*.7).multiply(q4().setFromAxisAngle(rig.rider.userData.spineForward,-Math.abs(angle)*.6)).multiply(rig.rider.userData.spineBase));rig.assembly.updateWorldMatrix(true,true);
 for(const c of rig.rider.userData.contacts){let hand;if(c.authored)hand=c.authored.getWorldPosition(v3());else{hand=c.hand.clone().sub(rig.steerCenter).applyAxisAngle(v3(0,1,0),angle).add(rig.steerCenter);rig.assembly.localToWorld(hand);}c.currentHand=rig.assembly.worldToLocal(hand.clone());poseGrip(rig,c,hand,angle);}
}
// Orient the palm to the moving handlebar, then solve to the wrist offset.
function poseGrip(rig,c,target,angle){
 const bones=rig.rider.userData.bones,hand=bones[c.side+'Hand'];
 const basis=new T.Matrix4().makeBasis(v3(-1,0,0),v3(0,-.12,-1).normalize(),v3(0,-1,.12).normalize());
 const local=q4().setFromAxisAngle(v3(0,1,0),angle).multiply(q4().setFromRotationMatrix(basis)),world=rig.assembly.getWorldQuaternion(q4()).multiply(local);
 const scale=hand.getWorldScale(v3()),offset=c.palm.position.clone().multiply(scale).applyQuaternion(world),wrist=target.clone().sub(offset);
 solveLimb(bones[c.side+'Arm'],bones[c.side+'ForeArm'],hand,wrist,rig.assembly.localToWorld(c.elbow.clone()));
 hand.quaternion.copy(hand.parent.getWorldQuaternion(q4()).invert().multiply(world));hand.updateWorldMatrix(true,true);
}
// A small speed hysteresis avoids tapping the foot up/down while creeping.
export function updateBikeRider(rig,speed,dt,groundHeight=()=>0){
 if(!rig)return;const b=rig.bike;if(b.atv)return;
 speed=Math.abs(speed);rig.supportDown=rig.supportDown===undefined?speed<.65:rig.supportDown?speed<1.1:speed<.4;
 const before=rig.supportBlend||0,goal=rig.supportDown?1:0;
 if(before===0&&goal===0)return; // Once riding, steering alone owns the hand pose.
 rig.assembly.parent.updateWorldMatrix(true,false);
 const host=rig.assembly.parent.matrixWorld,steering=rig.steerAngle||0;
 if(before===goal&&rig.supportHost?.equals(host)&&rig.supportSteer===steering)return;
 (rig.supportHost||=new T.Matrix4()).copy(host);rig.supportSteer=steering;
 rig.supportBlend=before+(goal-before)*(1-Math.exp(-Math.max(0,Math.min(.1,dt))*12));
 if(Math.abs(goal-rig.supportBlend)<.001)rig.supportBlend=goal;
 // Tip gently onto the left support foot. Both wheel contacts stay near ground.
 rig.assembly.rotation.z=.045*rig.supportBlend;rig.assembly.updateWorldMatrix(true,true);
 const bones=rig.rider.userData.bones;
 for(const c of rig.rider.userData.contacts){
  const target=c.foot.clone(),amount=c.side==='Left'?rig.supportBlend:0;
  if(amount){const ground=rig.assembly.localToWorld(v3(-Math.max(.30,b.peg[0]+.10),0,b.seat[2]-.06));ground.y=groundHeight(ground.x,ground.z)+.085;rig.assembly.worldToLocal(ground);target.lerp(ground,amount);}
  const knee=c.knee.clone();if(amount)knee.lerp(v3(-.32,b.seat[1]-.40,b.seat[2]-.20),amount);
  solveLimb(bones[c.side+'UpLeg'],bones[c.side+'Leg'],bones[c.side+'Foot'],rig.assembly.localToWorld(target.clone()),rig.assembly.localToWorld(knee));
  alignBone(bones[c.side+'Foot'],bones[c.side+'ToeBase'],rig.assembly.localToWorld(target.clone().add(v3(-.05*amount,0,-.18))));
  c.currentFoot.copy(target);
 }
 // Body/arm matrices have moved with the balance lean. Keep both palms on bars.
 const angle=rig.steerAngle||0;rig.steerAngle=Infinity;steerBike(rig,angle);
}
function bakeVehicleSkin(model){model.updateWorldMatrix(true,true);const skins=[];model.traverse(o=>{if(o.isSkinnedMesh)skins.push(o);});for(const mesh of skins){const geo=mesh.geometry.clone(),position=geo.getAttribute('position'),normal=geo.getAttribute('normal'),indices=geo.getAttribute('skinIndex'),weights=geo.getAttribute('skinWeight'),boneMatrix=new T.Matrix4(),skinMatrix=new T.Matrix4(),p=v3(),n=v3();for(let i=0;i<position.count;i++){mesh.getVertexPosition(i,p);position.setXYZ(i,p.x,p.y,p.z);if(normal){skinMatrix.elements.fill(0);for(let k=0;k<4;k++){const weight=weights.getComponent(i,k);if(!weight)continue;const index=indices.getComponent(i,k);boneMatrix.multiplyMatrices(mesh.skeleton.bones[index].matrixWorld,mesh.skeleton.boneInverses[index]);for(let j=0;j<16;j++)skinMatrix.elements[j]+=weight*boneMatrix.elements[j];}skinMatrix.premultiply(mesh.bindMatrixInverse).multiply(mesh.bindMatrix);n.fromBufferAttribute(normal,i).transformDirection(skinMatrix);normal.setXYZ(i,n.x,n.y,n.z);}}geo.deleteAttribute('skinIndex');geo.deleteAttribute('skinWeight');geo.computeBoundingBox();geo.computeBoundingSphere();const replacement=new T.Mesh(geo,mesh.material);replacement.name=mesh.name;replacement.position.copy(mesh.position);replacement.quaternion.copy(mesh.quaternion);replacement.scale.copy(mesh.scale);mesh.parent.add(replacement);for(const child of [...mesh.children])replacement.add(child);mesh.removeFromParent();}}
export async function assembleBike(root,b,model,riderSource){
 bakeVehicleSkin(model);const assembly=new T.Group();assembly.name='SharedWorldMotorcycle';assembly.userData.vehicleId=b.id;const tilt=new T.Group(),pivot=new T.Group();pivot.rotation.y=b.yaw;pivot.add(model);tilt.add(pivot);assembly.add(tilt);
 const stands=[];model.traverse(o=>{if(o.isMesh&&/mat_bikes_stand/i.test(materialName(o)))stands.push(o);});for(const o of stands)o.removeFromParent();assembly.updateWorldMatrix(true);
 let box=bounds(pivot),size=box.getSize(v3());pivot.scale.setScalar(b.length/Math.max(size.x,size.z));assembly.updateWorldMatrix(true,true);box=bounds(pivot);const center=box.getCenter(v3());pivot.position.add(v3(-center.x,-box.min.y,-center.z));assembly.updateWorldMatrix(true,true);
 // The Yamaha uploads are on paddock stands. Level the actual tyre contacts.
 if(b.id.startsWith('r')){const front=meshNamed(model,o=>/mat_fronttyre/.test(materialName(o))),rear=meshNamed(model,o=>/mat_backtyre/.test(materialName(o)));if(front&&rear){const f=bounds(front),r=bounds(rear),fc=f.getCenter(v3()),rc=r.getCenter(v3());tilt.rotation.x=Math.atan2(r.min.y-f.min.y,rc.z-fc.z);assembly.updateWorldMatrix(true,true);tilt.position.y-=Math.min(bounds(front).min.y,bounds(rear).min.y);assembly.updateWorldMatrix(true,true);}}
 const {wheels,steering}=prepareWheels(assembly,model,b);const rider=await fitRider(assembly,b,model,riderSource);root.add(assembly);const rig={assembly,pivot,tilt,rider,model,wheels,steering,bike:b,steerCenter:v3(0,b.grip[1],b.grip[2])};steerBike(rig,0);return rig;
}
export const loadWorldGltf=url=>loader.loadAsync(url);
export async function loadBike(root,b){if(!bikeEntry(b.id))throw Error('Unsupported motorcycle');const g=await loader.loadAsync('./motorcycles/'+b.file);try{return await assembleBike(root,b,g.scene);}catch(e){disposeBike({assembly:g.scene});throw e;}}
export function disposeBike(rig){if(!rig)return;const geos=new Set(),mats=new Set(),textures=new Set();rig.assembly.traverse(o=>{if(o.geometry)geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});rig.assembly.removeFromParent();for(const x of geos)x.dispose();for(const x of mats)x.dispose();for(const x of textures){x.source?.data?.close?.();x.dispose();}}

export function riderContactErrors(rig){rig.assembly.updateWorldMatrix(true,true);return rig.rider.userData.contacts.map(c=>{const bones=rig.rider.userData.bones;return {side:c.side,hand:(c.palm||bones[c.side+'Hand']).getWorldPosition(v3()).distanceTo(rig.assembly.localToWorld(c.currentHand.clone())),foot:bones[c.side+'Foot'].getWorldPosition(v3()).distanceTo(rig.assembly.localToWorld((c.currentFoot||c.foot).clone()))};});}
