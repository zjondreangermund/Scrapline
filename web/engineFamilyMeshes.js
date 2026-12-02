import * as T from 'three';
// Distinct cast shapes, not recolours of one engine. Stylized, not OEM CAD.
export const FAMILY_SHAPES={
 'inline-four':{length:.67,width:.25,top:.065,shoulders:.72,runners:4,offset:.0},
 'turbo-four':{length:.73,width:.34,top:.085,shoulders:.88,runners:4,offset:.015},
 'vr6':{length:.73,width:.40,top:.12,shoulders:.90,runners:6,offset:.02},
 'b16':{length:.76,width:.31,top:.11,shoulders:.83,runners:4,offset:0},
 'k20':{length:.76,width:.38,top:.13,shoulders:.94,runners:4,offset:.025},
 'turbo-six':{length:1.07,width:.35,top:.095,shoulders:.86,runners:6,offset:0}
};
// Rounded cast loft with tapered ends and a sculpted central top.
export function loftCover(layout){
 const s=FAMILY_SHAPES[layout]||FAMILY_SHAPES['inline-four'],segments=40;
 const rings=[[-s.top*.45,.94],[-s.top*.24,1],[s.top*.18,.97],[s.top*.48,s.shoulders],[s.top*.57,s.shoulders*.80]];
 const points=[],indices=[];for(const [y,scale] of rings)for(let i=0;i<segments;i++){
  const a=i/segments*Math.PI*2,cos=Math.cos(a),sin=Math.sin(a),shape=n=>Math.sign(n)*Math.pow(Math.abs(n),.42);
  points.push(shape(cos)*s.length*.5*scale,y+Math.cos(a*2)*s.offset*.25,shape(sin)*s.width*.5*scale);
 }
 for(let r=0;r<rings.length-1;r++)for(let i=0;i<segments;i++){const a=r*segments+i,b=r*segments+(i+1)%segments;indices.push(a,b,a+segments,b,b+segments,a+segments);}
 const top=points.length/3;points.push(0,rings.at(-1)[0],0);const bottom=points.length/3;points.push(0,rings[0][0],0);
 for(let i=0;i<segments;i++){const j=(i+1)%segments;indices.push(top,(rings.length-1)*segments+j,(rings.length-1)*segments+i,bottom,i,j);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
export function turboVolute(){
 const points=[],radial=12,steps=36;const idx=[];
 for(let i=0;i<=steps;i++){const a=i/steps*Math.PI*1.85,r=.053+.027*i/steps,t=.018+.019*i/steps;for(let j=0;j<radial;j++){const b=j/radial*Math.PI*2;points.push(Math.cos(a)*(r+t*Math.cos(b)),Math.sin(a)*(r+t*Math.cos(b)),t*Math.sin(b));}}
 for(let i=0;i<steps;i++)for(let j=0;j<radial;j++){const a=i*radial+j,b=i*radial+(j+1)%radial;idx.push(a,a+radial,b,b,a+radial,b+radial);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
export function addFamilyDetails(root,layout,add,tube,materials,setup){
 const {metal,steel,black,red}=materials,s=FAMILY_SHAPES[layout]||FAMILY_SHAPES['inline-four'],vr=layout==='vr6',six=layout==='turbo-six',honda=layout==='k20'||layout==='b16';
 const count=s.runners,space=vr?.113:.17,span=(count-1)*space/2;
 const runnerMaterial=honda||vr?metal:steel;
 for(let i=0;i<count;i++){
  const x=i*space-span,z=vr?(i%2?.16:.10):.15;
  const pts=vr?[[x,.17,z],[x,.32,.17],[x*.93,.34,.25],[x,.24,.32],[x,.15,.31]]:honda?[[x,.13,z],[x,.22,.25],[x,.14,.36],[x,.05,.33]]:[[x,.12,z],[x,.13,.28],[x,.07,.34],[x,.015,.27]];
  tube('IntakeRunner_'+i,pts,vr?.034:honda?.033:.026,runnerMaterial);
  const bolt=new T.CylinderGeometry(.011,.011,.009,6);
  for(const side of [-1,1])add('CoverFastener',bolt.clone(),steel,x,.235+s.top*.5,side*s.width*.39);
  bolt.dispose();
  const plug=add('IgnitionCoil',new T.CylinderGeometry(.019,.023,.034,12),black,x,.235+s.top*.55,vr?(i%2?.047:-.047):0);
  if(layout==='inline-four')tube('IgnitionLead_'+i,[[x,.27,0],[x,.31,-.04],[-.27,.29,-.10],[-.34,.21,-.16]],.006,black);
 }
 const spanLength=six?.96:vr?.69:.62;
 const plenum=add('IntakePlenum',new T.CapsuleGeometry(vr?.073:.055,spanLength-.13,6,18),honda||vr?metal:black,0,vr?.25:.065,vr?.32:.33,0,0,Math.PI/2);
 if(honda){
  for(const side of [-1,1])add('CamCoverLobe',new T.CapsuleGeometry(.045,.57,5,18),red,0,.277,side*.098,0,0,Math.PI/2);
  add('VtecSolenoid',new T.CylinderGeometry(.032,.027,.095,16),metal,.30,.16,-.20,0,0,.22);
 }else if(vr){
  for(const side of [-1,1])add('VR6CamHousing',new T.CapsuleGeometry(.045,.56,6,18),steel,0,.275,side*.13,0,0,Math.PI/2);
 }else if(layout==='turbo-four'||six){
  const turbo=add('TurboCompressor',turboVolute(),metal,six?.43:.34,.06,-.29);
  add('TurboInlet',new T.TorusGeometry(.036,.012,12,24),steel,turbo.position.x,.06,-.247);
  add('TurboTurbine',new T.CylinderGeometry(.069,.053,.075,24),steel,turbo.position.x,.06,-.34,Math.PI/2);
  tube('ChargePipe',[[turbo.position.x+.07,.09,-.28],[.50,.14,-.10],[.44,.10,.30],[.24,.08,.35]],.032,metal);
 }
 const bell=new T.LatheGeometry([new T.Vector2(.05,-.085),new T.Vector2(.135,-.085),new T.Vector2(.17,-.040),new T.Vector2(.15,.035),new T.Vector2(.095,.10),new T.Vector2(.065,.11)],32);
 add('TransmissionBellhousing',bell,metal,s.length*.5+.055,-.07,0,0,0,-Math.PI/2);
}
