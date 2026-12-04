// Original low-draw-call architectural meshes, authored in metres.
// Distinct shapes, roofs, windows, trim and materials; no external downloads.
import * as T from 'three';
import {batchStaticScenery} from './staticBatching.js';
export const BUILDING_TYPES=Object.freeze(['cape-cottage','coastal-courtyard','hipped-villa','split-level','sawtooth-workshop','glass-clubhouse']);
const randFactory=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function surface(kind,seed){const n=128,data=new Uint8Array(n*n*4),r=randFactory(seed);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=215+r()*35;
 if(kind==='brick'){const row=Math.floor(y/16),j=(x+(row%2)*16)%32;if(y%16<2||j<2)v=145+r()*16;else v-=r()*28;}
 if(kind==='roof'){const row=Math.floor(y/12);if(y%12<2||(x+(row%2)*16)%32<1)v=155+r()*25;else v+=8*Math.sin(x*.1);}
 if(kind==='metal'){v=205+35*Math.cos(x*Math.PI/8)+r()*10;}
 if(kind==='stucco')v-=r()*24;
 const i=(y*n+x)*4;data[i]=data[i+1]=data[i+2]=Math.min(255,v);data[i+3]=255;
 }const tex=new T.DataTexture(data,n,n,T.RGBAFormat);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;return tex;}
function materials(coast){const tex={stucco:surface('stucco',3),brick:surface('brick',4),roof:surface('roof',5),metal:surface('metal',6)};
 const m=(name,color,map,roughness=.85,metalness=0)=>new T.MeshStandardMaterial({name,color,map:map||null,roughness,metalness});
 return {walls:[m('WarmPlaster',coast?'#ded1b6':'#dfddd0',tex.stucco),m('PaleBluePlaster','#a6b9be',tex.stucco),m('TerracottaBrick','#a87c60',tex.brick),m('CreamPlaster','#e0caa9',tex.stucco)],roof:[m('TileRoof','#784e40',tex.roof),m('SlateRoof','#4a5156',tex.roof),m('CorrugatedMetal','#829098',tex.metal,.65,.25)],trim:m('Trim','#ddd6c8'),glass:m('GlazedWindow','#405d6a',null,.22,.15),dark:m('Door','#4c4038'),stone:m('Stone','#9e9b90',tex.brick),steel:m('Frame','#48575c',null,.55,.4),green:m('Garden','#64754b'),tex};}
function box(g,s,p,m,name){const mesh=new T.Mesh(new T.BoxGeometry(...s),m);mesh.name=name;mesh.position.set(...p);g.add(mesh);return mesh;}
function shapeMesh(g,poly,height,m,name){const s=new T.Shape();poly.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();const geo=new T.ExtrudeGeometry(s,{depth:height,bevelEnabled:false});geo.rotateX(-Math.PI/2);const mesh=new T.Mesh(geo,m);mesh.name=name;g.add(mesh);return mesh;}
const rectangle=(w,d,x=0,z=0)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
function facet(g,points,m,name){const geom=new T.BufferGeometry(),positions=points.flat(),u=points.map(p=>[p[0]*.45+p[2]*.13,p[1]*.45+p[2]*.45]).flat(),indices=[];for(let i=1;i<points.length-1;i++)indices.push(0,i,i+1);
 geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));geom.setAttribute('uv',new T.Float32BufferAttribute(u,2));geom.setIndex(indices);geom.computeVertexNormals();const mesh=new T.Mesh(geom,m);mesh.name=name;g.add(mesh);return mesh;}
