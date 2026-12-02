import * as T from 'three';
// Modelled casting profiles, machined apertures and turned surfaces.
// Shapes are generated as indexed/triangulated 3D meshes, never image decals.
function roundedOutline(w,d,corner){
 const x=w/2,y=d/2,r=Math.min(corner,x*.8,y*.8),s=new T.Shape();
 s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);
 s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);
 s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);return s;
}
function bore(s,x,z,r){const p=new T.Path();p.absarc(x,-z,r,0,Math.PI*2,true);s.holes.push(p);}
function cast(s,h,bevel=.005){const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:16,steps:1});g.translate(0,0,-h/2);g.rotateX(-Math.PI/2);return g;}
export function cylinderCasting(length,width,height,layout,head=false){
 const vr=layout==='vr6',six=layout==='turbo-six',count=vr||six?6:4,spacing=vr?.115:.17;
 const s=roundedOutline(length,width,head?.045:.028);
 for(let i=0;i<count;i++)bore(s,(i-(count-1)/2)*spacing,vr?(i%2?.045:-.045):0,vr?.055:.068);
 for(const x of [-length*.43,length*.43])for(const z of [-width*.39,width*.39])bore(s,x,z,.009);
 return cast(s,height,.004);
}
export function coverCasting(length,width,height,layout){
 const s=roundedOutline(length,width,layout==='vr6'?.07:.045);
 // Profile follows the cylinder head rather than a cuboid.
 const inset=cast(s,height*.65,.011);
 return inset;
}
export function sumpCasting(length,width,height){
 const s=roundedOutline(length,width,.045);
 return cast(s,height,.009);
}
export function pistonMesh(radius,height,variant){
 const r=radius,h=height/2,g=new T.LatheGeometry([
 [0,-h],[r*.75,-h],[r*.91,-h+.008],[r*.96,-h+.014],[r*.97,h-.030],
 [r*.90,h-.028],[r*.90,h-.023],[r,h-.021],[r,h-.016],
 [r*.90,h-.014],[r*.90,h-.009],[r,h-.007],[r,h-.003],
 [r*.93,h],[r*.67,h+(variant==='sport'?.004:0)],[0,h+(variant==='sport'?.006:variant==='race'?-.003:0)]
 ].map(p=>new T.Vector2(...p)),32);
 return g;
}
export function rodMesh(thickness,variant){
 const s=new T.Shape(),w=thickness,lo=-.058,hi=.058;
 s.moveTo(-.034,lo);s.quadraticCurveTo(-.040,lo+.023,-w,-.021);
 s.lineTo(-w,.022);s.quadraticCurveTo(-.026,hi-.009,-.023,hi);
 s.absarc(0,hi,.023,Math.PI,0,true);s.quadraticCurveTo(.027,.035,w,.022);
 s.lineTo(w,-.021);s.quadraticCurveTo(.040,lo+.025,.034,lo);s.absarc(0,lo,.034,0,-Math.PI,true);s.closePath();
 for(const [y,r] of [[lo,.023],[hi,.013]]){const h=new T.Path();h.absarc(0,y,r,0,Math.PI*2,false);s.holes.push(h);}
 const depth=variant==='race'?.028:variant==='sport'?.023:.018;
 const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:2,curveSegments:16});g.translate(0,0,-depth/2);return g;
}
export function machinedDisc(radius,depth,holes=6){
 const s=new T.Shape();s.absarc(0,0,radius,0,Math.PI*2,false);
 const hole=(x,y,r)=>{const p=new T.Path();p.absarc(x,y,r,0,Math.PI*2,true);s.holes.push(p);};
 hole(0,0,radius*.24);for(let i=0;i<holes;i++){const a=i*Math.PI*2/holes;hole(Math.cos(a)*radius*.67,Math.sin(a)*radius*.67,radius*.10);}
 const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.0015,bevelThickness:.0015,bevelSegments:1,curveSegments:16});g.translate(0,0,-depth/2);return g;
}
