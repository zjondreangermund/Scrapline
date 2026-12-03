import {architecture,standDetail} from './venueDetails.js';
import * as T from 'three';
import {batchStaticScenery} from './staticBatching.js';
export const VENUES=Object.freeze([
 {id:'street',name:'Original Street Strip',ground:'#475344',description:'The original urban CRANK drag strip.'},
 {id:'red-ridge',name:'Red Ridge Raceway',ground:'#687b58',description:'Green infield, circuit clubhouse and covered stands.'},
 {id:'coastal-circuit',name:'Coastal Circuit',ground:'#a38a64',description:'Arid coastal hills, divided strip, paddock and covered stands.'},
 {id:'salt-flats',name:'Salt Flats Dragway',ground:'#c5bba3',description:'Open desert flats, distant ridges and timing shelters.'},
 {id:'ironline',name:'Ironline Motorsports Park',ground:'#606c66',description:'Permanent grandstands, tower and pit facilities.'}
].map(Object.freeze));
export const venueById=id=>VENUES.find(v=>v.id===id)||VENUES[0];
export const VENUE_KEY='crank-quick-venue-v1';
const mat=(color,roughness=1,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
function box(g,size,pos,m,name){const mesh=new T.Mesh(new T.BoxGeometry(...size),m);mesh.position.set(...pos);mesh.name=name;g.add(mesh);return mesh;}
function plane(g,w,d,x,z,m,y=.01){const mesh=new T.Mesh(new T.PlaneGeometry(w,d),m);mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,z);g.add(mesh);return mesh;}
function ridge(g,side,center,width,length,height,m,seed){const geo=new T.PlaneGeometry(width,length,26,72);geo.rotateX(-Math.PI/2);const pos=geo.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),edge=Math.max(0,Math.sin(Math.PI*(x/width+.5))),wave=.48+.22*Math.sin(z*.025+seed)+.18*Math.cos(z*.052+seed*3)+.08*Math.sin(z*.11+x*.13);pos.setY(i,height*edge*wave*Math.sin(Math.PI*(z/length+.5)));}geo.computeVertexNormals();const mesh=new T.Mesh(geo,m);mesh.position.set(side*center,-.015,-550);mesh.name='SculptedTerrain';g.add(mesh);}
function grandstand(g,side,z,rows,length,steel,concrete,seat,roof){for(let i=0;i<rows;i++){const x=side*(16+i*1.65),y=.45+i*.48;box(g,[1.65,y*2,length],[x,y,z],concrete,'StandRiser');box(g,[.65,.12,length-.3],[x+side*.40,y*2+.08,z],seat,'StandBench');}const width=rows*1.65;for(const end of [-1,1])for(const x of [side*15,side*(15+width)])box(g,[.20,rows*.96+2,.20],[x,(rows*.96+2)/2,z+end*(length/2-.5)],steel,'CanopyColumn');const canopy=box(g,[width+2,.28,length+2],[side*(15+width/2),rows*.96+2,z],roof,'GrandstandCanopy');canopy.rotation.z=side*.045;standDetail(g,side,z,rows,length,steel,roof);g.userData.crowdSlots??=[];for(let row=0;row<rows;row++)for(let n=0;n<Math.floor(length/2.7);n++){if(n%7===3)continue;g.userData.crowdSlots.push({x:side*(15.68+row*1.65),y:.91+row*.96,z:z-length/2+1.4+n*2.7,side});}}
function pits(g,side,z,count,wall,roof,steel,glass){for(let i=0;i<count;i++){const at=z-i*7.5,x=side*23;box(g,[9,3.4,7.25],[x,1.7,at],wall,'PitGarage');box(g,[9.7,.24,7.7],[x,3.52,at],roof,'PitRoof');const front=side*18.45;box(g,[.12,2.35,5.8],[front,1.22,at],steel,'RollerDoor');box(g,[.16,.55,5.8],[front-side*.05,2.95,at],glass,'PitWindow');for(let k=0;k<8;k++)box(g,[.14,.025,5.7],[front-side*.06,.25+k*.27,at],roof,'DoorSlat');}}
function tower(g,x,z,wall,glass,roof){box(g,[5,6,7],[x,3,z],wall,'TimingTower');box(g,[5.25,1.6,7.25],[x,5.2,z],glass,'TimingTowerWindows');box(g,[5.7,.25,7.7],[x,6.25,z],roof,'TimingTowerRoof');box(g,[.14,2,.14],[x,7.2,z],roof,'Antenna');}
function shrubs(g,seed,m){const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(.55,1),m,180),dummy=new T.Object3D();let n=seed>>>0;const rand=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);for(let i=0;i<180;i++){const s=i%2?-1:1;dummy.position.set(s*(14+rand()*64),.25,-rand()*1160);dummy.scale.set(.55+rand()*1.8,.35+rand()*.5,.55+rand()*1.5);dummy.rotation.y=rand()*6.28;dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}mesh.instanceMatrix.needsUpdate=true;g.add(mesh);}
export function buildVenue(id){const venue=venueById(id);if(venue.id==='street')return null;const g=new T.Group();g.name='Venue:'+venue.id;const ground=mat(venue.ground),shoulder=mat(venue.id==='salt-flats'?'#b9b09d':'#9a917d'),concrete=mat('#a5a8a3'),steel=mat('#626e75',.6,.45),dark=mat('#293941'),glass=mat('#68869b',.35,.1),white=mat('#d7d7ce'),seat=mat(venue.id==='coastal-circuit'?'#2f586c':'#713b36');
 // Exact adjoining intervals, with distinct elevations at transitions. No overlapping shoulder/ground planes.
 for(const side of [-1,1]){plane(g,190,1260,side*107,-600,ground,.005);plane(g,6,1260,side*9,-600,shoulder,.025);plane(g,3.4,100,side*13.7,-22,concrete,.065);}
 if(venue.id==='red-ridge'){for(const side of [-1,1])ridge(g,side,118,140,1120,8,mat('#647651'),side+4);shrubs(g,141,mat('#4c694a'));pits(g,-1,0,5,white,dark,steel,glass);grandstand(g,1,-23,5,42,steel,concrete,seat,dark);tower(g,-24,17,concrete,glass,dark);}
 if(venue.id==='coastal-circuit'){for(const side of [-1,1])ridge(g,side,92,124,1180,24,mat('#8d7254'),side+3);shrubs(g,919,mat('#766c44'));pits(g,-1,0,8,white,dark,steel,glass);grandstand(g,1,-27,7,58,steel,concrete,seat,dark);tower(g,-24,17,concrete,glass,dark);plane(g,8,220,31,-170,dark,.085);}
 if(venue.id==='salt-flats'){for(const side of [-1,1])ridge(g,side,146,90,1200,13,mat('#ab987c'),side+7);for(const side of [-1,1]){box(g,[4,.18,7],[side*17,3.1,-6],white,'ShadeRoof');for(const end of [-1,1])box(g,[.12,3,.12],[side*17,1.5,-6+end*3],steel,'ShelterPost');}tower(g,20,-3,white,glass,dark);}
 if(venue.id==='ironline'){pits(g,-1,3,10,concrete,dark,steel,glass);for(let i=0;i<3;i++)grandstand(g,1,-30-i*65,8,56,steel,concrete,seat,dark);tower(g,-23,19,white,glass,dark);tower(g,24,-410,concrete,glass,dark);}
 // Every track uses the same calibrated racing lanes, tree, timing gates and runout.
 architecture(g,venue.id);batchStaticScenery(g);return g;
}
export function disposeVenue(g){if(!g)return;g.removeFromParent();const geo=new Set(),materials=new Set();g.traverse(o=>{if(o.isMesh){geo.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});geo.forEach(v=>v.dispose());materials.forEach(v=>v.dispose());}
