import * as T from 'three';
const material=(color,roughness=.85)=>new T.MeshStandardMaterial({color,roughness});
function box(root,size,pos,mat,name){const o=new T.Mesh(new T.BoxGeometry(...size),mat);o.position.set(...pos);if(name)o.name=name;root.add(o);return o;}
export function daylightAt(milliseconds){const hour=((milliseconds/3600000+2)%24+24)%24;return T.MathUtils.smoothstep(Math.sin((hour-6)/24*Math.PI*2),-.14,.28);}
export function buildStreetHomes(root){
 const homes=new T.Group();homes.name='ResidentialStreet';root.add(homes);
 const walls=['#d4bf9a','#bbaea0','#d7d0b9','#aebcc0'].map(c=>material(c)),roof=material('#5b4540'),trim=material('#e1d8c6'),door=material('#463b35'),stone=material('#777c79'),green=material('#4b6144');
 const windows=new T.MeshStandardMaterial({color:'#526776',roughness:.3,metalness:.05,emissive:'#ffd696',emissiveIntensity:0});
 for(let i=0;i<28;i++){
  const side=i%2?-1:1,x=side*(27+(i%3)*1.7),z=-15-Math.floor(i/2)*82,width=8+(i%3),depth=8+(i%2)*2,h=i%3===0?5.5:3.4;
  box(homes,[width,h,depth],[x,h/2,z],walls[i%4],'HouseWall');
  box(homes,[width+.3,.35,depth+.3],[x,.18,z],stone);
  const shape=new T.Shape();shape.moveTo(-width/2-.45,0);shape.lineTo(0,1.9);shape.lineTo(width/2+.45,0);shape.closePath();
  const gable=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:depth+.8,bevelEnabled:false}),roof);gable.position.set(x,h,z-depth/2-.4);gable.name='HousePitchedRoof';homes.add(gable);
  // Roof ridge, chimney, gutters and corner trim create an actual 3D silhouette.
  box(homes,[.18,.18,depth+1],[x,h+1.9,z],trim);
  box(homes,[.65,1.8,.75],[x+width*.26,h+1,z-.6],stone);
  for(const sign of [-1,1])box(homes,[.18,.16,depth+.9],[x+sign*(width/2+.35),h,z],trim);
  const face=x-side*(width/2+.04);
  box(homes,[.14,2.15,1.05],[face,1.25,z],door,'HouseFrontDoor');
  box(homes,[1.8,.14,2.3],[face-side*.8,2.65,z],roof,'HousePorch');
  for(const sign of [-1,1])box(homes,[.13,2.5,.13],[face-side*1.5,1.3,z+sign*.98],trim);
  for(let step=0;step<3;step++)box(homes,[.55,.16*(3-step),1.7],[face-side*(.3+step*.5),.08*(3-step),z],stone);
  const floors=h>5?2:1;
  for(let floor=0;floor<floors;floor++)for(const offset of [-depth*.32,depth*.32]){
   const y=1.65+floor*2.45;
   box(homes,[.18,1.5,1.65],[face,y,z+offset],trim);
   box(homes,[.20,1.22,1.36],[face-side*.04,y,z+offset],windows,'HouseWindow');
   box(homes,[.23,1.27,.055],[face-side*.06,y,z+offset],trim);
   box(homes,[.23,.055,1.4],[face-side*.06,y,z+offset],trim);
   box(homes,[.65,.18,1.8],[face-side*.2,y-.9,z+offset],stone);
   box(homes,[.5,.4,1.55],[face-side*.22,y-.76,z+offset],green);
  }
  // Side windows, fenced garden, pavement and path; all are static/batched.
  for(const sign of [-1,1])for(const dx of [-2,2])box(homes,[1.4,1.25,.15],[x+dx,1.8,z+sign*(depth/2+.04)],windows);
  box(homes,[5,.08,depth+5],[side*18,.06,z],stone);
  box(homes,[3,.09,1.5],[face-side*2.2,.07,z],trim);
  for(const sign of [-1,1]){
   box(homes,[.14,.12,depth+4],[side*15.5,.85,z],trim);
   box(homes,[.14,.12,depth+4],[side*15.5,.4,z],trim);
   for(let n=0;n<5;n++)box(homes,[.18,1,.18],[side*15.5,.5,z-(depth+3)/2+n*(depth+3)/4],trim);
   break;
  }
 }
 return {homes,windows};
}
export function buildStreetLighting(root){
 const dark=material('#33414b',.55),metal=material('#70818b',.55),bulb=new T.MeshStandardMaterial({color:'#fff2cc',emissive:'#ffdd9b',emissiveIntensity:0,roughness:.5});
 const lamps=new T.Group();lamps.name='StreetLights';root.add(lamps);
 for(let z=8;z>-1220;z-=32)for(const side of [-1,1]){
  const pole=new T.Mesh(new T.CylinderGeometry(.065,.1,6.4,8),dark);pole.position.set(side*8,3.2,z);lamps.add(pole);
  box(lamps,[1.8,.12,.12],[side*7.15,6.35,z],metal);
  box(lamps,[.85,.14,.4],[side*6.45,6.3,z],dark);
  box(lamps,[.68,.035,.29],[side*6.45,6.21,z],bulb);
 }
 // Instanced soft pools carry the long street. Only TWO unshadowed fill lights
 // illuminate nearby cars, avoiding dozens of mobile point-light passes.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const c=canvas.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);if(g){g.addColorStop(0,'rgba(255,220,157,.32)');g.addColorStop(1,'rgba(255,220,157,0)');c.fillStyle=g;c.fillRect(0,0,64,64);}
 const poolMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,opacity:0,depthWrite:false,color:'#ffe3b0'}),pools=new T.InstancedMesh(new T.PlaneGeometry(10,19),poolMat,78),dummy=new T.Object3D();let i=0;
 for(let z=8;z>-1220;z-=32)for(const side of [-1,1]){dummy.position.set(side*3.5,.074,z);dummy.rotation.x=-Math.PI/2;dummy.updateMatrix();pools.setMatrixAt(i++,dummy.matrix);}pools.count=i;root.add(pools);
 const fills=[-1,1].map(side=>{const l=new T.PointLight('#ffdda3',0,32,2);l.position.set(side*5,5,0);root.add(l);return l;});
 return {bulb,poolMat,fills};
}
export class StreetAtmosphere{
 constructor(root,scene){this.scene=scene;this.mode='auto';this.homes=buildStreetHomes(root);this.lamps=buildStreetLighting(root);this.sun=new T.DirectionalLight('#ffe6c6',1);this.sky=new T.HemisphereLight('#c9e1f5','#545b43',.8);root.add(this.sun,this.sun.target,this.sky);this.background=new T.Color();this.fogColor=new T.Color();this.last=-1;}
 update(now,z=0){
  const day=this.mode==='day'?1:this.mode==='night'?0:daylightAt(now),night=1-day;
  this.sun.position.set(35,45,z-25);this.sun.target.position.set(0,0,z);this.sun.intensity=.27+day*1.15;this.sun.color.setRGB(.60+.4*day,.72+.18*day,1-.24*day);
  this.sky.intensity=.52+day*.45;this.sky.color.setRGB(.30+day*.49,.42+day*.46,.67+day*.29);
  this.lamps.fills.forEach(l=>{l.intensity=night*75;l.position.z=z-9;});
  if(Math.abs(day-this.last)<.001)return;this.last=day;
  this.background.set('#071221').lerp(new T.Color('#82a7c6'),day);this.fogColor.set('#101f32').lerp(new T.Color('#91adbe'),day);
  this.scene.background=this.background;this.scene.fog.color.copy(this.fogColor);this.scene.fog.density=.0025+night*.0007;
  this.scene.environmentIntensity=.25+day*.45;this.lamps.bulb.emissiveIntensity=night*3;this.lamps.poolMat.opacity=night*.85;this.homes.windows.emissiveIntensity=night*1.15;
 }
}
