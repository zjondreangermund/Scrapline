import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// Standard E36 coupe exterior, fitted to this asset's measured body joins.
// Reference: BMW Group Classic 328i coupe AF-42285-1 (plain production trim).
const standard=(name,color,roughness=.5,metalness=.1)=>new T.MeshStandardMaterial({name,color,roughness,metalness});
const rubber=()=>standard('E36StandardRubber','#202326',.76,.03);
function mesh(part,name,g,m){const o=new T.Mesh(g,m);o.name=name;part.add(o);return o;}
function rectangle(x,y,w,h,r=.003){const s=new T.Shape();s.moveTo(x-w/2+r,y-h/2);s.lineTo(x+w/2-r,y-h/2);s.quadraticCurveTo(x+w/2,y-h/2,x+w/2,y-h/2+r);s.lineTo(x+w/2,y+h/2-r);s.quadraticCurveTo(x+w/2,y+h/2,x+w/2-r,y+h/2);s.lineTo(x-w/2+r,y+h/2);s.quadraticCurveTo(x-w/2,y+h/2,x-w/2,y+h/2-r);s.lineTo(x-w/2,y-h/2+r);s.quadraticCurveTo(x-w/2,y-h/2,x-w/2+r,y-h/2);return s;}
function compactMerge(geometries){const gs=geometries.map(g=>g.index?g.toNonIndexed():g);const result=mergeGeometries(gs);for(const g of new Set([...gs,...geometries]))g.dispose();return result;}
// Slice all triangles on the same lattice before bending. Independent longest-
// edge subdivision leaves T-junctions that open into dark cracks on a curve.
function joinedGrid(source){
 const arrays=Object.fromEntries(Object.keys(source.attributes).map(k=>[k,[]])),p=source.attributes.position,step=.035;
 const clip=(poly,axis,bound,greater)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=a.position[axis]-bound,db=b.position[axis]-bound,inside=greater?da>=-1e-9:da<=1e-9;if(inside)out.push(a);if((da< -1e-9&&db>1e-9)||(da>1e-9&&db< -1e-9)){const t=da/(da-db),v={};for(const k of Object.keys(arrays))v[k]=a[k].map((v,i)=>v+(b[k][i]-v)*t);v.position[axis]=bound;out.push(v);}}return out;};
 for(let i=0;i<p.count;i+=3){const tri=[0,1,2].map(j=>Object.fromEntries(Object.entries(source.attributes).map(([k,a])=>[k,Array.from({length:a.itemSize},(_,c)=>a.getComponent(i+j,c))]))),xs=tri.map(v=>v.position[0]),ys=tri.map(v=>v.position[1]);
  for(let ix=Math.floor(Math.min(...xs)/step);ix<=Math.floor(Math.max(...xs)/step);ix++)for(let iy=Math.floor(Math.min(...ys)/.08);iy<=Math.floor(Math.max(...ys)/.08);iy++){
   let poly=clip(tri,0,ix*step,true);poly=clip(poly,0,(ix+1)*step,false);poly=clip(poly,1,iy*.08,true);poly=clip(poly,1,(iy+1)*.08,false);
   for(let j=1;j<poly.length-1;j++){const vs=[poly[0],poly[j],poly[j+1]],a=new T.Vector3(...vs[0].position),b=new T.Vector3(...vs[1].position).sub(a),c=new T.Vector3(...vs[2].position).sub(a);if(b.cross(c).lengthSq()<1e-18)continue;for(const v of vs)for(const k of Object.keys(arrays))arrays[k].push(...v[k]);}
  }
 }
 const g=new T.BufferGeometry();for(const [k,a] of Object.entries(source.attributes))g.setAttribute(k,new T.Float32BufferAttribute(arrays[k],a.itemSize));return g;
}
function skin(shape,zAt,{depth=.035,front=true,warp}={}){
 const source=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:1,curveSegments:3}),g=joinedGrid(source);source.dispose();
 const v=g.attributes.position,n=g.attributes.normal,normal=new T.Vector3(),q=(x,y)=>warp?warp(x,y,zAt(x,y)):new T.Vector3(x,y,zAt(x,y)),jacobian=new T.Matrix3(),normalMatrix=new T.Matrix3(),sign=front?1:-1;
 for(let i=0;i<v.count;i++){const x=v.getX(i),y=v.getY(i),d=v.getZ(i),a=q(x,y),dx=q(x+.0001,y).sub(q(x-.0001,y)).multiplyScalar(5000),dy=q(x,y+.0001).sub(q(x,y-.0001)).multiplyScalar(5000);const outward=warp?dx.clone().cross(dy).normalize().multiplyScalar(sign):new T.Vector3(0,0,sign);jacobian.set(dx.x,dy.x,outward.x,dx.y,dy.y,outward.y,dx.z,dy.z,outward.z);normalMatrix.copy(jacobian).invert().transpose();normal.fromBufferAttribute(n,i).applyMatrix3(normalMatrix).normalize();n.setXYZ(i,normal.x,normal.y,normal.z);if(warp){a.addScaledVector(outward,(d-depth)*(1-.9*T.MathUtils.smoothstep(Math.abs(x),.75,warp.edge||.833)));if(warp.customFront){const side=T.MathUtils.smoothstep(Math.abs(a.x),.735,.750),low=T.MathUtils.smoothstep(a.y,.265,.28)*(1-T.MathUtils.smoothstep(a.y,.32,.335));a.z+=Math.max(0,1.682-a.z)*side*low;}}else a.z+=sign*(d-depth);v.setXYZ(i,a.x,a.y,a.z);}
 if(!front)for(let i=0;i<v.count;i+=3)for(const attr of Object.values(g.attributes))for(let k=0;k<attr.itemSize;k++){const a=attr.getComponent(i+1,k);attr.setComponent(i+1,k,attr.getComponent(i+2,k));attr.setComponent(i+2,k,a);}
 g.computeBoundingBox();g.computeBoundingSphere();return g;
}
// Read the actual upper mounting rail and arch end from the authored bumper.
// The rail falls from the boot to the wheel arch; a constant-height rectangle
// cannot meet that edge, even when its overall width is correct.
function rearFit(geometry,baseZ){
 const p=geometry.attributes.position,idx=geometry.index,triangles=[];for(let i=0;i<(idx?.count||p.count);i+=3)triangles.push([0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,idx?idx.getX(i+k):i+k)));
 const section=(axis,value)=>{const points=[];for(const tri of triangles)for(let i=0;i<3;i++){const a=tri[i],b=tri[(i+1)%3],da=a.getComponent(axis)-value,db=b.getComponent(axis)-value;if(da*db<0)points.push(a.clone().lerp(b,da/(da-db)));}return points;},rail=[];
 for(let x=0;x<=.834;x+=.004){const pts=section(0,Math.min(x,.8329)).filter(v=>v.z< -1.43);if(!pts.length)continue;pts.sort((a,b)=>b.y-a.y||a.z-b.z);rail.push([x,pts[0].y,pts[0].z]);}
 const arch=[];for(let y=.33;y<=.596;y+=.004){const pts=section(1,y).filter(v=>v.x>.7);if(!pts.length)continue;pts.sort((a,b)=>b.z-a.z||b.x-a.x);arch.push([y,pts[0].x,pts[0].z]);}
 const sample=(points,t)=>{let i=points.findIndex((p,i)=>i<points.length-1&&t<=points[i+1][0]);if(i<0)i=points.length-2;const a=points[i],b=points[i+1],f=T.MathUtils.clamp((t-a[0])/(b[0]-a[0]),0,1);return [T.MathUtils.lerp(a[1],b[1],f),T.MathUtils.lerp(a[2],b[2],f)];};
 return (x,y,z)=>{const u=T.MathUtils.clamp(Math.abs(x)/.833,0,1),[topY,topZ]=sample(rail,Math.abs(x)),t=(y-.335)/(.6268-.335),yy=.335+t*(topY-.335),[archX,archZ]=sample(arch,yy),f=T.MathUtils.smoothstep(u,.80,1),xx=Math.sign(x)*(Math.abs(x)+(archX-.833)*f),zz=T.MathUtils.lerp(topZ-.035*(1-t),archZ,f);return new T.Vector3(xx,yy,zz+z-baseZ(x,y));};
}
function frontFit(geometry,baseZ){
 const p=geometry.attributes.position,idx=geometry.index,triangles=[];for(let i=0;i<(idx?.count||p.count);i+=3)triangles.push([0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,idx?idx.getX(i+k):i+k)));
 const section=(axis,value)=>{const points=[];for(const tri of triangles)for(let i=0;i<3;i++){const a=tri[i],b=tri[(i+1)%3],da=a.getComponent(axis)-value,db=b.getComponent(axis)-value;if(da*db<0)points.push(a.clone().lerp(b,da/(da-db)));}return points;},rail=[],arch=[];
 for(let x=0;x<=.816;x+=.004){const pts=section(0,Math.min(x,.8142)).filter(v=>v.z>1.63);if(!pts.length)continue;pts.sort((a,b)=>b.y-a.y||b.z-a.z);rail.push([x,pts[0].y,pts[0].z]);}
 for(let y=.26;y<=.504;y+=.004){const pts=section(1,y).filter(v=>v.x>.7);if(!pts.length)continue;const z=Math.min(...pts.map(v=>v.z)),end=pts.filter(v=>v.z<z+.0015).sort((a,b)=>b.x-a.x)[0];arch.push([y,end.x,z]);}
 const sample=(points,t)=>{let i=points.findIndex((p,i)=>i<points.length-1&&t<=points[i+1][0]);if(i<0)i=points.length-2;const a=points[i],b=points[i+1],f=T.MathUtils.clamp((t-a[0])/(b[0]-a[0]),0,1);return [T.MathUtils.lerp(a[1],b[1],f),T.MathUtils.lerp(a[2],b[2],f)];};
 const fit=(x,y,z)=>{const u=T.MathUtils.clamp(Math.abs(x)/.815,0,1),[topY,topZ]=sample(rail,Math.abs(x)),t=(y-.265)/(.50065-.265),yy=.265+t*(topY-.265),[archX,archZ]=sample(arch,yy),f=T.MathUtils.smoothstep(u,.79,1),xx=Math.sign(x)*(Math.abs(x)+(archX-.815)*f),zz=T.MathUtils.lerp(topZ+.022*(1-t),archZ,f);return new T.Vector3(xx,yy,zz+z-baseZ(x,y));};fit.edge=.815;return fit;
}
// A rounded trapezoidal opening in the same fitted panel coordinate space.
function shapedVent(x,y,w,h,flare=.10){
 const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,k=Math.min(.010,h*.15),f=w*flare;
 const q=new T.Shape();q.moveTo(l+f+k,b);q.lineTo(r-f-k,b);q.quadraticCurveTo(r-f,b,r-f+k,b+k);q.lineTo(r-k,t-k);q.quadraticCurveTo(r,t,r-k,t);q.lineTo(l+k,t);q.quadraticCurveTo(l,t,l+k,t-k);q.lineTo(l+f-k,b+k);q.quadraticCurveTo(l+f,b,l+f+k,b);q.closePath();return q;
}
export function standardBumper(part,slot,paint,joinGeometry,style='original'){
 const front=slot==='front',w=front?1.63:1.666,top=front?.50065:.6268,bottom=front?.265:.335,direction=front?1:-1;
 // Monotone spline through measured upper-shell mounting points. A ray at
 // one height can hit an imported intake's back wall, creating false ridges.
 const points=front?[[0,2.0633],[.15,2.058],[.30,2.040],[.42,2.015],[.51,1.963],[.61,1.936],[.72,1.893],[.79,1.835],[.815,1.645]]:[[0,-2.147],[.3,-2.139],[.5,-2.116],[.65,-2.09],[.72,-2.05],[.79,-1.80],[.833,-1.441]];
 const slopes=points.slice(1).map((p,i)=>(p[1]-points[i][1])/(p[0]-points[i][0])),derivatives=points.map((p,i)=>i===0?slopes[0]:i===points.length-1?slopes.at(-1):slopes[i-1]*slopes[i]<=0?0:2/(1/slopes[i-1]+1/slopes[i]));
 const zAt=(x,y)=>{x=Math.abs(x);let i=points.findIndex((p,i)=>i<points.length-1&&x<=points[i+1][0]);if(i<0)i=points.length-2;const [a,za]=points[i],[b,zb]=points[i+1],h=b-a,t=T.MathUtils.clamp((x-a)/h,0,1);let z=(2*t*t*t-3*t*t+1)*za+(t*t*t-2*t*t+t)*h*derivatives[i]+(-2*t*t*t+3*t*t)*zb+(t*t*t-t*t)*h*derivatives[i+1]-direction*(front?.012:.016)*T.MathUtils.smoothstep(top-y,.10,.24);if(!front&&x>.79){const dy=y-.38,arch=-1.234-Math.sqrt(Math.max(0,.325*.325-dy*dy))-.008;z=Math.min(z,arch);}return z;};
 const aero=style==='e36-aero',meshStyle=style==='e36-mesh',custom=aero||meshStyle,fit=front?frontFit(joinGeometry,zAt):rearFit(joinGeometry,zAt),warp=(x,y,z)=>{const v=fit(x,y,z),f=(1-T.MathUtils.smoothstep(Math.abs(x),.62,.79))*(1-T.MathUtils.smoothstep(y,front?.37:.44,front?.49:.59));if(custom){v.y-=(aero?.032:.055)*f;v.z+=direction*(aero?.030:.055)*f;}return v;};warp.edge=front?.815:.833;warp.customFront=front&&custom;const panel=(shape,z,options={})=>skin(shape,z,{...options,warp});
 // Paint and rubber occupy separate bands. Layering a trim strip over a
 // differently tessellated curved cap caused intersections on mobile GPUs.
 const lowerBottom=front?bottom:.437,lowerTop=front?.4425:.5305,upperBottom=front?.480:.574;
 const lower=rectangle(0,(lowerBottom+lowerTop)/2,w,lowerTop-lowerBottom,.005),upper=rectangle(0,(upperBottom+top)/2,w,top-upperBottom,.003),holes=front?(aero?[[0,.328,1.06,.112],[-.651,.324,.135,.085],[.651,.324,.135,.085]]:meshStyle?[[0,.326,.70,.103],[-.559,.321,.235,.095],[.559,.321,.235,.095]]:[[0,.320,.98,.084],[-.619,.319,.155,.076],[.619,.319,.155,.076]]):custom?(aero?[[0,.405,.88,.093],[-.60,.436,.19,.070],[.60,.436,.19,.070]]:[[0,.408,1.08,.112],[-.66,.486,.15,.075],[.66,.486,.15,.075]]):[];
 if(front){upper.curves=[];upper.moveTo(-w/2,upperBottom);upper.lineTo(w/2,upperBottom);for(let x=w/2;x>=-w/2-.001;x-=w/40)upper.lineTo(x,.486+.014*T.MathUtils.smoothstep(Math.abs(x),.25,.42));upper.closePath();}
 const full=custom?rectangle(0,(bottom+top)/2,w,top-bottom,.005):null;
 if(custom&&front){full.curves=[];full.moveTo(-w/2,bottom);full.quadraticCurveTo(-w/2+.01,bottom-.002,-w/2+.018,bottom);full.lineTo(w/2-.018,bottom);full.quadraticCurveTo(w/2-.01,bottom-.002,w/2,bottom);full.lineTo(w/2,.500);for(let x=w/2;x>=-w/2-.001;x-=w/40)full.lineTo(x,.486+.014*T.MathUtils.smoothstep(Math.abs(x),.25,.42));full.closePath();}
 for(const [x,y,width,height] of holes){const path=custom?shapedVent(x,y,width,height,aero?.075:.14):rectangle(x,y,width,height,.006);(full||lower).holes.push(new T.Path(path.getPoints(custom?4:2)));}
 // Modified bumpers have a continuous painted shell: no stock rubber band
 // interrupting the face. The stock assembly remains exactly as before.
 mesh(part,'E36Standard_'+slot+'_PaintedShell',custom?panel(full,zAt,{front}):compactMerge([panel(lower,zAt,{front,highPrecision:true}),panel(upper,zAt,{front,highPrecision:true})]),new T.MeshPhysicalMaterial({name:'BodyPaintE36StandardBumper',color:paint,metalness:.15,roughness:.34,clearcoat:.65,clearcoatRoughness:.26}));
 if(!custom){const strip=rectangle(0,front?.461:.552,w-.008,front?.033:.039,.004);mesh(part,'E36Standard_'+slot+'_RubberMoulding',panel(strip,(x,y)=>zAt(x,y)+direction*.018,{front,depth:.009}),rubber());}
 if(front){
  if(custom){const inserts=[];for(const [x,y,w,h] of holes){inserts.push(panel(shapedVent(x,y,w-.010,h-.010,aero?.075:.14),(x,y)=>zAt(x,y)-.026,{depth:.005}));}mesh(part,'E36CustomRecessedVents',compactMerge(inserts),rubber());const bars=[];for(const [x,y,w,h] of holes)for(let a=x-w/2+w*.15+.008;a<x+w/2-w*.15-.008;a+=aero?.033:.025)bars.push(panel(rectangle(a,y,.003,h-.01,.001),(x,y)=>zAt(x,y)-.016,{depth:.003}));mesh(part,'E36CustomVentMesh',compactMerge(bars),standard('E36VentMetal','#343b41',.57,.5));
  }else{
  const slats=[];for(let y=.286;y<.363;y+=.015)slats.push(panel(rectangle(0,y,.968,.007,.001),(x,y)=>zAt(x,y)-.020,{depth:.005}));
  mesh(part,'E36StandardHorizontalIntakeSlats',compactMerge(slats),rubber());mesh(part,'E36StandardRecessedIntake',panel(rectangle(0,.320,.985,.087),(x,y)=>zAt(x,y)-.040,{depth:.004}),standard('E36StandardIntakeShadow','#0a0d10',.95,0));
  for(const x of [-.619,.619]){
   mesh(part,'E36StandardRectangularFogLampHousing',panel(rectangle(x,.319,.159,.080,.004),(x,y)=>zAt(x,y)-.006,{depth:.007}),rubber());
   mesh(part,'E36StandardRectangularFogLamp',panel(rectangle(x,.319,.141,.060,.003),(x,y)=>zAt(x,y)+.003,{depth:.006}),standard('E36StandardFogLens','#aeb7b5',.24,.48));
  }
  }
  mesh(part,'E36StandardNumberPlateFrame',panel(rectangle(0,.445,.510,.094,.004),(x,y)=>zAt(x,y)+.011,{depth:.010}),rubber());mesh(part,'E36StandardNumberPlate',panel(rectangle(0,.445,.489,.075,.002),(x,y)=>zAt(x,y)+.023,{depth:.002}),standard('E36StandardPlate','#d9dad5',.65,.04));
 }else if(custom){
  const vents=holes.map(([x,y,w,h])=>panel(shapedVent(x,y,w-.008,h-.008,aero?.075:.14),(x,y)=>zAt(x,y)+.026,{front:false,depth:.004}));
  mesh(part,'E36CustomRearVentInserts',compactMerge(vents),standard('E36RecessedDiffuser','#12171c',.56,.10));
  const fins=[];for(const x of (aero?[-.28,0,.28]:[-.40,-.20,0,.20,.40])){
   const a=warp(x,.375,zAt(x,.375)+.018),b=warp(x,.431,zAt(x,.431)+.018);
   const shape=new T.Shape();shape.moveTo(a.z+.055,a.y+.004);shape.lineTo(a.z-.030,a.y-.011);shape.quadraticCurveTo(a.z-.038,a.y-.015,a.z-.028,a.y+.008);shape.lineTo(b.z+.006,b.y);shape.lineTo(b.z+.045,b.y);shape.closePath();
   const fin=new T.ExtrudeGeometry(shape,{depth:.006,bevelEnabled:true,bevelSize:.0015,bevelThickness:.0015,bevelSegments:1,curveSegments:3});
   // Original section in (z,y), extruded into x; the rotation keeps winding.
   const p=fin.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,a.x-p.getZ(i)+.003,p.getY(i),p.getX(i));fin.computeVertexNormals();fins.push(fin);
  }
  mesh(part,'E36CustomDiffuserStrakes',compactMerge(fins),standard('E36DiffuserCarbon','#151a20',.44,.18));
 }else mesh(part,'E36StandardRearLowerValance',panel(rectangle(0,.385,w-.055,.100,.004),(x,y)=>zAt(x,y)-.004,{front:false,depth:.009}),rubber());
 part.userData.factoryReference=custom?'CRANK E36 custom design / measured source joins':'BMW standard E36 coupe / AF-42285-1';part.userData.factoryGeometry=!custom;part.userData.design=style;
}
export function standardHeadlamp(part,side,paint,{cover,corner,backing},style='original'){
 const dark=style==='smoke',projector=style==='e36-projector'||style==='e36-halo',halo=style==='e36-halo',reflectors=[],bulbs=[],ribs=[];
 // Keep the measured cover and indicator outlines. New silver reflector bowls
 // sit behind ribbed glass. No emissive halos or aftermarket projector rings.
 for(const {g} of backing)g.dispose();
 for(const {g} of cover){const back=g.clone();back.translate(0,0,-.105);mesh(part,'E36StandardHeadlampHousing',back,rubber());}
 for(const x of [.417,.573]){
  const cx=side*x,z=x<.5?1.916:1.880,profile=[new T.Vector2(.006,-.047),new T.Vector2(.015,-.040),new T.Vector2(.033,-.022),new T.Vector2(.047,0),new T.Vector2(.049,.002)];
  const g=new T.LatheGeometry(profile,32);if(projector)g.scale(.78,.85,.78);g.rotateX(Math.PI/2);g.rotateY(side*.18);g.translate(cx,.596,z-.006);reflectors.push(g);
  const bulb=new T.SphereGeometry(.009,12,8);bulb.scale(1,1,.65);bulb.translate(cx,.596,z-.013);bulbs.push(bulb);
 }
 if(projector){const lenses=[];for(const x of [.417,.573]){const g=new T.SphereGeometry(.031,20,12,0,Math.PI*2,0,Math.PI/2);g.rotateX(Math.PI/2);g.scale(1,1,.42);g.translate(side*x,.596,(x<.5?1.916:1.880)+.003);lenses.push(g);if(halo){const ring=new T.TorusGeometry(.045,.003,6,40);ring.rotateY(side*.18);ring.translate(side*x,.596,(x<.5?1.916:1.880)+.005);ribs.push(ring);}}mesh(part,'E36ProjectorOptics',compactMerge(lenses),new T.MeshPhysicalMaterial({name:'E36ProjectorLens',color:'#8dacc2',metalness:.32,roughness:.13,clearcoat:1}));}
 const reflectorMaterial=standard('E36StandardHeadlightReflector','#b7c0c4',.28,.72);reflectorMaterial.side=T.DoubleSide;mesh(part,'E36StandardHeadlampReflectors',compactMerge(reflectors),reflectorMaterial);mesh(part,'E36StandardHeadlampBulbs',compactMerge(bulbs),standard('E36StandardHeadlightBulb','#ece4cc',.28,.3));
 for(const {g} of cover){const mat=standard('E36StandardHeadlightGlass',dark?'#56616b':'#d3deda',.19,.06);mat.transparent=true;mat.opacity=dark?.45:projector?.10:.18;mat.depthWrite=false;mesh(part,'E36StandardHeadlampGlass',g,mat);
  // Shallow vertical lens fluting follows the real curved cover via ray hits.
  const target=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));target.updateMatrixWorld(true);const ray=new T.Raycaster();
  for(let x=.337;!projector&&x<.663;x+=.010){const points=[];for(let y=.548;y<.650;y+=.012){ray.set(new T.Vector3(side*x,y,2.1),new T.Vector3(0,0,-1));const hit=ray.intersectObject(target)[0];if(hit)points.push(hit.point.clone().add(new T.Vector3(0,0,.0008)));}if(points.length>1)ribs.push(new T.TubeGeometry(new T.CatmullRomCurve3(points),points.length-1,.00045,3,false));}
  target.material.dispose();
 }
 if(ribs.length){const mat=standard('E36StandardGlassFluting','#cbd3d3',.24,.15);mat.transparent=true;mat.opacity=halo?.95:.32;mat.depthWrite=false;if(halo){mat.emissive=new T.Color('#c2daec');mat.emissiveIntensity=.8;}mesh(part,halo?'E36HaloRings':'E36StandardHeadlampLensFluting',compactMerge(ribs),mat);}
 for(const {g} of corner)mesh(part,'E36StandardAmberIndicator',g,standard('E36StandardAmberIndicatorLens',projector?'#c7d2d5':'#de710c',.32,.18));
 part.userData.factoryGeometry=!projector;
}
