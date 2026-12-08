import {applyBMWFactorySurfaces} from './bmwFactorySurfaces.js';
import {applyBodyBumpers} from './bodyBumpers.js';
import * as T from 'three';
import {modularSetup} from './modularStyles.js';
import {groundVehicle} from './carDetails.js';
const states=new WeakMap();
export function bodyKitFrame(car){
 car.updateWorldMatrix(true,true);const inverse=car.matrixWorld.clone().invert(),bounds=new T.Box3(),paintBounds=new T.Box3();
 car.traverse(o=>{if(!o.isMesh||o.userData.isLivery||o.isSkinnedMesh||/racer|driver|shadow|CustomRim|Kit|Modular|EngineAssembly/i.test(o.name))return;for(let p=o.parent;p&&p!==car;p=p.parent)if(/Kit|Modular|EngineAssembly|Racer|Driver/.test(p.name))return;o.geometry.computeBoundingBox();const box=o.geometry.boundingBox.clone().applyMatrix4(inverse.clone().multiply(o.matrixWorld));bounds.union(box);if((Array.isArray(o.material)?o.material:[o.material]).some(m=>/bodypaint|body.paint|carpaint/i.test(m.name)))paintBounds.union(box);});
 return {bounds,paintBounds,size:bounds.getSize(new T.Vector3()),center:bounds.getCenter(new T.Vector3())};
}
// Closed, bevelled profile sweeps: actual surfaces with tapered ends and depth.
export function skirtGeometry(length,depth,height){
 const shape=new T.Shape();shape.moveTo(-depth*.4,0);shape.quadraticCurveTo(-depth*.48,height*.65,0,height);shape.quadraticCurveTo(depth*.48,height*.7,depth*.5,height*.15);shape.lineTo(depth*.42,-height*.12);shape.quadraticCurveTo(0,-height*.3,-depth*.4,0);
 const geo=new T.ExtrudeGeometry(shape,{depth:length,steps:20,bevelEnabled:true,bevelSize:height*.08,bevelThickness:height*.08,bevelSegments:2,curveSegments:8});geo.translate(0,0,-length/2);const p=geo.attributes.position;
 for(let i=0;i<p.count;i++){const z=p.getZ(i),t=Math.abs(z)/(length/2),taper=1-.35*t*t;p.setXYZ(i,p.getX(i)*taper,p.getY(i)*(1-.25*t*t),z);}geo.computeVertexNormals();return geo;
}
export function lipGeometry(width,reach,unit=1){const s=new T.Shape(),w=width/2;s.moveTo(-w*.86,-reach*.28);s.quadraticCurveTo(-w*1.02,-reach*.08,-w,.38*reach);s.quadraticCurveTo(0,reach,w,.38*reach);s.quadraticCurveTo(w*1.02,-reach*.08,w*.86,-reach*.28);s.quadraticCurveTo(0,-reach*.12,-w*.86,-reach*.28);const g=new T.ExtrudeGeometry(s,{depth:.025*unit,bevelEnabled:true,bevelSize:.008*unit,bevelThickness:.008*unit,bevelSegments:2,curveSegments:24});g.rotateX(-Math.PI/2);return g;}
function destroy(root){for(const o of [...root.children]){o.removeFromParent();o.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose();}});}}
export function applyBodyKit(car,value,paint='#dfded8'){
 if(!car?.userData.preparedAsset)return false;applyBMWFactorySurfaces(car,value,paint);let s=states.get(car);if(!s){const frame=bodyKitFrame(car),root=new T.Group();root.name='VehicleBodyKit';root.position.set(frame.center.x,frame.bounds.min.y,frame.center.z);car.add(root);const rig=car.getObjectByName('ScraplineWheelRig');if(rig&&car.userData.vehicleId==='bmw-e36'){const calipers=[];car.traverse(o=>{if(o.isMesh&&/caliper/i.test(o.name))calipers.push(o);});for(const o of calipers)rig.attach(o);}s={...frame,root,rig,baseY:rig?.position.y||0,key:null};states.set(car,s);}const setup=modularSetup(value),key=JSON.stringify([setup,paint,car.userData.wheelStyle]);if(s.key===key)return true;s.key=key;destroy(s.root);
 const {x:w,y:h,z:l}=s.size,unit=l/4.3,mountY=Math.max(.16*unit,s.paintBounds.isEmpty()?.19*unit:s.paintBounds.min.y-s.bounds.min.y+.01*unit),paintMat=()=>new T.MeshStandardMaterial({name:'BodyKitPaint',color:paint,roughness:.32,metalness:.17}),carbon=()=>new T.MeshStandardMaterial({name:'BodyKitCarbon',color:'#141a21',roughness:.38,metalness:.2});
 const add=(name,geo,mat,x,y,z)=>{const m=new T.Mesh(geo,mat);m.name=name;m.position.set(x,y,z);s.root.add(m);return m;};
 applyBodyBumpers(car,setup,paint);
 const fitted=car.userData.vehicleId==='bmw-e36';
 if(!fitted&&setup.front!=='original'&&setup.front!=='touring')add('KitFrontSplitter',lipGeometry(w*.91,unit*(['track','circuit'].includes(setup.front)?.27:.14),unit),carbon(),0,mountY,l*.487);
 if(!fitted&&setup.rear!=='original'&&setup.rear!=='touring'){const m=add('KitRearDiffuser',lipGeometry(w*.74,unit*.24,unit),setup.rear==='sport'?paintMat():carbon(),0,mountY,-l*.48);m.rotation.y=Math.PI;if(['track','circuit'].includes(setup.rear))for(const x of [-.32,-.12,.12,.32]){const shape=new T.Shape();shape.moveTo(-.17*unit,0);shape.lineTo(.14*unit,.08*unit);shape.quadraticCurveTo(.16*unit,-.07*unit,.05*unit,-.10*unit);shape.lineTo(-.17*unit,-.035*unit);shape.closePath();const g=new T.ExtrudeGeometry(shape,{depth:.018*unit,bevelEnabled:true,bevelSize:.004*unit,bevelThickness:.003*unit,bevelSegments:2});g.rotateY(Math.PI/2);add('KitDiffuserFin',g,carbon(),x*w,mountY,-l*.48);}}
 if(!fitted&&setup.skirts!=='original')for(const side of [-1,1])add('KitSideSkirt',skirtGeometry(l*.43,(setup.skirts==='track'?.055:.035)*unit,(setup.skirts==='track'?.045:.03)*unit),setup.skirts==='track'?carbon():paintMat(),side*w*.485,mountY+.015*unit,0);
 if(s.rig){s.rig.position.y=s.baseY-(setup.height/1000+(car.userData.factoryRideHeight||0))/car.getWorldScale(new T.Vector3()).y;groundVehicle(car,.006);}car.userData.modular=setup;return true;
}
