import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const material=(color,roughness=.65,metalness=.15)=>new T.MeshStandardMaterial({color,roughness,metalness});
const box=(p,name,dimensions,position,m)=>{const mesh=new T.Mesh(new RoundedBoxGeometry(...dimensions,2,Math.min(.025,...dimensions.map(x=>x*.18))),m);mesh.name=name;mesh.position.set(...position);p.add(mesh);return mesh;};
const between=(p,name,a,b,w,d,m)=>{const diff=b.clone().sub(a),mesh=box(p,name,[w,diff.length(),d],a.clone().lerp(b,.5).toArray(),m);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),diff.normalize());return mesh;};
export function addDynoCell(root,car,doc=globalThis.document){
 const bounds=new T.Box3().setFromObject(car),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3()),cx=center.x,cz=center.z;
 const width=Math.max(6,size.x+4.4),depth=Math.max(10,size.z+6),height=3.7;
 const cell=new T.Group();cell.name='EnclosedDynoCell';root.add(cell);
 const wall=material('#414b55',.86,.07);wall.side=T.BackSide;
 const shell=new T.Mesh(new T.BoxGeometry(width,height,depth),wall);shell.name='AcousticDynoEnclosure';shell.position.set(cx,height/2,cz+.3);cell.add(shell);
 const floor=material('#333a40',.83,.08),steel=material('#59636b',.42,.6),rubber=material('#252b30',.92,0),yellow=material('#edaa37',.6,.08),strapMat=material('#e9a333',.88,0);
 box(cell,'DynoFloor',[width,.055,depth],[cx,.005,cz+.3],floor);
 // Real standing display housing, a recessed emissive screen and articulated mount.
 const monitor=new T.Group();monitor.name='DynoFrontDisplay';monitor.position.set(cx,1.76,cz+depth/2-.55);cell.add(monitor);
 box(monitor,'DisplayHousing',[1.58,.91,.13],[0,0,0],rubber);
 const screenMaterial=new T.MeshBasicMaterial({color:0x142130,toneMapped:false});
 const screen=new T.Mesh(new T.PlaneGeometry(1.45,.78),screenMaterial);screen.name='DynoLiveScreen';screen.rotation.y=Math.PI;screen.position.z=-.071;monitor.add(screen);
 box(monitor,'DisplaySupport',[.10,1.30,.12],[0,-1.06,.03],steel);box(monitor,'DisplayFoot',[.72,.08,.48],[0,-1.70,.03],steel);
 const controls=box(monitor,'OperatorConsole',[.56,.12,.32],[.70,-.72,-.03],steel);controls.rotation.x=-.20;
 for(let i=0;i<3;i++){const m=material(i===0?'#c92f40':i===1?'#e8bc44':'#41a878');const knob=new T.Mesh(new T.CylinderGeometry(.035,.035,.026,16),m);knob.position.set(.53+i*.13,-.64,-.04);monitor.add(knob);}
 // Tensioned 3D belts from chassis attachment zones to floor anchors.
 const tieDowns=[];car.updateWorldMatrix(true,true);
 for(const side of [-1,1])for(const end of [-1,1]){
  const a=new T.Vector3(cx+side*size.x*.39,.30,cz+end*size.z*.42),b=new T.Vector3(cx+side*(size.x*.5+.58),.075,cz+end*(size.z*.5+.75));
  const anchor=new T.Mesh(new T.TorusGeometry(.055,.014,8,20),steel);anchor.name='FloorTieDownAnchor';anchor.rotation.x=-Math.PI/2;anchor.position.copy(b);cell.add(anchor);
  const strap=between(cell,'TensionedTieDownBelt',a,b,.075,.009,strapMat);strap.userData.mountA=a.toArray();strap.userData.mountB=b.toArray();
  const ratchet=box(cell,'RatchetTensioner',[.125,.20,.045],a.clone().lerp(b,.65).toArray(),steel);ratchet.quaternion.copy(strap.quaternion);
  tieDowns.push({strap,ratchet,local:car.worldToLocal(a.clone()),anchor:b.clone(),length:a.distanceTo(b)});
 }
 // Acoustic wall lining and glazing are inside the room; leave the camera's
 // near walls backface-culled so orbiting does not hide the vehicle.
 const panel=material('#252d34',.98,0);panel.side=T.FrontSide;
 for(const side of [-1,1])for(let i=0;i<5;i++){
  const p=new T.Mesh(new T.PlaneGeometry(1.55,2.5),panel);p.name='SoundAbsorber';p.position.set(cx+side*(width/2-.025),1.65,cz-3.1+i*1.55);p.rotation.y=-side*Math.PI/2;cell.add(p);
 }
 const lampMat=new T.MeshBasicMaterial({color:'#e6f1ff',toneMapped:false});
 for(const x of [-1.65,1.65]){box(cell,'OverheadLightHousing',[.20,.08,5],[cx+x,height-.11,cz],steel);box(cell,'OverheadLightDiffuser',[.15,.04,4.8],[cx+x,height-.17,cz],lampMat);}
 let canvas,context,texture;
 if(doc?.createElement){canvas=doc.createElement('canvas');canvas.width=768;canvas.height=432;try{context=canvas.getContext('2d');}catch{}if(context){texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;screenMaterial.map=texture;screenMaterial.color.set('#ffffff');}}
 function display(state={}){
  if(!context)return;const c=context;c.fillStyle='#09131e';c.fillRect(0,0,768,432);c.font='bold 28px sans-serif';c.fillStyle='#e9ad50';c.fillText('SCRAPLINE • CHASSIS DYNO',24,42);c.font='bold 42px monospace';c.fillStyle='#edf6ff';c.fillText(String(Math.round(state.rpm||0))+' RPM',24,102);c.fillText(String(state.gear||'N')+' GEAR',420,102);c.font='24px monospace';c.fillText(Math.round((state.speed||0)*3.6)+' km/h   '+Math.round(state.heat||78)+' °C',24,142);
  c.fillStyle='#9bdce6';c.fillText((state.hp||0).toFixed(1)+' hp    '+(state.torque||0).toFixed(1)+' Nm equiv.',24,181);c.font='18px sans-serif';c.fillStyle='#aab9c7';c.fillText(state.label||'STRAPPED • READY FOR POWER RUN',24,213);
  const samples=state.samples||[],x0=28,y0=396,w=708,h=156; c.strokeStyle='#344657';c.lineWidth=1;for(let i=0;i<=4;i++){c.beginPath();c.moveTo(x0,y0-i*h/4);c.lineTo(x0+w,y0-i*h/4);c.stroke();}
  if(samples.length>1){const maxRpm=state.maxRpm||samples.at(-1).rpm,maxKw=Math.max(1,state.maxKw||0,...samples.map(p=>p.kw));c.strokeStyle='#e9ad50';c.lineWidth=4;c.beginPath();samples.forEach((p,i)=>{const x=x0+p.rpm/maxRpm*w,y=y0-p.kw/maxKw*h;i?c.lineTo(x,y):c.moveTo(x,y);});c.stroke();}texture.needsUpdate=true;
 }
 function updateTieDowns(){
  car.updateWorldMatrix(true,false);
  for(const {strap,ratchet,local,anchor,length} of tieDowns){
   const a=car.localToWorld(local.clone()),delta=anchor.clone().sub(a),span=delta.length();
   strap.position.copy(a).lerp(anchor,.5);strap.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());strap.scale.y=span/length;
   strap.userData.mountA=a.toArray();strap.userData.mountB=anchor.toArray();
   ratchet.position.copy(a).lerp(anchor,.65);ratchet.quaternion.copy(strap.quaternion);
  }
 }
 display();return {cell,display,texture,tieDowns,updateTieDowns};
}
