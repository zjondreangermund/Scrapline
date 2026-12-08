import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {pistonMesh,rodMesh,machinedDisc} from './engineCastingMeshes.js';
import {internalVariant} from './engineUpgrades.js';
// Original stylized component geometry in engine-local metres. Each named
// component is independently selectable and has a bounded draw-call budget.
export const INTERNAL_COMPONENTS=Object.freeze({
 pistons:/^(Piston|PistonRing)/,rods:/^ConnectingRod/,crankshaft:/^Crankshaft/,
 camshafts:/^(Camshaft|CamLobe)/,valves:/^(ValveStem|ValveSpring)/,
 bearings:/^Bearing/,gasket:/^HeadGasket/,oilpump:/^OilPump/,timing:/^Timing/
});
export function addEngineInternals(root,setup,layout,materials){
 const {metal,steel,black,red}=materials;
 const vr=layout==='vr6',six=['turbo-six','inline-six','turbo-five'].includes(layout),vee=['v8','turbo-v6'].includes(layout),count=layout==='v8'?8:layout==='turbo-v6'?6:layout==='turbo-five'?5:vr||six?6:4,spacing=vr?.115:.17,half=((vee?count/2:count)-1)*spacing/2;
 const length=six?1.08:.76,valveCount=layout==='inline-four'?2:4,camCount=layout==='inline-four'?1:2;
 const bins=new Map();
 function piece(name,geo,material,x,y,z,rx=0,ry=0,rz=0){
  const matrix=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1));
  const g=geo.index?geo.toNonIndexed():geo.clone();geo.dispose();g.applyMatrix4(matrix);
  const key=name+'|'+material.uuid;if(!bins.has(key))bins.set(key,{name,material,geometries:[]});bins.get(key).geometries.push(g);
 }
 const cyl=(name,r1,r2,h,x,y,z,m,rz=0,rx=0)=>piece(name,new T.CylinderGeometry(r1,r2,h,16),m,x,y,z,rx,0,rz);
 const box=(name,w,h,d,x,y,z,m)=>piece(name,new T.BoxGeometry(w,h,d),m,x,y,z);
 const ring=(name,r,t,x,y,z,m,rx=0,ry=0)=>piece(name,new T.TorusGeometry(r,t,6,20),m,x,y,z,rx,ry);
 const choice=k=>internalVariant(setup,k),up=k=>choice(k)!=='stock',race=k=>choice(k)==='race';
 for(let i=0;i<count;i++){
  const x=(vee?Math.floor(i/2):i)*spacing-half,z=vee?(i%2?.12:-.12):vr?(i%2?.045:-.045):0;
  const radius=race('pistons')?.064:up('pistons')?.062:.060,h=race('pistons')?.085:up('pistons')?.077:.070;
  piece('Piston',pistonMesh(radius,h,choice('pistons')),race('pistons')?steel:metal,x,.065,z);
  for(let r=0;r<3;r++)ring('PistonRing',radius-.001,.003,x,.065+h/2-.009-r*.010,z,black,Math.PI/2);
  const thick=race('rods')?.020:up('rods')?.017:.013;
  piece('ConnectingRod',rodMesh(thick,choice('rods')),steel,x,-.032,z);
  cyl('Crankshaft',.040,.040,.045,x,-.112,z,race('crankshaft')?metal:steel,Math.PI/2);
  for(const side of [-1,1])cyl('Crankshaft',.049,.049,.019,x+side*.033,-.112+side*.012,z,steel,Math.PI/2);
  ring('Bearing',.034,race('bearings')?.010:up('bearings')?.008:.006,x-.055,-.112,0,up('bearings')?red:metal,0,Math.PI/2);
  for(let j=0;j<valveCount;j++){
   const vx=x+(j%2-.5)*.048,vz=valveCount===2?(j===0?-.065:.065):(j<2?-.065:.065);
   cyl('ValveStem',.006,.006,.088,vx,.17,vz,steel);
   cyl('ValveStem',race('valves')?.023:up('valves')?.021:.019,race('valves')?.023:up('valves')?.021:.019,.009,vx,.12,vz,metal);
   const points=[];for(let k=0;k<=28;k++){const a=k/28*Math.PI*8;points.push(new T.Vector3(vx+Math.cos(a)*.011,.15+k/28*.055,vz+Math.sin(a)*.011));}
   piece('ValveSpring',new T.TubeGeometry(new T.CatmullRomCurve3(points),28,race('valves')?.0036:up('valves')?.0028:.002,5,false),up('valves')?red:steel,0,0,0);
  }
 }
 cyl('Crankshaft',race('crankshaft')?.032:up('crankshaft')?.029:.025,race('crankshaft')?.032:up('crankshaft')?.029:.025,length*.92,0,-.112,0,steel,Math.PI/2);
 for(let j=0;j<camCount;j++){
  const z=camCount===1?0:(j===0?-.09:.09);
  cyl('Camshaft',.017,.017,length*.90,0,.215,z,steel,Math.PI/2);
  for(let i=0;i<count;i++)for(const side of [-1,1]){const x=i*spacing-half+side*.022;cyl('CamLobe',race('camshafts')?.038:up('camshafts')?.031:.025,.023,.020,x,.220,z,race('camshafts')?metal:steel,Math.PI/2);}
 }
 // Actual open cylinder apertures, not an opaque slab over the pistons.
 const gasketY=.077,outer=length*.98;
 for(const z of [-.173,.173])box('HeadGasket',outer,.008,.024,0,gasketY,z,up('gasket')?metal:black);
 for(const x of [-outer/2+.012,outer/2-.012])box('HeadGasket',.024,.008,.32,x,gasketY,0,up('gasket')?metal:black);
 for(let i=0;i<count;i++)ring('HeadGasket',.068,race('gasket')?.008:up('gasket')?.006:.004,i*spacing-half,gasketY,vr?(i%2?.045:-.045):0,up('gasket')?metal:black,Math.PI/2);
 box('OilPump',race('oilpump')?.15:up('oilpump')?.13:.105,.10,.095,-length/2+.09,-.17,.13,metal);
 cyl('OilPump',.026,.026,.025,-length/2+.09,-.17,.19,steel,0,Math.PI/2);
 const tx=-length/2-.015;
 for(const y of [-.10,.21]){piece('TimingSprocket',machinedDisc(race('timing')?.053:up('timing')?.048:.043,.022,race('timing')?8:6),steel,tx,y,0,0,Math.PI/2);ring('TimingSprocket',.034,.007,tx-.013,y,0,metal,0,Math.PI/2);}
 for(const z of [-.047,.047])box('TimingBelt',.023,.31,.012,tx,.055,z,up('timing')?steel:black);
 for(const {name,material,geometries} of bins.values()){
  const geometry=mergeGeometries(geometries);geometries.forEach(g=>g.dispose());
  const mesh=new T.Mesh(geometry,material);mesh.name=name;mesh.userData.internalPart=Object.keys(INTERNAL_COMPONENTS).find(k=>INTERNAL_COMPONENTS[k].test(name));root.add(mesh);
 }
}
