import * as T from 'three';
// Stand and hoist are original low-poly workshop props, in world metres.
const mat=(color,metalness=.4)=>new T.MeshStandardMaterial({color,roughness:.55,metalness});
const box=(parent,name,size,pos,material)=>{const m=new T.Mesh(new T.BoxGeometry(...size),material);m.name=name;m.position.set(...pos);parent.add(m);return m;};
const cyl=(parent,name,r,length,pos,material)=>{const m=new T.Mesh(new T.CylinderGeometry(r,r,length,16),material);m.name=name;m.position.set(...pos);parent.add(m);return m;};
export function buildEngineStand(){
 const root=new T.Group();root.name='EngineStand';const steel=mat('#40474d'),red=mat('#a62b35'),black=mat('#181d22'),yellow=mat('#d8a039');
 box(root,'StandBase',[1.35,.09,.13],[0,.08,0],red);
 for(const x of [-.58,.58]){box(root,'StandLeg',[.11,.08,.90],[x,.08,0],red);for(const z of [-.34,.34]){const w=cyl(root,'Caster',.075,.065,[x,.075,z],black);w.rotation.z=Math.PI/2;}}
 box(root,'StandUpright',[.12,.90,.12],[.49,.54,-.12],red);
 box(root,'MountArm',[.54,.12,.12],[.23,.94,-.12],steel);
 const plate=cyl(root,'MountPlate',.14,.065,[.04,.96,-.12],steel);plate.rotation.z=Math.PI/2;
 // Separate motor socket. Its translation can vibrate without moving the stand.
 const socket=new T.Group();socket.name='EngineStandSocket';socket.position.set(0,1.10,0);root.add(socket);
 // A nearby wheeled shop crane, clear of the motor.
 box(root,'HoistBase',[.12,.10,1.15],[-1.02,.09,.08],yellow);
 box(root,'HoistFoot',[.65,.10,.12],[-1.02,.09,-.44],yellow);
 box(root,'HoistColumn',[.13,1.92,.13],[-1.02,1.0,-.36],yellow);
 const boom=box(root,'HoistBoom',[1.10,.12,.12],[-.57,1.94,-.36],yellow);boom.rotation.z=.08;
 cyl(root,'HoistChain',.012,.34,[-.05,1.80,-.36],steel);
 const hook=new T.Mesh(new T.TorusGeometry(.06,.014,8,16,Math.PI*1.5),steel);hook.name='HoistHook';hook.position.set(-.05,1.60,-.36);root.add(hook);
 return {root,socket};
}
export function buildDyno(car){
 const root=new T.Group();root.name='WorkshopDyno';const steel=mat('#39434a'),yellow=mat('#d5a43d'),rubber=mat('#23282e');
 car.updateWorldMatrix(true,true);const wheels=[];car.traverse(o=>{if(o.name.startsWith('WheelSpin_'))wheels.push(o);});
 const rollers=[];
 for(const w of wheels){const p=w.getWorldPosition(new T.Vector3());for(const z of [-.13,.13]){const r=cyl(root,'DynoRoller',.10,.48,[p.x,-.078,p.z+z],steel);r.rotation.z=Math.PI/2;rollers.push(r);}
 box(root,'DynoBed',[.62,.04,.65],[p.x,-.025,p.z],rubber);box(root,'DynoEdge',[.045,.035,.68],[p.x+.31,.005,p.z],yellow);}
 const fan=new T.Group();fan.name='DynoCoolingFan';fan.position.set(0,.55,3.2);root.add(fan);
 const housing=new T.Mesh(new T.TorusGeometry(.36,.045,10,24),steel);fan.add(housing);
 const blades=new T.Group();blades.name='FanBlades';fan.add(blades);
 for(let i=0;i<5;i++){const b=box(blades,'FanBlade',[.09,.25,.035],[0,.15,0],yellow);const pivot=new T.Group();blades.add(pivot);pivot.add(b);pivot.rotation.z=i*Math.PI*2/5;}
 box(root,'FanBase',[.78,.12,.48],[0,.06,3.2],steel);
 root.visible=false;return {root,rollers,blades,wheels};
}
