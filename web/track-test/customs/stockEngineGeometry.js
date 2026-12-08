import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {pistonMesh,rodMesh,machinedDisc} from './engineCastingMeshes.js';
import {turboVolute,loftCover} from './engineFamilyMeshes.js';
// Original component geometry for stock engines absent from imported vehicles.
// Repeated cast parts are batched by component/material, not by entire engine.
export function createStockEngine(spec){
 const root=new T.Group();root.name='EngineAssembly';root.userData={layout:spec.layout,engineName:spec.name,generatedStock:true};
 const mat={cast:new T.MeshStandardMaterial({name:'StockCastAluminium',color:'#9fa6aa',metalness:.65,roughness:.43}),steel:new T.MeshStandardMaterial({name:'StockMachinedSteel',color:'#66717a',metalness:.85,roughness:.28}),black:new T.MeshStandardMaterial({name:'StockPolymer',color:'#1b2024',roughness:.62}),cover:new T.MeshStandardMaterial({name:'StockEngineCover',color:spec.color,metalness:.32,roughness:.5}),header:new T.MeshStandardMaterial({name:'StockHeaderSteel',color:'#9a8264',metalness:.78,roughness:.38})};
 const layout=spec.layout,flat=layout.includes('flat-six'),vee=/v6|v8|v10/.test(layout),pushrod=layout==='pushrod-v8',rotary=layout==='rotary',vr=layout==='vr6',cylinders=rotary?0:layout.includes('v10')?10:layout.includes('v8')?8:flat||layout.includes('six')||layout.includes('v6')||vr?6:layout.includes('five')?5:4;
 const rows=vee||flat?2:1,perRow=cylinders/rows,spacing=.15,length=rotary?.48:perRow*spacing+.10,bins=new Map();
 root.userData.cylinders=cylinders;root.userData.rotors=rotary?2:0;
 function add(name,g,m,pos=[0,0,0],rotation=[0,0,0],bank=null){
  const matrix=new T.Matrix4().compose(new T.Vector3(...pos),new T.Quaternion().setFromEuler(new T.Euler(...rotation)),new T.Vector3(1,1,1));
  if(bank!==null){const a=flat?(bank?Math.PI/2:-Math.PI/2):(bank?.62:-.62);matrix.premultiply(new T.Matrix4().makeRotationX(a));matrix.premultiply(new T.Matrix4().makeTranslation(0,0,bank?.11:-.11));}
  const geometry=g.index?g.toNonIndexed():g.clone();g.dispose();geometry.applyMatrix4(matrix);const key=name+'|'+m.uuid;if(!bins.has(key))bins.set(key,{name,m,parts:[]});bins.get(key).parts.push(geometry);
 }
 const box=(name,size,pos,m=mat.cast,bank=null)=>add(name,new RoundedBoxGeometry(...size,2,Math.min(...size)*.13),m,pos,[0,0,0],bank);
 const cyl=(name,r,d,pos,m=mat.steel,axis='y',bank=null)=>add(name,new T.CylinderGeometry(r,r,d,20),m,pos,axis==='x'?[0,0,Math.PI/2]:axis==='z'?[Math.PI/2,0,0]:[0,0,0],bank);
 const tube=(name,points,r,m=mat.black,bank=null)=>add(name,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),12,r,7,false),m,[0,0,0],[0,0,0],bank);
 function casting(name,y,h,width,bank){const s=new T.Shape(),x=length/2,z=width/2,r=.03;s.moveTo(-x+r,-z);s.lineTo(x-r,-z);s.quadraticCurveTo(x,-z,x,-z+r);s.lineTo(x,z-r);s.quadraticCurveTo(x,z,x-r,z);s.lineTo(-x+r,z);s.quadraticCurveTo(-x,z,-x,z-r);s.lineTo(-x,-z+r);s.quadraticCurveTo(-x,-z,-x+r,-z);for(let i=0;i<perRow;i++){const p=new T.Path();p.absarc((i-(perRow-1)/2)*spacing,vr?(i%2?.035:-.035):0,.051,0,Math.PI*2,true);s.holes.push(p);}const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:1,curveSegments:12});g.translate(0,0,-h/2);g.rotateX(-Math.PI/2);add(name,g,mat.cast,[0,y,0],[0,0,0],bank);}
 if(rotary){
  // Epitrochoid-like two-lobed housings and separately selectable rotors.
  for(let i=0;i<2;i++){
   const shape=new T.Shape();for(let j=0;j<=64;j++){const a=j/64*Math.PI*2,r=.17+.018*Math.cos(2*a),p=[Math.cos(a)*r,Math.sin(a)*r];if(j)shape.lineTo(...p);else shape.moveTo(...p);}const hole=new T.Path();hole.absellipse(0,0,.105,.072,0,Math.PI*2,true,0);shape.holes.push(hole);
   const g=new T.ExtrudeGeometry(shape,{depth:.115,bevelEnabled:true,bevelSize:.007,bevelThickness:.007,bevelSegments:2,curveSegments:20});g.rotateY(Math.PI/2);add('RotorHousing',g,mat.cast,[(i-.5)*.15,0,0]);
   cyl('RotorEndplate',.185,.016,[(i-.5)*.15-.018,0,0],mat.steel,'x');
   const triangle=new T.Shape();for(let j=0;j<3;j++){const a=j*Math.PI*2/3,p=[Math.cos(a)*.10,Math.sin(a)*.10];if(j)triangle.lineTo(...p);else triangle.moveTo(...p);}triangle.closePath();const rotor=new T.ExtrudeGeometry(triangle,{depth:.08,bevelEnabled:true,bevelSize:.018,bevelThickness:.008,bevelSegments:3});rotor.rotateY(Math.PI/2);add('Rotor',rotor,mat.steel,[(i-.5)*.15,0,0]);
  }cyl('EccentricShaft',.02,.47,[0,0,0],mat.steel,'x');
 }else{
  if(vee||flat)box('Crankcase',[length,.17,.31],[0,-.10,0]);
  for(let row=0;row<rows;row++){
   const bank=vee||flat?row:null;casting('EngineBlock',0,.19,vr?.30:.24,bank);casting('CylinderHead',.14,.10,vr?.34:.28,bank);casting('HeadGasket',.087,.006,vr?.32:.27,bank);
   const cover=loftCover('k20');cover.scale((length+.02)/.76,1,(vr?.34:pushrod?.18:.29)/.38);add('ValveCover',cover,mat.cover,[0,.228,0],[0,0,0],bank);for(const side of [-1,1])box('CoverRib',[length*.85,.008,.008],[0,.285,side*.08],mat.steel,bank);
   const camCount=pushrod?0:layout==='inline-four'||layout==='diesel-four'?1:2;
   for(let cam=0;cam<camCount;cam++)cyl('Camshaft',.012,length-.04,[0,.192,(cam-(camCount-1)/2)*.09],mat.steel,'x',bank);
   for(let i=0;i<perRow;i++){
    const x=(i-(perRow-1)/2)*spacing,z=vr?(i%2?.035:-.035):0;
    add('Piston',pistonMesh(.049,.065,'stock'),mat.cast,[x,.022,z],[0,0,0],bank);add('ConnectingRod',rodMesh(.012,'stock'),mat.steel,[x,-.06,z],[0,0,0],bank);
    cyl(layout==='diesel-four'?'GlowPlug':'IgnitionCoil',.016,.030,[x,.278,z],mat.black,'y',bank);cyl('FuelInjector',.012,.055,[x,.12,.17],mat.black,'y',bank);
    for(const side of [-1,1]){cyl('ValveStem',.004,.07,[x,.15,z+side*.05],mat.steel,'y',bank);cyl('ValveSpring',.008,.028,[x,.178,z+side*.05],mat.steel,'y',bank);box('CoverFastener',[.011,.009,.011],[x,.274,side*.117],mat.steel,bank);}
    if(pushrod)for(const side of [-1,1])cyl('Pushrod',.004,.20,[x,.095,side*.075],mat.steel,'y',bank);
    tube('ExhaustHeader',[[x,.12,-.14],[x,.09,-.25],[x,-.10,-.29],[length*.34,-.16,-.30]],.018,mat.header,bank);
    tube('IntakeRunner',[[x,.15,.14],[x,.18,.23],[x,.24,.23]],.026,mat.cast,bank);
   }
   tube('FuelRail',[[-length*.44,.17,.17],[length*.44,.17,.17]],.009,mat.steel,bank);
  }
  cyl('Crankshaft',.022,length+.08,[0,-.15,0],mat.steel,'x');if(pushrod)cyl('Camshaft',.012,length,[0,.04,0],mat.steel,'x');
  for(let i=0;i<perRow;i++)cyl('Crankshaft',.046,.022,[(i-(perRow-1)/2)*spacing,-.15,0],mat.steel,'x');
 }
 box('Sump',[length*.9,.08,vee?.37:.28],[0,-.24,0],mat.cast);const plenum=loftCover('k20');plenum.scale(length*.8/.76,1.3,.24/.38);add('IntakePlenum',plenum,mat.black,[0,flat?.14:.32,.12]);
 cyl('ThrottleBody',.043,.058,[-length*.46,.31,.12],mat.cast,'x');tube('IntakeDuct',[[-length*.5,.30,.12],[-length*.6,.30,.21],[-length*.6,.20,.26]],.036);
 tube('CoolantHose',[[-length*.48,.1,-.12],[-length*.61,.1,-.16],[-length*.62,-.04,-.19]],.014);
 tube('WiringLoom',[[-length*.4,.27,-.11],[length*.4,.27,-.11],[length*.5,.10,-.10]],.006);
 cyl('OilFilter',.032,.09,[-length*.4,-.03,.19],mat.black);box('OilPump',[.07,.07,.08],[-length*.45,-.17,.07]);
 for(const [y,z,r] of [[-.14,0,.072],[.11,.12,.048],[.10,-.11,.047]])cyl('AccessoryPulley',r,.024,[-length/2-.035,y,z],mat.black,'x');
 tube('DriveBelt',[[-length/2-.05,-.21,0],[-length/2-.05,.10,.17],[-length/2-.05,.16,-.11],[-length/2-.05,-.21,0]],.006);
 cyl('Alternator',.052,.085,[-length*.40,.02,.19],mat.cast,'x');add('Flywheel',machinedDisc(.125,.022),mat.steel,[length/2+.055,-.11,0],[0,Math.PI/2,0]);
 if(layout.startsWith('turbo')||layout==='diesel-four'||rotary){const count=layout==='turbo-four'||layout==='diesel-four'||layout==='turbo-five'||layout==='turbo-flat-six'?1:2;for(let i=0;i<count;i++){const x=(i-(count-1)/2)*length*.45;add('TurboCompressor',turboVolute(),mat.cast,[x,-.01,-.35]);cyl('TurboTurbine',.064,.055,[x,-.01,-.40],mat.header,'z');tube('ChargePipe',[[x,.01,-.31],[x,.20,-.32],[-length*.45,.25,-.15]],.027,mat.cast);}}
 for(const {name,m,parts} of bins.values()){const geo=mergeGeometries(parts);parts.forEach(g=>g.dispose());const mesh=new T.Mesh(geo,m);mesh.name=name;if(name==='Flywheel'){geo.computeBoundingBox();const center=geo.boundingBox.getCenter(new T.Vector3());geo.translate(-center.x,-center.y,-center.z);mesh.position.copy(center);mesh.userData.spinAxis='x';}root.add(mesh);}
 // Dispose unused material instances while retaining shared live materials.
 const used=new Set(root.children.map(o=>o.material));for(const m of Object.values(mat))if(!used.has(m))m.dispose();
 return root;
}
