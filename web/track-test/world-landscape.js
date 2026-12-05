import * as T from 'three';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
function canvasTexture(draw,size=256){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;}
export function surfaceTexture(kind){
 const rand=rng(kind==='asphalt'?41:77);
 return canvasTexture((g,n)=>{const image=g.createImageData(n,n);for(let i=0;i<n*n;i++){const v=kind==='asphalt'?195+rand()*48:205+rand()*45;image.data[i*4]=v;image.data[i*4+1]=v*(kind==='asphalt'?1:.98);image.data[i*4+2]=v*(kind==='asphalt'?1:.94);image.data[i*4+3]=255;}g.putImageData(image,0,0);
 for(let i=0;i<1800;i++){const x=rand()*n,y=rand()*n,r=.25+rand()*1.1;g.fillStyle=rand()<.5?'rgba(255,255,255,.16)':'rgba(0,0,0,.19)';g.beginPath();g.ellipse(x,y,r,r*.65,rand()*6,0,Math.PI*2);g.fill();}
 },256);
}
// World-space tiling stays consistent through static mesh merging.
export function planarUV(geometry,x=0,z=0,meters=3){
 const p=geometry.attributes.position,uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){uv[i*2]=(p.getX(i)+x)/meters;uv[i*2+1]=(p.getZ(i)+z)/meters;}geometry.setAttribute('uv',new T.BufferAttribute(uv,2));return geometry;
}
function meshData(){return {p:[],c:[],i:[]};}
function vertex(d,x,y,z,color){const i=d.p.length/3;d.p.push(x,y,z);d.c.push(color.r,color.g,color.b);return i;}
function tri(d,a,b,c){d.i.push(a,b,c);}
function finish(d){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(d.p,3));g.setAttribute('color',new T.Float32BufferAttribute(d.c,3));g.setIndex(d.i);g.computeVertexNormals();return g;}
// Bent ringed trunks and individually shaped folded leaflets, not primitive tree crowns.
export function palmGeometry(seed=5){
 const rand=rng(seed),trunk=meshData(),leaves=meshData(),h=5.4+rand()*.8,bend=.35+rand()*.35,sides=10,rings=34,wood=new T.Color(),leaf=new T.Color();
 const center=y=>[bend*(y/h)**2,0.18*Math.sin(y/h*Math.PI)];
 for(let j=0;j<=rings;j++){const y=j/rings*h,[cx,cz]=center(y),r=.22-.07*j/rings+.018*(j%2);for(let i=0;i<sides;i++){const a=i/sides*Math.PI*2;wood.setHSL(.078,.24,.25+(j%2)*.07+rand()*.055);vertex(trunk,cx+r*Math.cos(a),y,cz+r*Math.sin(a),wood);}}
 for(let j=0;j<rings;j++)for(let i=0;i<sides;i++){const a=j*sides+i,b=j*sides+(i+1)%sides,c=a+sides,e=b+sides;tri(trunk,a,c,b);tri(trunk,b,c,e);}
 const [cx,cz]=center(h);
 for(let f=0;f<12;f++){const a=f*Math.PI*2/12+rand()*.32,dx=Math.cos(a),dz=Math.sin(a),sx=-dz,sz=dx,length=2.45+rand()*.75,rise=.65+rand()*.75,droop=.55+rand()*.75;
 const path=t=>[cx+dx*length*t,h+Math.sin(t*Math.PI)*rise-droop*t*t,cz+dz*length*t];
 // Central rachis ribbon.
 for(let j=0;j<10;j++){const t=j/10,u=(j+1)/10,p=path(t),q=path(u),w=.045*(1-t)+.008;leaf.setHSL(.24,.48,.26);const k=vertex(leaves,p[0]+sx*w,p[1],p[2]+sz*w,leaf);vertex(leaves,p[0]-sx*w,p[1],p[2]-sz*w,leaf);vertex(leaves,q[0]+sx*w*.85,q[1],q[2]+sz*w*.85,leaf);vertex(leaves,q[0]-sx*w*.85,q[1],q[2]-sz*w*.85,leaf);tri(leaves,k,k+1,k+2);tri(leaves,k+1,k+3,k+2);}
 for(let j=1;j<=15;j++){const t=j/16,p=path(t),len=(.16+.82*Math.sin(Math.PI*t))*(.85+rand()*.3),width=.075+.025*rand();for(const side of [-1,1]){
 const tip=[p[0]+sx*side*len+dx*.48*len,p[1]-.23*len,p[2]+sz*side*len+dz*.48*len],mid=[(p[0]+tip[0])*.5,(p[1]+tip[1])*.5+.035,(p[2]+tip[2])*.5];
 leaf.setHSL(.25+rand()*.075,.48+rand()*.20,.23+rand()*.13);const k=vertex(leaves,...p,leaf);vertex(leaves,mid[0]+dx*width,mid[1]-.025,mid[2]+dz*width,leaf);leaf.multiplyScalar(1.16);vertex(leaves,...mid,leaf);leaf.multiplyScalar(.84);vertex(leaves,mid[0]-dx*width,mid[1]-.025,mid[2]-dz*width,leaf);vertex(leaves,...tip,leaf);tri(leaves,k,k+1,k+2);tri(leaves,k,k+2,k+3);tri(leaves,k+1,k+4,k+2);tri(leaves,k+2,k+4,k+3);
 }}
 }
 return {trunk:finish(trunk),leaves:finish(leaves)};
}
function instances(parent,geometry,material,items){const mesh=new T.InstancedMesh(geometry,material,items.length),o=new T.Object3D();for(let i=0;i<items.length;i++){const [x,y,z,sx,sy,sz,yaw]=items[i];o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(0,yaw,0);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();parent.add(mesh);return mesh;}
export function buildLandscape(scene,obstacles){
 const root=new T.Group();root.name='CRANK landscaped boulevard';scene.add(root);const rand=rng(2026),mat=(c,metalness=0)=>new T.MeshStandardMaterial({color:c,roughness:.8,metalness}),metal=mat(0x545e65,.55),wood=mat(0x855b36),concrete=mat(0xa5a299),soil=mat(0x62503a),grass=mat(0x617549),paving=mat(0x8d8b80),palmMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide}),light=new T.MeshBasicMaterial({color:0xffd5a1});
 const geo=palmGeometry(),palms=[],beds=[],stones=[],pavers=[],posts=[],slats=[],lights=[],grassTufts=[];
 const planterSoil=[],planterEdges=[],flowers=[],flowerColors=[0xd75191,0xf3be42,0xf2e4d4,0xb368d8,0xe56c48];
 function plant(x,z,scale=1){palms.push([x,.08,z,scale,scale,scale,rand()*6.28]);obstacles.push({x,z,w:.6*scale,d:.6*scale,margin:.85});}
 // Along the approach, outside the drive lanes; perimeter of the meet, clear of parking aisles.
 for(const z of [-77,-43,24,56,78])for(const x of [-13,13])plant(x,z,.85+rand()*.24);
 for(const x of [59,76,126,141]){plant(x,38,.92+rand()*.25);plant(x,112,.9+rand()*.2);}
 for(const z of [-24,15,34])plant(138,z,.8+rand()*.24);
 for(const z of [-205,-280,-355,-430,-505,-580])for(const x of [-42,40])plant(x,z,.8+rand()*.3);
 const other=palmGeometry(97),a=palms.filter((_,i)=>i%2===0),b=palms.filter((_,i)=>i%2===1);instances(root,geo.trunk,palmMat,a);instances(root,geo.leaves,palmMat,a);instances(root,other.trunk,palmMat,b);instances(root,other.leaves,palmMat,b);
 // Small landscaped islands at the outer edges, with low stone surrounds.
 for(const [x,z] of [[59,38],[76,38],[126,38],[141,38],[59,112],[76,112],[126,112],[141,112]]){
  beds.push([x,.075,z,3.6,.12,3.6,0]);for(let j=0;j<12;j++){const a=j/12*Math.PI*2;stones.push([x+Math.cos(a)*1.72,.15,z+Math.sin(a)*1.72,.35,.22,.42,a]);}
  for(let j=0;j<14;j++){const a=rand()*6.28,r=.6+rand()*.8;grassTufts.push([x+Math.cos(a)*r,.15,z+Math.sin(a)*r,.38+rand()*.4,.32+rand()*.42,.38+rand()*.4,rand()*6.28]);}
 }
 instances(root,new T.CylinderGeometry(.5,.5,1,20),soil,beds);instances(root,new T.DodecahedronGeometry(1,0),concrete,stones);
 // Sculpted grass blades with fine, tapered silhouettes.
 const blades=meshData(),gc=new T.Color();for(let j=0;j<9;j++){const a=j*2.4,r=rand()*.18,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.35+rand()*.55;gc.setHSL(.23+rand()*.08,.5,.25+rand()*.14);const k=vertex(blades,x-.045,0,z,gc);vertex(blades,x+.045,0,z,gc);vertex(blades,x+.025+Math.cos(a)*.12,h*.55,z+Math.sin(a)*.12,gc);vertex(blades,x+Math.cos(a)*.25,h,z+Math.sin(a)*.25,gc);tri(blades,k,k+1,k+2);tri(blades,k,k+2,k+3);}
 instances(root,finish(blades),palmMat,grassTufts);
 // Slender planted dividers between every third parking bay. They occupy the painted divider, not the bay centers or driving aisle.
 for(const side of [-1,1])for(const i of [1,4,7,10]){const x=66+i*6.3+3.15,z=77+side*15.9;planterSoil.push([x,.14,z,.72,.20,3.0,0]);for(const dx of [-.40,.40])planterEdges.push([x+dx,.15,z,.12,.24,3.12,0]);for(const dz of [-1.55,1.55])planterEdges.push([x,.15,z+dz,.92,.24,.12,0]);for(let j=0;j<18;j++){const zz=z-1.35+j*.15,xx=x+(rand()-.5)*.40,s=.65+rand()*.55;flowers.push([xx,.24,zz,s,s,s,rand()*6.28]);}obstacles.push({x,z,w:.88,d:3.12,margin:.18});}
 instances(root,new T.BoxGeometry(1,1,1),soil,planterSoil);instances(root,new T.BoxGeometry(1,1,1),concrete,planterEdges);
 const leafGeo=new T.SphereGeometry(.11,5,3),stemGeo=new T.CylinderGeometry(.012,.018,.26,5),petalGeo=new T.SphereGeometry(.062,6,4),heartGeo=new T.SphereGeometry(.034,6,4),stems=[],leaflets=[],petals=flowerColors.map(()=>[]),hearts=[];
 for(let i=0;i<flowers.length;i++){const [x,y,z,s,, ,a]=flowers[i],h=.26*s;stems.push([x,y+h*.5,z,s,s,s,a]);for(const sign of [-1,1])leaflets.push([x+sign*.065*s,y+h*.45,z,.9*s,.24*s,.48*s,a]);for(let k=0;k<5;k++){const t=k*Math.PI*2/5+a;petals[i%petals.length].push([x+Math.cos(t)*.065*s,y+h,z+Math.sin(t)*.065*s,s,.45*s,s,t]);}hearts.push([x,y+h+.026*s,z,s,.7*s,s,0]);}
 instances(root,stemGeo,grass,stems);instances(root,leafGeo,grass,leaflets);for(let i=0;i<petals.length;i++)instances(root,petalGeo,mat(flowerColors[i]),petals[i]);instances(root,heartGeo,mat(0xffd27a),hearts);
 // Paved footpaths, individual curb seams, slatted benches and bollard lights.
 for(const side of [-1,1])for(let z=-94;z<=94;z+=2.2){if(Math.abs(z)<12||Math.abs(z-100)<10||Math.abs(z+100)<10)continue;const x=side*11;pavers.push([x,.065,z,2.1,.12,2.12,0]);}
 for(let x=60;x<=142;x+=2.2){pavers.push([x,.08,39.8,2.12,.12,2.1,0]);if(x<86||x>116)pavers.push([x,.08,109.5,2.12,.12,2.1,0]);}
 instances(root,new T.BoxGeometry(1,1,1),paving,pavers);
 for(const [x,z] of [[65,41],[137,41],[64,110],[137,110]]){
  for(const dx of [-.85,.85]){posts.push([x+dx,.25,z,.12,.5,.42,0]);posts.push([x+dx,.73,z-.25,.11,.9,.11,0]);}
  for(let j=0;j<5;j++)slats.push([x,.48,z-.3+j*.14,2.2,.08,.12,0]);
  for(let j=0;j<3;j++)slats.push([x,.72+j*.16,z-.28,2.2,.12,.07,0]);obstacles.push({x,z,w:2.25,d:.75,margin:.75});
 }
 instances(root,new T.BoxGeometry(1,1,1),metal,posts);instances(root,new T.BoxGeometry(1,1,1),wood,slats);
 const bollards=[];for(const [x,z] of [[62,40],[72,40],[130,40],[140,40],[62,109],[78,109],[124,109],[140,109]]){bollards.push([x,.44,z,.19,.88,.19,0]);lights.push([x,.84,z,.205,.13,.205,0]);}
 instances(root,new T.CylinderGeometry(.5,.5,1,10),metal,bollards);instances(root,new T.CylinderGeometry(.5,.5,1,10),light,lights);
 return {root,palms:palms.length,triangles:palms.length*(geo.trunk.index.count+geo.leaves.index.count)/3,frame(night){light.color.setRGB(.48+.52*night,.39+.45*night,.27+.35*night);}};
}
