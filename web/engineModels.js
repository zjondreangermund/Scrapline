import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {engineSetup,engineSwap,engineBuildKey} from './engineUpgrades.js';
const states=new WeakMap();
// Original, separate low-poly engine component models, in metres. No downloaded
// geometry is claimed to be an exact factory CAD engine.
export function createEngineAssembly(mods,swap){
 const s=engineSetup(mods),root=new T.Group();root.name='EngineAssembly';root.userData.layout=swap?.layout||'inline-four';root.userData.engineName=swap?.name||'Original inline-four';
 const metal=new T.MeshStandardMaterial({name:'EngineAluminium',color:'#a8aeb4',roughness:.42,metalness:.65}),black=new T.MeshStandardMaterial({name:'EngineRubber',color:'#1c2329',roughness:.85}),red=new T.MeshStandardMaterial({name:'EngineAnodized',color:'#a83035',roughness:.4,metalness:.35}),steel=new T.MeshStandardMaterial({name:'EngineSteel',color:'#626f7a',roughness:.4,metalness:.7});
 const add=(name,g,m,x,y,z,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(g,m);o.name=name;o.position.set(x,y,z);o.rotation.set(rx,ry,rz);root.add(o);return o;};
 const box=(name,w,h,d,x,y,z,m)=>add(name,new RoundedBoxGeometry(w,h,d,2,Math.min(.025,h*.2,d*.2)),m,x,y,z);
 const tube=(name,points,r,m)=>add(name,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),12,r,8,false),m,0,0,0);
 const vr6=swap?.layout==='vr6',six=swap?.layout==='turbo-six',cylinders=vr6||six?6:4;
 box('EngineBlock',six?1.04:.72,.24,.36,0,-.04,0,metal);box('Sump',six?.94:.62,.09,.30,0,-.205,0,steel);box('CylinderHead',six?1.07:.75,.10,.37,0,.13,0,metal);
 const cover=box('ValveCover',six?1.08:.76,.10,vr6?.39:.32,0,.235,0,['k20','b16'].includes(swap?.layout)?red:black);cover.userData.part='internals';
 for(let i=0;i<cylinders;i++){const x=(i-(cylinders-1)/2)*(vr6?.115:.17),z=vr6?(i%2?.045:-.045):0;
  add('Piston_'+(i+1),new T.CylinderGeometry(.06,.06,.07,12),metal,x,.065,z);add('ConnectingRod_'+(i+1),new T.CylinderGeometry(.014,.014,.13,8),steel,x,-.035,z);
  box('CoverRib_'+i,.025,.018,.28,x,.294,0,metal);
  tube('ExhaustHeader_'+i,[[x,.10,-.18],[x,.08,-.30],[x*.45,-.08,-.35],[.23,-.13,-.31]],.021,s.exhaust==='race'?metal:steel);
 }
 for(const z of [-.09,.09]){add('Camshaft',new T.CylinderGeometry(.018,.018,.63,10),steel,0,.165,z,0,0,Math.PI/2);for(let i=0;i<4;i++)add('CamLobe',new T.CylinderGeometry(.031,.025,.027,10),metal,-.25+i*.17,.166,z,0,0,Math.PI/2);}
 add('Crankshaft',new T.CylinderGeometry(.025,.025,.69,10),steel,0,-.11,0,0,0,Math.PI/2);
 tube('IntakePipe',[[-.40,.17,.06],[-.43,.18,.23],[-.23,.17,.29],[0,.17,.24]],.043,black);
 if(s.intake==='stock')box('FactoryAirbox',.23,.15,.22,-.45,.12,.12,black);
 else{const filter=add('ConeAirFilter',new T.CylinderGeometry(.055,.087,.19,16),s.intake==='race'?red:metal,-.44,.17,.1,0,0,Math.PI/2);filter.userData.part='intake';for(let i=0;i<7;i++)add('FilterPleat',new T.TorusGeometry(.065,.005,4,16),steel,-.52+i*.023,.17,.1,0,Math.PI/2);}
 box('IntakePlenum',.57,.12,.13,0,.13,.23,metal);box('FuelRail',.60,s.fuel==='race'?.043:.025,.028,0,.19,.19,s.fuel==='stock'?steel:red);
 for(let i=0;i<cylinders;i++)add('Injector',new T.CylinderGeometry(.014,.014,.07,8),black,(i-(cylinders-1)/2)*(vr6?.11:.17),.13,.18);
 box('ECU',.16,.035,.115,.45,.12,-.13,s.ecu==='stock'?black:metal);for(let i=0;i<4;i++)box('ECUConnector',.018,.02,.025,.40+i*.028,.11,-.055,black);
 box('RadiatorCore',.87,s.cooling==='race'?.28:.23,.055,0,-.02,.36,metal);for(let i=0;i<14;i++)box('RadiatorFin',.84,.005,.012,0,-.12+i*.015,.393,steel);
 tube('CoolantHose',[[.38,.08,.32],[.43,.08,.18],[.31,.10,.13]],.021,black);
 if(s.cooling==='race'){box('OilCooler',.30,.11,.04,-.25,-.20,.38,steel);tube('OilHose',[[-.38,-.17,.37],[-.45,-.13,.21],[-.31,-.10,.11]],.013,black);}
 add('ClutchHousing',new T.CylinderGeometry(.15,.15,.11,16),steel,.43,-.07,0,0,0,Math.PI/2);add('Flywheel',new T.CylinderGeometry(.12,.12,.025,20),s.flywheel==='race'?metal:steel,.50,-.07,0,0,0,Math.PI/2);
 if(['turbo-four','turbo-six'].includes(swap?.layout)){add('TurboCompressor',new T.TorusGeometry(.068,.033,8,18,Math.PI*1.8),metal,.36,.07,-.29);add('TurboInlet',new T.CylinderGeometry(.037,.037,.075,12),black,.36,.07,-.255,Math.PI/2);tube('ChargePipe',[[.42,.10,-.28],[.51,.10,-.13],[.50,.05,.32],[.20,.06,.34]],.032,metal);}
 root.userData.components=root.children.map(o=>o.name);
 const bins=new Map();for(const o of [...root.children]){const key=o.name.replace(/_\d+$/,'')+'|'+o.material.uuid;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(o);}
 for(const objects of bins.values()){if(objects.length<2)continue;const parts=objects.map(o=>{o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();return g.applyMatrix4(o.matrix);});const mesh=new T.Mesh(mergeGeometries(parts),objects[0].material);mesh.name=objects[0].name.replace(/_\d+$/,'');root.add(mesh);parts.forEach(g=>g.dispose());for(const o of objects){o.geometry.dispose();o.removeFromParent();}}
 if(six){for(const o of root.children){if(/Camshaft|Crankshaft|IntakePlenum|FuelRail/.test(o.name))o.scale.x=1.4;}}
 return root;
}
export function applyEngineModel(car,mods){
 if(car.userData.vehicleId!=='golf-mk1')return false;
 const s=engineSetup(mods,car.userData.vehicleId),key=engineBuildKey(s);let state=states.get(car);
 if(!state){const original=car.getObjectByName('GolfMk1BlackSnow_Golf1dviglo');if(!original?.isMesh)return false;car.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(original),point=b.getCenter(new T.Vector3());state={original,auxiliary:car.getObjectByName('GolfMk1BlackSnow_etk800001'),point:car.worldToLocal(point),group:null,key:null};states.set(car,state);}
 if(state.key===key)return true;state.key=key;
 if(state.group){const geometries=new Set(),materials=new Set();state.group.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);materials.add(o.material);}});state.group.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());state.group=null;}
 const changed=key!=='stock';state.original.visible=!changed;if(state.auxiliary)state.auxiliary.visible=!changed;if(!changed)return true;
 const root=createEngineAssembly(s,engineSwap(car.userData.vehicleId,s));root.position.copy(state.point);const scale=car.getWorldScale(new T.Vector3());root.scale.set(1/scale.x,1/scale.y,1/scale.z);car.add(root);state.group=root;return true;
}
