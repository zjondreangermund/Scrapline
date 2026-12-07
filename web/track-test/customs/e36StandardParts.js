import * as T from 'three';
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// Standard E36 coupe exterior, fitted to this asset's measured body joins.
// Reference: BMW Group Classic 328i coupe AF-42285-1 (plain production trim).
const standard=(name,color,roughness=.5,metalness=.1)=>new T.MeshStandardMaterial({name,color,roughness,metalness});
const rubber=()=>standard('E36StandardRubber','#202326',.76,.03);
function mesh(part,name,g,m){const o=new T.Mesh(g,m);o.name=name;part.add(o);return o;}
function rectangle(x,y,w,h,r=.003){const s=new T.Shape();s.moveTo(x-w/2+r,y-h/2);s.lineTo(x+w/2-r,y-h/2);s.quadraticCurveTo(x+w/2,y-h/2,x+w/2,y-h/2+r);s.lineTo(x+w/2,y+h/2-r);s.quadraticCurveTo(x+w/2,y+h/2,x+w/2-r,y+h/2);s.lineTo(x-w/2+r,y+h/2);s.quadraticCurveTo(x-w/2,y+h/2,x-w/2,y+h/2-r);s.lineTo(x-w/2,y-h/2+r);s.quadraticCurveTo(x-w/2,y-h/2,x-w/2+r,y-h/2);return s;}
function compactMerge(geometries){const gs=geometries.map(g=>g.index?g.toNonIndexed():g);const result=mergeGeometries(gs);for(const g of new Set([...gs,...geometries]))g.dispose();return result;}
function skin(shape,zAt,{depth=.035,front=true,highPrecision=false}={}){
 const source=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:1,curveSegments:3});
 // Bend a subdivided cap, not a few long planar triangles. Remove zero-area
 // cap slivers before bending, which would otherwise create overlapping faces.
 const p=source.attributes.position,keep=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);if(b.cross(c).lengthSq()>1e-16)keep.push(i,i+1,i+2);}
 source.setIndex(keep);source.clearGroups();const g=new TessellateModifier(highPrecision?.035:.06,highPrecision?7:5).modify(source);source.dispose();const v=g.attributes.position,n=g.attributes.normal,normal=new T.Vector3();
 for(let i=0;i<v.count;i++){const x=v.getX(i),y=v.getY(i),d=v.getZ(i);const dx=(zAt(x+.001,y)-zAt(x-.001,y))/.002,dy=(zAt(x,y+.001)-zAt(x,y-.001))/.002,sign=front?1:-1;normal.fromBufferAttribute(n,i);normal.set(normal.x-dx*normal.z/sign,normal.y-dy*normal.z/sign,normal.z/sign).normalize();n.setXYZ(i,normal.x,normal.y,normal.z);v.setZ(i,zAt(x,y)+sign*(d-depth));}
 if(!front){const q=g.attributes.position;for(let i=0;i<q.count;i+=3){for(const attr of Object.values(g.attributes)){for(let k=0;k<attr.itemSize;k++){const a=attr.getComponent(i+1,k);attr.setComponent(i+1,k,attr.getComponent(i+2,k));attr.setComponent(i+2,k,a);}}}}
 g.computeBoundingBox();g.computeBoundingSphere();return g;
}
// Smooth minimum joins two limiting surfaces with a continuous first derivative.
 // Outside the narrow transition the measured surface remains unchanged.
 export function smoothSeamMin(a,b,width=.008){
  const h=Math.max(width-Math.abs(a-b),0)/width;
  return Math.min(a,b)-h*h*width*.25;
 }
 export function standardBumper(part,slot,paint,joinGeometry){
 const front=slot==='front',w=front?1.63:1.666,top=front?.50065:.6268,bottom=front?.265:.335,direction=front?1:-1;
 // Monotone spline through measured upper-shell mounting points. A ray at
 // one height can hit an imported intake's back wall, creating false ridges.
 const points=front?[[0,2.0633],[.15,2.058],[.30,2.040],[.42,2.015],[.51,1.963],[.61,1.936],[.72,1.893],[.79,1.835],[.815,1.645]]:[[0,-2.147],[.3,-2.139],[.5,-2.116],[.65,-2.09],[.72,-2.05],[.79,-1.80],[.833,-1.441]];
 const slopes=points.slice(1).map((p,i)=>(p[1]-points[i][1])/(p[0]-points[i][0])),derivatives=points.map((p,i)=>i===0?slopes[0]:i===points.length-1?slopes.at(-1):slopes[i-1]*slopes[i]<=0?0:2/(1/slopes[i-1]+1/slopes[i]));
 const zAt=(x,y)=>{x=Math.abs(x);let i=points.findIndex((p,i)=>i<points.length-1&&x<=points[i+1][0]);if(i<0)i=points.length-2;const [a,za]=points[i],[b,zb]=points[i+1],h=b-a,t=T.MathUtils.clamp((x-a)/h,0,1);let z=(2*t*t*t-3*t*t+1)*za+(t*t*t-2*t*t+t)*h*derivatives[i]+(-2*t*t*t+3*t*t)*zb+(t*t*t-t*t)*h*derivatives[i+1]-direction*(front?.012:.016)*T.MathUtils.smoothstep(top-y,.10,.24);if(!front&&x>.79){const dy=y-.38,arch=-1.234-Math.sqrt(Math.max(0,.325*.325-dy*dy))-.008;z=smoothSeamMin(z,arch);}return z;};
 // Paint and rubber occupy separate bands. Layering a trim strip over a
 // differently tessellated curved cap caused intersections on mobile GPUs.
 const lowerBottom=front?bottom:.437,lowerTop=front?.4425:.5305,upperBottom=front?.480:.574;
 const lower=rectangle(0,(lowerBottom+lowerTop)/2,w,lowerTop-lowerBottom,.005),upper=rectangle(0,(upperBottom+top)/2,w,top-upperBottom,.003),holes=front?[[0,.320,.98,.084],[-.619,.319,.155,.076],[.619,.319,.155,.076]]:[];
 if(front){upper.curves=[];upper.moveTo(-w/2,upperBottom);upper.lineTo(w/2,upperBottom);for(let x=w/2;x>=-w/2-.001;x-=w/40)upper.lineTo(x,.486+.014*T.MathUtils.smoothstep(Math.abs(x),.25,.42));upper.closePath();}
 for(const [x,y,width,height] of holes){const path=rectangle(x,y,width,height,.006);lower.holes.push(new T.Path(path.getPoints(2)));}
 mesh(part,'E36Standard_'+slot+'_PaintedShell',compactMerge([skin(lower,zAt,{front,highPrecision:true}),skin(upper,zAt,{front,highPrecision:true})]),new T.MeshPhysicalMaterial({name:'BodyPaintE36StandardBumper',color:paint,metalness:.15,roughness:.34,clearcoat:.65,clearcoatRoughness:.26}));
 const strip=rectangle(0,front?.461:.552,w-.008,front?.033:.039,.004);mesh(part,'E36Standard_'+slot+'_RubberMoulding',skin(strip,(x,y)=>zAt(x,y)+direction*.018,{front,depth:.009}),rubber());
 if(front){
  const slats=[];for(let y=.286;y<.363;y+=.015)slats.push(skin(rectangle(0,y,.968,.007,.001),(x,y)=>zAt(x,y)-.020,{depth:.005}));
  mesh(part,'E36StandardHorizontalIntakeSlats',compactMerge(slats),rubber());mesh(part,'E36StandardRecessedIntake',skin(rectangle(0,.320,.985,.087),(x,y)=>zAt(x,y)-.040,{depth:.004}),standard('E36StandardIntakeShadow','#0a0d10',.95,0));
  for(const x of [-.619,.619]){
   mesh(part,'E36StandardRectangularFogLampHousing',skin(rectangle(x,.319,.159,.080,.004),(x,y)=>zAt(x,y)-.006,{depth:.007}),rubber());
   mesh(part,'E36StandardRectangularFogLamp',skin(rectangle(x,.319,.141,.060,.003),(x,y)=>zAt(x,y)+.003,{depth:.006}),standard('E36StandardFogLens','#aeb7b5',.24,.48));
  }
  mesh(part,'E36StandardNumberPlateFrame',skin(rectangle(0,.445,.510,.094,.004),(x,y)=>zAt(x,y)+.011,{depth:.010}),rubber());mesh(part,'E36StandardNumberPlate',skin(rectangle(0,.445,.489,.075,.002),(x,y)=>zAt(x,y)+.023,{depth:.002}),standard('E36StandardPlate','#d9dad5',.65,.04));
 }else mesh(part,'E36StandardRearLowerValance',skin(rectangle(0,.385,w-.055,.100,.004),(x,y)=>zAt(x,y)-.004,{front:false,depth:.009}),rubber());
 part.userData.factoryReference='BMW standard E36 coupe / AF-42285-1';part.userData.factoryGeometry=true;
}
export function standardHeadlamp(part,side,paint,{cover,corner,backing},style='original'){
 const dark=style==='smoke',reflectors=[],bulbs=[],ribs=[];
 // Keep the measured cover and indicator outlines. New silver reflector bowls
 // sit behind ribbed glass. No emissive halos or aftermarket projector rings.
 for(const {g} of backing)g.dispose();
 for(const {g} of cover){const back=g.clone();back.translate(0,0,-.105);mesh(part,'E36StandardHeadlampHousing',back,rubber());}
 for(const x of [.417,.573]){
  const cx=side*x,z=x<.5?1.916:1.880,profile=[new T.Vector2(.006,-.047),new T.Vector2(.015,-.040),new T.Vector2(.033,-.022),new T.Vector2(.047,0),new T.Vector2(.049,.002)];
  const g=new T.LatheGeometry(profile,32);g.rotateX(Math.PI/2);g.rotateY(side*.18);g.translate(cx,.596,z-.006);reflectors.push(g);
  const bulb=new T.SphereGeometry(.009,12,8);bulb.scale(1,1,.65);bulb.translate(cx,.596,z-.013);bulbs.push(bulb);
 }
 const reflectorMaterial=standard('E36StandardHeadlightReflector','#b7c0c4',.28,.72);reflectorMaterial.side=T.DoubleSide;mesh(part,'E36StandardHeadlampReflectors',compactMerge(reflectors),reflectorMaterial);mesh(part,'E36StandardHeadlampBulbs',compactMerge(bulbs),standard('E36StandardHeadlightBulb','#ece4cc',.28,.3));
 for(const {g} of cover){const mat=standard('E36StandardHeadlightGlass',dark?'#56616b':'#d3deda',.19,.06);mat.transparent=true;mat.opacity=dark?.45:.18;mat.depthWrite=false;mesh(part,'E36StandardHeadlampGlass',g,mat);
  // Shallow vertical lens fluting follows the real curved cover via ray hits.
  const target=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));target.updateMatrixWorld(true);const ray=new T.Raycaster();
  for(let x=.337;x<.663;x+=.010){const points=[];for(let y=.548;y<.650;y+=.012){ray.set(new T.Vector3(side*x,y,2.1),new T.Vector3(0,0,-1));const hit=ray.intersectObject(target)[0];if(hit)points.push(hit.point.clone().add(new T.Vector3(0,0,.0008)));}if(points.length>1)ribs.push(new T.TubeGeometry(new T.CatmullRomCurve3(points),points.length-1,.00045,3,false));}
  target.material.dispose();
 }
 if(ribs.length){const mat=standard('E36StandardGlassFluting','#cbd3d3',.24,.15);mat.transparent=true;mat.opacity=.32;mat.depthWrite=false;mesh(part,'E36StandardHeadlampLensFluting',compactMerge(ribs),mat);}
 for(const {g} of corner)mesh(part,'E36StandardAmberIndicator',g,standard('E36StandardAmberIndicatorLens','#de710c',.32,.18));
 part.userData.factoryGeometry=true;
}