function roof(g,w,d,h,rise,kind,m,wall,cx=0,cz=0){const a=w/2+.35,b=d/2+.35,x0=cx-a,x1=cx+a,z0=cz-b,z1=cz+b,top=h+rise;const p=[[x0,h,z0],[x0,h,z1],[x1,h,z1],[x1,h,z0]];
 m.side=T.DoubleSide;wall.side=T.DoubleSide;
 if(kind==='hip'){const l=Math.max(.5,a-b*.65),r0=[cx-l,top,cz],r1=[cx+l,top,cz];facet(g,[p[0],p[1],r0],m,'HipEnd');facet(g,[p[1],p[2],r1,r0],m,'HipSlope');facet(g,[p[2],p[3],r1],m,'HipEnd');facet(g,[p[3],p[0],r0,r1],m,'HipSlope');}
 else if(kind==='shed'){const q=[[x0,top,z0],[x0,h,z1],[x1,h,z1],[x1,top,z0]];facet(g,q,m,'ShedRoof');facet(g,[p[0],p[3],q[3],q[0]],wall,'HighWall');facet(g,[p[0],q[0],p[1]],wall,'SideGable');facet(g,[p[2],q[3],p[3]],wall,'SideGable');}
 else{const r0=[x0,top,cz],r1=[x1,top,cz];facet(g,[p[0],p[3],r1,r0],m,'GableSlope');facet(g,[p[2],p[1],r0,r1],m,'GableSlope');facet(g,[p[0],r0,p[1]],wall,'GableEnd');facet(g,[p[2],r1,p[3]],wall,'GableEnd');}
}
function windowAt(g,x,y,z,w,h,p,rotation=0){const u=new T.Group();u.position.set(x,y,z);u.rotation.y=rotation;g.add(u);box(u,[w+.16,h+.16,.12],[0,0,.015],p.trim,'WindowSurround');box(u,[w,h,.10],[0,0,.09],p.glass,'WindowGlass');box(u,[.055,h,.13],[0,0,.15],p.steel,'WindowMullion');box(u,[w,.055,.13],[0,0,.15],p.steel,'WindowMullion');box(u,[w+.25,.11,.31],[0,-h/2-.09,.1],p.stone,'WindowSill');}
function doorAt(g,x,z,p,w=1.05){box(g,[w+.18,2.25,.13],[x,1.125,z],p.trim,'DoorFrame');box(g,[w,2.1,.14],[x,1.07,z+.08],p.dark,'PanelDoor');box(g,[.08,.08,.15],[x+w*.30,1.02,z+.18],p.steel,'Handle');}
function porch(g,w,d,x,z,p,h=2.55){box(g,[w,.14,d],[x,h,z+d/2],p.roof[2],'PorchRoof');for(const dx of [-w*.44,w*.44])box(g,[.13,h,.13],[x+dx,h/2,z+d-.13],p.trim,'PorchColumn');box(g,[w+.18,.16,d+.18],[x,.08,z+d/2],p.stone,'PorchFloor');}
export function createVenueBuilding(type,p,variant=0){if(!BUILDING_TYPES.includes(type))throw Error('Unknown building style');const g=new T.Group();g.name='Architecture:'+type;g.userData.style=type;const wall=p.walls[variant%p.walls.length],tile=p.roof[variant%2];
 const body=(w,d,h,x=0,z=0,mat=wall)=>{shapeMesh(g,rectangle(w,d,x,z),h,mat,'BuildingEnvelope');box(g,[w+.14,.14,d+.14],[x,.07,z],p.stone,'Foundation');};
 switch(type){
 case 'cape-cottage':body(9,7,3.15);roof(g,9,7,3.15,1.9,'gable',tile,wall);doorAt(g,0,3.51,p);for(const x of [-2.7,2.7])windowAt(g,x,1.7,3.51,1.45,1.3,p);porch(g,3.4,1.6,0,3.65,p);box(g,[.75,1.5,.75],[2.7,4.35,-.5],p.stone,'Chimney');break;
 case 'coastal-courtyard':body(9,7,3.0);body(3.6,3.8,2.75,-2.7,5.4,p.walls[(variant+1)%4]);box(g,[9.35,.22,7.35],[0,3.11,0],p.roof[2],'FlatParapet');box(g,[3.9,.2,4.05],[-2.7,2.85,5.4],p.roof[2],'WingRoof');doorAt(g,2.3,3.51,p);windowAt(g,0.2,1.7,3.52,1.6,1.35,p);windowAt(g,-2.7,1.7,7.32,1.8,1.15,p);porch(g,3.5,2.2,2.5,3.65,p);break;
 case 'hipped-villa':body(10,8,5.5);roof(g,10,8,5.5,1.8,'hip',tile,wall);doorAt(g,-2.8,4.02,p);for(const [x,y] of [[1.7,1.8],[-3.1,4.15],[0,4.15],[3.1,4.15]])windowAt(g,x,y,4.02,1.65,1.35,p);porch(g,5.8,1.65,-1.9,4.15,p);box(g,[3.7,.18,1.25],[2.4,3.22,4.57],p.stone,'Balcony');for(const x of [0.65,4.15])box(g,[.08,.9,1.25],[x,3.75,4.57],p.steel,'BalconyRail');break;
 case 'split-level':body(6.7,8,3.25,-2.1,0);body(4.2,6.4,5.2,3.35,-.8,p.walls[(variant+1)%4]);roof(g,6.7,8,3.25,.75,'shed',p.roof[2],wall,-2.1);roof(g,4.2,6.4,5.2,.5,'shed',p.roof[2],wall,3.35,-.8);doorAt(g,-3.4,4.01,p);windowAt(g,-.4,1.85,4.02,2.3,1.45,p);windowAt(g,3.35,3.95,2.42,2.6,1.6,p);box(g,[4.1,.14,1.1],[3.35,3.02,2.95],p.stone,'Overhang');break;
 case 'sawtooth-workshop':body(12,8,3.8,0,0,p.walls[2]);for(let i=0;i<3;i++){const x=-6+4*i,l=x,r=x+4,z0=-4.3,z1=4.3;facet(g,[[l,5,z0],[l,5,z1],[r,3.8,z1],[r,3.8,z0]],p.roof[2],'SawtoothSlope');facet(g,[[l,3.8,z0],[l,5,z0],[r,3.8,z0]],wall,'SawtoothEnd');facet(g,[[l,3.8,z1],[r,3.8,z1],[l,5,z1]],wall,'SawtoothEnd');if(i>0)facet(g,[[l,3.8,z0],[l,3.8,z1],[l,5,z1],[l,5,z0]],p.glass,'ClerestoryGlazing');}for(let i=0;i<3;i++){const x=-4+4*i;box(g,[3.15,2.7,.12],[x,1.38,4.02],p.steel,'WorkshopDoor');for(let j=0;j<8;j++)box(g,[3.1,.028,.15],[x,.2+j*.3,4.10],p.trim,'RollerSlat');}break;
 case 'glass-clubhouse':body(12,8,3.7);body(5,5,2.85,-2,6.5,p.walls[(variant+2)%4]);box(g,[12.9,.27,8.9],[0,3.85,0],p.roof[2],'CantileverRoof');box(g,[5.8,.25,5.7],[-2,3.02,6.5],p.roof[2],'EntryCanopy');for(const x of [1.2,3.5,5.0])windowAt(g,x,1.85,4.02,1.4,2.6,p);doorAt(g,-2,9.02,p,1.55);windowAt(g,-4.48,1.65,6.5,2.6,1.8,p,-Math.PI/2);break;
 }
 return g;}
export function addVariedBuildings(root,id,{street=false}={}){const p=materials(id==='coastal-circuit');for(const m of [...p.roof,...p.walls,p.glass])m.side=T.DoubleSide;const group=new T.Group();group.name='VariedArchitecture';root.add(group);const specs=street?Array.from({length:16},(_,i)=>({style:BUILDING_TYPES[i%6],x:(i%2?-1:1)*(31+i%3*3),z:-30-Math.floor(i/2)*100,variant:i})):Array.from({length:8},(_,i)=>({style:BUILDING_TYPES[(i+(id==='ironline'?3:0))%6],x:-40-i%2*4,z:-42-i*48,variant:i}));group.userData.styles=specs.map(s=>s.style);group.userData.textures=Object.values(p.tex);
 for(const s of specs){const b=createVenueBuilding(s.style,p,s.variant);b.position.set(s.x,.08,s.z);b.rotation.y=s.x<0?Math.PI/2:-Math.PI/2;group.add(b);}
 batchStaticScenery(group);return group;}
