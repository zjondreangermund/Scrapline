import * as T from 'three';
import {batchStaticScenery} from './staticBatching.js';
const mat=(color,roughness=.9,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const box=(g,size,pos,m,name)=>{const o=new T.Mesh(new T.BoxGeometry(...size),m);o.position.set(...pos);o.name=name;g.add(o);return o;};
const plane=(g,w,d,x,z,y,m)=>{const o=new T.Mesh(new T.PlaneGeometry(w,d),m);o.rotation.x=-Math.PI/2;o.position.set(x,y,z);g.add(o);return o;};
const beam=(g,a,b,r,m)=>{const p=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(p);const o=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),8),m);o.position.copy(p.add(q).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());g.add(o);return o;};
export const dividedVenue=id=>id==='ironline'||id==='coastal-circuit';
export function roadLayout(id,asphalt){const split=dividedVenue(id),g=new T.Group();g.name='PrivateRoad:'+id;const paint=new T.MeshBasicMaterial({color:'#e4e2d7',polygonOffset:true,polygonOffsetFactor:-2}),gold=new T.MeshBasicMaterial({color:'#e0ac53',polygonOffset:true,polygonOffsetFactor:-2}),kerb=mat('#bcbcb1'),green=mat(id==='coastal-circuit'?'#a59a72':'#566746');
 const laneRanges=split?[[-6,-.62],[.62,6]]:[[-6,6]];
 for(const [left,right] of laneRanges){const road=plane(g,right-left,1260,(left+right)/2,-600,.045,asphalt);road.name='RaceAsphalt';}
 const markings=split?[-5.65,-.85,.85,5.65]:[-5.65,0,5.65];
 for(const x of markings)plane(g,.15,1260,x,-600,.071,x===0?gold:paint);
 if(split){box(g,[1.24,.14,1260],[0,.055,-600],kerb,'MedianKerb');box(g,[.90,.06,1258],[0,.142,-600],green,'MedianIsland');}
 else for(let z=5;z>-1220;z-=10)for(const x of [-2.8,2.8])plane(g,.17,2.8,x,z,.071,paint);
 for(const [a,b] of laneRanges)for(let x=a+.12,i=0;x+.45<=b-.08;x+=.5,i++)plane(g,.45,.45,x,4,.074,i%2?gold:paint);
 batchStaticScenery(g);return g;}
export function architecture(g,id){if(!['ironline','coastal-circuit','red-ridge'].includes(id))return;const coast=id==='coastal-circuit',iron=id==='ironline',wall=mat(coast?'#e2d9c7':'#e0dfd3'),stone=mat('#a79e8a'),roof=mat(coast?'#805b48':'#34454c',.65,.2),steel=mat('#5f6c70',.65,.45),glass=mat('#385b71',.24,.12),dark=mat('#303a3b'),accent=mat(iron?'#a13730':'#246477'),paving=mat('#aaa99e');
 // Four original building silhouettes: gabled clubhouse, hipped pavilion, sawtooth workshop and curved canopy.
 for(let i=0;i<6;i++){const x=-43-(i%3)*3,z=-34-i*45,w=8+(i%3)*2,d=10+(i%2)*3,h=3.2+(i%3)*.6;
  box(g,[w,h,d],[x,h/2,z],i%2?stone:wall,'ClubhouseWall');const shape=new T.Shape();shape.moveTo(-w/2-.5,0);shape.lineTo(-w/2-.5,.18);shape.lineTo(i%3===1?1:0,1.7+i%2*.55);shape.lineTo(w/2+.5,.18);shape.lineTo(w/2+.5,0);shape.closePath();const mesh=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:d+1,bevelEnabled:false}),roof);mesh.position.set(x,h,z-d/2-.5);mesh.name='PitchedRoof';g.add(mesh);
  if(i%3===1){box(g,[.7,2.1,.85],[x-w*.25,h+.7,z+1],stone,'Chimney');}
  for(const s of [-1,1])for(let k=0;k<3;k++){const wz=z+(k-1)*d*.27;box(g,[.12,1.44,1.72],[x+s*(w/2+.035),1.93,wz],wall,'WindowFrame');box(g,[.14,1.23,1.49],[x+s*(w/2+.09),1.93,wz],glass,'WindowGlass');box(g,[.17,.045,1.53],[x+s*(w/2+.12),1.93,wz],steel,'Mullion');}
  box(g,[2.4,.14,d*.76],[x+w/2+1,2.8,z],roof,'Veranda');for(const dz of [-d*.32,d*.32])box(g,[.17,2.8,.17],[x+w/2+2,1.4,z+dz],steel,'VerandaColumn');box(g,[3,.15,d*.9],[x+w/2+1.4,.075,z],paving,'Terrace');
 }
 // A genuine curved extruded canopy over paddock entry, with a truss and narrow steel columns.
 const curve=new T.Shape();curve.moveTo(-6,0);curve.quadraticCurveTo(0,3,6,0);curve.lineTo(6,-.15);curve.quadraticCurveTo(0,2.85,-6,-.15);curve.closePath();const canopy=new T.Mesh(new T.ExtrudeGeometry(curve,{depth:18,bevelEnabled:false,curveSegments:16}),roof);canopy.position.set(-30,3.6,5);canopy.name='CurvedPaddockCanopy';g.add(canopy);
 for(const x of [-36,-24])for(const z of [6,22])beam(g,[x,0,z],[x,3.6,z],.10,steel);
 for(const z of [6,22]){beam(g,[-36,3.5,z],[-24,3.5,z],.055,steel);for(let i=0;i<6;i++){const x=-36+2*i;beam(g,[x,3.5,z],[x+1,3.6+1.5*Math.sin(Math.PI*(i+.5)/6),z],.045,steel);}}
 // Paddock fence uses fine steel mesh, post and rail geometry rather than a solid wall.
 for(let i=0;i<25;i++){const z=15-i*4;box(g,[.075,1.85,.075],[-15,.93,z],steel,'FencePost');if(i<24){beam(g,[-15,1.8,z],[-15,1.8,z-4],.023,steel);beam(g,[-15,.25,z],[-15,.25,z-4],.023,steel);for(let k=0;k<8;k++)beam(g,[-15,.25,z-k*.5],[-15,1.8,z-k*.5-.5],.009,steel);}}
 // Trackside signage without trademarked sponsors; geometry remains clear of racing lanes.
 for(const [x,z] of [[12,-2],[-12,-57],[12,-116]]){box(g,[.11,1.35,4.8],[x,1.05,z],dark,'SponsorBoard');box(g,[.13,.18,4.7],[x,1.57,z],accent,'SignAccent');for(const dz of [-2,2])box(g,[.10,.85,.10],[x,.43,z+dz],steel,'SignSupport');}
}
export function standDetail(g,side,z,rows,length,steel,roof){const outer=side*(15+rows*1.65),top=rows*.96+2;for(let j=0;j<=Math.ceil(length/7);j++){const at=z-length/2+j*length/Math.ceil(length/7);beam(g,[side*15,top-.3,at],[outer,top-.3,at],.055,steel);beam(g,[side*15,top-.75,at],[outer,top-.3,at],.048,steel);beam(g,[outer,0,at],[outer,top,at],.09,steel);}
 for(const x of [side*15.15,outer]){beam(g,[x,.95,z-length/2],[x,.95,z+length/2],.045,steel);for(let j=0;j<=Math.ceil(length/3);j++){const at=z-length/2+j*length/Math.ceil(length/3);beam(g,[x,.05,at],[x,1,at],.032,steel);}}
}
