import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {aerofoilGeometry} from './bodyPanelMeshes.js';
const material=(name,color='#171d23')=>new T.MeshStandardMaterial({name,color,roughness:.38,metalness:.28});
const add=(part,name,g,m)=>{const o=new T.Mesh(g,m);o.name=name;part.add(o);return o;};
// Every foot and the full lip base follow the real boot skin, not a bounding box.
export function e36Spoiler(root,style,deckGeometry){
 const part=new T.Group();part.name='ReplacementRearWing';part.userData={assembly:true,slot:'spoiler',style,vehicleFit:'bmw-e36'};
 const surface=new T.Mesh(deckGeometry,new T.MeshBasicMaterial({side:T.DoubleSide}));surface.updateMatrixWorld(true);const ray=new T.Raycaster();
 const seat=(x,z)=>{ray.set(new T.Vector3(x,1.6,z),new T.Vector3(0,-1,0));const hit=ray.intersectObject(surface)[0];if(!hit)throw Error('E36 spoiler foot misses boot skin');return hit.point.y;};
 const wing=style==='e36-club'||style==='e36-gt',gt=style==='e36-gt';
 if(!wing){const duck=style==='e36-ducktail',h=duck?.085:.027,span=duck?1.08:1.12,s=new T.Shape();s.moveTo(-.052,0);s.lineTo(.040,0);s.quadraticCurveTo(.030,h*.45,-.042,h);s.quadraticCurveTo(-.067,h*.65,-.052,0);const g=new T.ExtrudeGeometry(s,{depth:span,steps:36,bevelEnabled:false,curveSegments:10}),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const z=-1.977+p.getX(i),x=p.getZ(i)-span/2,y=p.getY(i);p.setXYZ(i,x,seat(x,z)+y-.001,z);}g.computeVertexNormals();add(part,duck?'E36CurvedDucktail':'E36LowBootLip',g,material('E36SpoilerFinish'));
 }else{
  const span=gt?1.46:1.28,anchor=-1.92,top=seat(0,anchor)+(gt?.24:.15),blade=aerofoilGeometry(span,gt?.24:.18,gt?.022:.017);blade.translate(0,top,anchor);add(part,'E36AerofoilWing',blade,material('E36WingCarbon'));const underside=new T.Mesh(blade,new T.MeshBasicMaterial({side:T.DoubleSide}));underside.updateMatrixWorld(true);
  const supports=[];for(const x of [-.43,.43]){const z=anchor+.014,base=seat(x,z),s=new T.Shape();s.moveTo(z-.038,base-.002);s.lineTo(z+.043,base-.002);s.quadraticCurveTo(z+.035,base+.055,z+.012,top-.003);s.lineTo(z-.025,top-.003);s.quadraticCurveTo(z-.005,base+.05,z-.038,base-.002);const g=new T.ExtrudeGeometry(s,{depth:.019,bevelEnabled:false,curveSegments:8}),p=g.attributes.position;for(let i=0;i<p.count;i++){const zz=p.getX(i),y=p.getY(i),xx=x+p.getZ(i)-.0095;let yy=y;if(y>=top-.004){ray.set(new T.Vector3(xx,base+.02,zz),new T.Vector3(0,1,0));const hit=ray.intersectObject(underside)[0];if(!hit)throw Error('E36 wing support misses aerofoil');yy=hit.point.y+.001;}p.setXYZ(i,xx,yy,zz);}g.computeVertexNormals();supports.push(g);}const g=mergeGeometries(supports);supports.forEach(g=>g.dispose());add(part,'E36BootMountedStanchions',g,material('E36WingMounts'));underside.material.dispose();
  if(gt){const plates=[];for(const side of [-1,1]){const s=new T.Shape();s.moveTo(-.13,-.025);s.quadraticCurveTo(-.12,.055,.08,.045);s.lineTo(.11,-.015);s.quadraticCurveTo(0,-.04,-.13,-.025);const g=new T.ExtrudeGeometry(s,{depth:.006,bevelEnabled:false,curveSegments:10}),p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getX(i),y=p.getY(i),x=p.getZ(i);p.setXYZ(i,side*(span/2+x),top+y,anchor+z);}if(side===-1){for(let i=0;i<p.count;i+=3)for(const a of Object.values(g.attributes))for(let k=0;k<a.itemSize;k++){const v=a.getComponent(i+1,k);a.setComponent(i+1,k,a.getComponent(i+2,k));a.setComponent(i+2,k,v);}}g.computeVertexNormals();plates.push(g);}const g=mergeGeometries(plates);plates.forEach(g=>g.dispose());add(part,'E36GTCurvedEndplates',g,material('E36EndplateCarbon'));}
 }
 surface.material.dispose();root.add(part);return part;
}
