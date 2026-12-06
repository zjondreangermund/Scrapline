import * as T from 'three';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const bump=(v,c,r)=>{const d=Math.abs(v-c)/r;return d>=1?0:Math.cos(d*Math.PI*.5)**2;};
export const DUNE_BOUNDS={minX:-655,maxX:-205,minZ:-135,maxZ:145};
export function sandArea(x,z){return x<DUNE_BOUNDS.maxX&&x>DUNE_BOUNDS.minX&&z>DUNE_BOUNDS.minZ&&z<DUNE_BOUNDS.maxZ;}
export function terrainHeight(x,z){
 if(!sandArea(x,z))return 0;
 const edge=smooth((x+655)/18)*smooth((-205-x)/20)*smooth((z+135)/20)*smooth((145-z)/20);
 // Asymmetric crests, broad run-ups, shorter slip faces.
 const ridge=(cx,rise,left,right,wave)=>{const c=cx+Math.sin(z*.035)*wave,d=x-c;return rise*bump(x,c,d>0?right:left);};
 const dunes=(ridge(-320,15,48,65,8)+ridge(-453,26,65,76,11)+ridge(-580,33,48,66,9))*bump(z,52,92);
 const crawl=bump(z,-72,54)*(ridge(-282,4,17,22,4)+ridge(-335,8,20,27,4)+ridge(-392,5,16,23,5)+ridge(-448,11,23,32,4)+ridge(-515,7,16,24,5)+ridge(-575,9,22,30,3));
 const twists=bump(z,-72,45)*(bump(x,-310,16)*bump(z,-65,8)*1.1+bump(x,-326,16)*bump(z,-79,8)*1.3+bump(x,-364,14)*bump(z,-65,8)*1.5+bump(x,-381,14)*bump(z,-79,8)*1.4+bump(x,-484,14)*bump(z,-65,8)*1.7+bump(x,-501,14)*bump(z,-79,8)*1.6);
 const ripples=.23*(1+Math.sin(x*.21+Math.sin(z*.14)*.8))*.5*(.65+.35*Math.cos(z*.09));
 return edge*(dunes+crawl+twists+ripples);
}
export function terrainSlope(x,z){const d=.65;return {x:(terrainHeight(x+d,z)-terrainHeight(x-d,z))/(2*d),z:(terrainHeight(x,z+d)-terrainHeight(x,z-d))/(2*d)};}
export function terrainPose(x,z,heading,length=4.2,width=1.7){
 const fx=-Math.sin(heading),fz=-Math.cos(heading),rx=Math.cos(heading),rz=-Math.sin(heading),a=length*.36,b=width*.43;
 const front=terrainHeight(x+fx*a,z+fz*a),back=terrainHeight(x-fx*a,z-fz*a),left=terrainHeight(x-rx*b,z-rz*b),right=terrainHeight(x+rx*b,z+rz*b);
 const center=terrainHeight(x,z);
 return {y:.07+Math.max(center,(front+back+left+right)/4),pitch:Math.atan2(front-back,2*a),roll:Math.atan2(right-left,2*b)};
}
export function offroadSetup(id,axle,tyre=0){
 const truck=/hilux|raptor|g63|ranger|land-cruiser|patrol/i.test(id),awd=axle==='all',soft=clamp(-tyre,0,1);
 return {truck,awd,grip:(truck?(awd ? .83:.64):awd ? .62:axle==='rear' ? .48:.42)+soft*.09,rolling:(truck ? .65:1.05)-soft*.18,limit:truck?27:18,clearance:truck ? .28:.12};
}
// Preserve the engine's actual computed drive effort; cap it by available sand traction.
// Positive grade is uphill in the selected direction. Momentum matters.
export function sandDrive({speed,effort,grade,cross,gas,brake,hand,setup,dt,rough=0}){
 const normal=1/Math.sqrt(1+grade*grade+cross*cross),gravity=9.81*grade*normal,capacity=9.81*normal*setup.grip*(1-clamp(Math.abs(cross)*.28,0,.35)),drag=setup.rolling+.012*speed*speed+rough*(setup.truck ? .5:1.8);
 const demand=gas?Math.max(0,effort):0,force=Math.min(demand,capacity),a=force-gravity-drag-(brake?brake*13:0)-(hand?6:0);
 const next=clamp(speed+a*dt,0,setup.limit),spin=gas?clamp((demand-capacity)/Math.max(2,demand)+(next<1&&grade>.23 ? .28:0)+rough*.12,0,1):0;
 return {speed:next,spin,rollback:!brake&&!hand&&next<.12&&gravity>force+.35?Math.min(3.5,(gravity-force)*.65):0};
}
export const OFFROAD_FLAGS=[
 {x:-241,z:52,label:'DUNE RUN-UP',kind:'dune'},
 {x:-320,z:52,label:'DUNE 1',kind:'dune'},
 {x:-453,z:52,label:'DUNE 2',kind:'dune'},
 {x:-580,z:52,label:'BIG DUNE',kind:'dune'},
 {x:-242,z:-72,label:'VASBYT START',kind:'vasbyt'},
 {x:-335,z:-72,label:'AXLE TWISTER',kind:'vasbyt'},
 {x:-448,z:-72,label:'STEEP CLIMB',kind:'vasbyt'},
 {x:-575,z:-72,label:'VASBYT FINISH',kind:'vasbyt'}
];
export function buildDunes(scene,obstacles=[]){
 const root=new T.Group();root.name='CRANK Dune & Vasbyt park';scene.add(root);const p=[],colors=[],indices=[],nx=180,nz=112,co=new T.Color();
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=-655+450*i/nx,z=-135+280*j/nz,h=terrainHeight(x,z),s=terrainSlope(x,z);p.push(x,h+.045,z);const stripe=.5+.5*Math.sin(x*1.5+Math.sin(z*.19)*1.7);co.setHSL(.087+Math.min(.025,h*.00055),.47+.06*stripe,.49+.035*stripe-.045*Math.abs(s.x));colors.push(co.r,co.g,co.b);if(i<nx&&j<nz){const k=j*(nx+1)+i;indices.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2);}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
 const sand=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));root.add(sand);
 const flagMat=new T.MeshStandardMaterial({color:0xf0b64e,side:T.DoubleSide}),poleMat=new T.MeshStandardMaterial({color:0x525a60,metalness:.6,roughness:.45}),flagGeo=new T.PlaneGeometry(1.2,.7,6,2),poleGeo=new T.CylinderGeometry(.045,.06,3.4,8);
 for(const f of OFFROAD_FLAGS)for(const side of [-1,1]){
 const x=f.x,z=f.z+side*7,y=terrainHeight(x,z),pole=new T.Mesh(poleGeo,poleMat);pole.position.set(x,y+1.7,z);root.add(pole);
 const flag=new T.Mesh(flagGeo,flagMat);flag.position.set(x+.6,y+2.95,z);root.add(flag);
 if(side===1){const canvas=document.createElement('canvas');canvas.width=384;canvas.height=96;const ctx=canvas.getContext('2d');ctx.fillStyle='#242d33';ctx.fillRect(0,0,384,96);ctx.strokeStyle='#f2bc65';ctx.lineWidth=7;ctx.strokeRect(4,4,376,88);ctx.fillStyle='#fff';ctx.font='bold 28px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(f.label,192,48,352);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const sign=new T.Mesh(new T.PlaneGeometry(4.2,1.05),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));sign.position.set(x,y+2,z);sign.rotation.y=Math.PI/2;root.add(sign);}
 }
 // Rounded exposed sandstone formations beside (not across) the crawl route.
 const rockGeo=new T.IcosahedronGeometry(1,1),rockMat=new T.MeshStandardMaterial({color:0x9a7550,roughness:1,flatShading:true}),rocks=new T.InstancedMesh(rockGeo,rockMat,42),o=new T.Object3D();let seed=31;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<42;i++){const x=-268-rand()*345,z=-72+(i%2?1:-1)*(13+rand()*10);o.position.set(x,terrainHeight(x,z)+.2,z);o.scale.set(.35+rand()*1.2,.25+rand()*.8,.4+rand()*.9);o.rotation.set(rand()*.4,rand()*6.28,rand()*.4);o.updateMatrix();rocks.setMatrixAt(i,o.matrix);const r=Math.hypot(o.scale.x,o.scale.z);obstacles.push({x,z,w:r*2,d:r*2,margin:.55,kind:'dune-rock'});}root.add(rocks);
 return root;
}
