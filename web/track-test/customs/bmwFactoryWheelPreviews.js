import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// Private, reference-based meshes, not OEM scans. All dimensions in metres.
// Fit previews deliberately retain original import as default until reviewed.
const spec=(diameter,width,tyre,aspect,offset)=>Object.freeze({rimDiameter:diameter*.0254,rimWidth:width*.0254,tyreWidth:tyre/1000,aspect:aspect/100,offset:offset===null?null:offset/1000});
const pair=(car,kind,label,front,rear=front)=>Object.freeze({car,kind,label,front,rear});
export const BMW_WHEEL_PREVIEWS=Object.freeze({
 'e30-style5-preview':pair('bmw-m3-e30','weave','E30 M3 Style 5 · 15-inch fit preview',spec(15,7,205,55,30)),
 'e46-gtr-preview':pair('bmw-m3-e46','gtr','E46 GTR road wheel · 19-inch fit preview',spec(19,8,225,40,null),spec(19,9.5,255,35,null)),
 'e39-style33-preview':pair('bmw-e39','radial','E39 Style 33 · 525i trim candidate',spec(16,7,225,55,20)),
 'f82-513m-preview':pair('bmw-m4-f82','v','F82 M4 Style 513M · 18-inch fit preview',spec(18,9,255,40,29),spec(18,10,275,40,40)),
 'z4-style295-preview':pair('bmw-z4-35is','star','Z4 35is Style 295 · 18-inch fit preview',spec(18,8,225,40,29),spec(18,8.5,255,35,40))
});
export const wheelPreviewFor=(style,car)=>!!BMW_WHEEL_PREVIEWS[style]&&BMW_WHEEL_PREVIEWS[style].car===car;
const lathe=points=>{const g=new T.LatheGeometry(points.map(([r,z])=>new T.Vector2(r,z)),64);g.rotateX(Math.PI/2);return g;};
function cylinder(r,h,z,segments=32){const g=new T.CylinderGeometry(r,r,h,segments);g.rotateX(Math.PI/2);g.translate(0,0,z);return g;}
function merge(gs){const p=gs.map(g=>g.index?g.toNonIndexed():g.clone()),g=mergeGeometries(p);p.forEach(x=>x.dispose());gs.forEach(x=>x.dispose());if(!g)throw Error('BMW wheel mesh merge failed');g.computeBoundingBox();g.computeBoundingSphere();return g;}
function add(root,name,g,mat){const o=new T.Mesh(g,mat);o.name=name;root.add(o);return o;}
const metal=(name,color,roughness=.32)=>new T.MeshStandardMaterial({name,color,metalness:.77,roughness});
function extrusion(shape,depth,bevel){return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:6});}
function curvedSpoke(r,start,end,wa,wb,sweep,z0,z1,angle,ridge=0){
 const s=new T.Shape(),x0=r*start,x1=r*end,len=x1-x0,a=r*wa,b=r*wb,dy=r*sweep;
 s.moveTo(x0,-a);s.quadraticCurveTo(x0+len*.40,-a*.85+dy*.3,x1,-b+dy);
 s.lineTo(x1,b+dy);s.quadraticCurveTo(x0+len*.40,a*.85+dy*.3,x0,a);s.closePath();
 const g=extrusion(s,.008,.0018),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const t=T.MathUtils.smoothstep(p.getX(i),x0,x1),mid=dy*t,half=T.MathUtils.lerp(a,b,t),edge=T.MathUtils.clamp(Math.abs(p.getY(i)-mid)/half,0,1);p.setZ(i,p.getZ(i)+T.MathUtils.lerp(z0,z1,t)+ridge*(1-edge));}
 g.computeVertexNormals();g.rotateZ(angle);return g;
}
export function buildBMWWheelPreview(style,axle='front'){
 const data=BMW_WHEEL_PREVIEWS[style];if(!data||!['front','rear'].includes(axle))throw RangeError('Invalid BMW factory wheel trial');
 const d=data[axle],r=d.rimDiameter/2,w=d.tyreWidth/2,half=d.rimWidth/2,t=r+d.tyreWidth*d.aspect,lip=half+.004,back=-lip,face=lip-.018,hub=(d.offset??0)+.018;
 const group=new T.Group();group.name='BMWFactoryWheelTrial';group.userData={...d,axle,style,tyreRadius:t,fitVerified:false};
 const alloy=metal('BMWFactoryPreviewAlloy',data.kind==='v'?'#777e86':'#b9bec4'),edge=metal('BMWFactoryPreviewLip','#c6cbd0',.27),hardware=metal('BMWFactoryPreviewHardware','#42484d',.39);
 const barrel=lathe([[r-.017,back],[r+.009,back],[r+.009,back+.009],[r-.005,back+.018],[r-.005,face-.015],[r+.009,lip-.01],[r+.009,lip],[r-.011,lip],[r-.018,lip-.015],[r-.017,back]]);
 add(group,'BMWFactoryPreviewBarrel',barrel,edge);
 const parts=[],sp=(start,end,a,b,sweep,z0,z1,angle,ridge=0)=>parts.push(curvedSpoke(r,start,end,a,b,sweep,z0,z1,angle,ridge));
 if(data.kind==='weave'){
  // Style 5 has a covered centre and interwoven Y branches, not straight rods.
  for(let i=0;i<20;i++){const a=i*Math.PI/10;for(const sign of [-1,1])sp(.38,.91,.024,.019,sign*.105,hub+.015,face-.006,a+sign*.035);}
  parts.push(cylinder(r*.38,.018,hub+.019,48));
  const cap=cylinder(r*.285,.012,hub+.034,6);add(group,'BMWFactoryPreviewHexCap',cap,alloy);
 }else if(data.kind==='radial'){
  // Radial Style 33: twenty rounded, tapered slots cut through the cast face.
  const disc=new T.Shape();disc.absarc(0,0,r*.975,0,Math.PI*2,false);
  for(let i=0;i<20;i++){const angle=i*Math.PI/10,coords=[[.41,-.039],[.83,-.070],[.91,-.052],[.91,.052],[.83,.070],[.41,.039]],h=new T.Path();
   const p=([x,y])=>new T.Vector2(r*(x*Math.cos(angle)-y*Math.sin(angle)),r*(x*Math.sin(angle)+y*Math.cos(angle)));
   // Rounded ends preserve material between slots.
   const q=coords.map(p);h.moveTo(q[0].x,q[0].y);h.lineTo(q[1].x,q[1].y);h.quadraticCurveTo(q[2].x,q[2].y,q[3].x,q[3].y);h.lineTo(q[4].x,q[4].y);h.lineTo(q[5].x,q[5].y);h.quadraticCurveTo(...p([.36,0]).toArray(),q[0].x,q[0].y);disc.holes.push(h);}
  const g=extrusion(disc,.012,.002),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const rad=Math.hypot(p.getX(i),p.getY(i));p.setZ(i,p.getZ(i)+T.MathUtils.lerp(hub,face,T.MathUtils.smoothstep(rad,r*.37,r*.95))-.012);}g.computeVertexNormals();parts.push(g);
 }else if(data.kind==='star'){
  // Five broad sculpted, faceted Style 295 spokes.
  for(let i=0;i<5;i++)sp(.30,.97,.125,.095,.035,hub,face,i*2*Math.PI/5,.008);
 }else if(data.kind==='v'){
  // 513M forged wheel: five V pairs, concave centre and thin outer tips.
  for(let i=0;i<5;i++)for(const sign of [-1,1])sp(.31,.97,.070,.025,sign*.145,hub,face,i*2*Math.PI/5+sign*.075,.003);
 }else{
  // GTR road wheel reference: narrow paired spokes, machined silver face.
  for(let i=0;i<10;i++)for(const sign of [-1,1])sp(.36,.96,.026,.020,sign*.022,hub,face,i*Math.PI/5+sign*.055,.002);
 }
 if(data.kind!=='weave'){
  const h=new T.Shape();h.absarc(0,0,.084,0,Math.PI*2,false);
  for(let i=0;i<5;i++){const a=i*2*Math.PI/5,q=new T.Path();q.absarc(.060*Math.cos(a),.060*Math.sin(a),.012,0,Math.PI*2,true);h.holes.push(q);}
  const g=extrusion(h,.012,.0015);g.translate(0,0,hub-.012);parts.push(g);
  const bolts=[];for(let i=0;i<5;i++){const a=i*2*Math.PI/5,b=cylinder(.008,.009,hub-.005,12);b.translate(.060*Math.cos(a),.060*Math.sin(a),0);bolts.push(b);}add(group,'BMWFactoryPreviewLugs',merge(bolts),hardware);
 }
 add(group,'BMWFactoryPreviewFace',merge(parts),alloy);
 add(group,'BMWFactoryPreviewCap',cylinder(.031,.006,data.kind==='weave'?hub+.043:hub+.006),hardware);
 const tyre=lathe([[r-.003,-half],[r+.012,-w+.004],[t-.020,-w],[t-.004,-w*.86],[t,-w*.70],[t,w*.70],[t-.004,w*.86],[t-.020,w],[r+.012,w-.004],[r-.003,half],[r-.003,-half]]);
 add(group,'BMWFactoryPreviewTyre',tyre,new T.MeshStandardMaterial({name:'BMWFactoryPreviewRubber',color:'#151719',roughness:.94}));
 return group;
}
