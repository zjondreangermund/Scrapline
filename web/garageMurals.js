import * as T from 'three';
// Original painted car silhouettes, brick texture and spray accents. No brand
// logos or external downloads. One texture per wall, generated once.
export function carMuralTexture(doc,index=0){
 const canvas=doc.createElement('canvas');canvas.width=1024;canvas.height=384;const c=canvas.getContext('2d');if(!c)return null;
 const colors=['#30b2be','#e86054','#ba9bd9'],accent=colors[index%3];let seed=813+index;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 c.fillStyle='#252931';c.fillRect(0,0,1024,384);
 for(let y=0;y<384;y+=32)for(let x=-48;x<1024;x+=96){c.fillStyle='rgb('+[40,43,48].map(v=>Math.round(v+random()*13)).join(',')+')';c.fillRect(x+(y%64?48:0),y,94,30);}
 for(let i=0;i<2600;i++){c.globalAlpha=.03+random()*.12;c.fillStyle=i%3===0?accent:'#d0d3ca';const x=random()*1024,y=random()*384;c.fillRect(x,y,random()*3+1,random()*3+1);}c.globalAlpha=1;
 c.save();c.translate(60,24);c.rotate(-.055);c.font='italic 900 105px sans-serif';c.lineWidth=9;c.strokeStyle='#11151d';c.strokeText(['BOOST CULTURE','BUILT NOT BOUGHT','REDLINE SOCIETY'][index%3],0,108);c.fillStyle=accent;c.fillText(['BOOST CULTURE','BUILT NOT BOUGHT','REDLINE SOCIETY'][index%3],0,108);c.restore();
 c.save();c.translate(132,115);c.scale(.9,.9);c.lineJoin='round';c.lineWidth=10;c.strokeStyle='#10151b';
 c.beginPath();c.moveTo(20,205);c.lineTo(49,156);c.lineTo(192,138);
 if(index===0){c.lineTo(242,65);c.lineTo(465,61);c.lineTo(560,141);}
 else if(index===1){c.lineTo(268,83);c.quadraticCurveTo(415,36,540,123);c.lineTo(615,144);}
 else{c.lineTo(277,91);c.lineTo(429,72);c.lineTo(545,135);}
 c.lineTo(740,158);c.lineTo(786,200);c.lineTo(774,236);c.lineTo(15,236);c.closePath();c.fillStyle=accent;c.fill();c.stroke();
 c.beginPath();c.moveTo(224,140);c.lineTo(279,83);c.lineTo(423,80);c.lineTo(502,140);c.closePath();c.fillStyle='#172b39';c.fill();c.strokeStyle='#a7d7d2';c.lineWidth=5;c.stroke();
 c.strokeStyle='#f3e7ca';c.lineWidth=7;c.beginPath();c.moveTo(35,177);c.lineTo(710,177);c.stroke();
 for(const x of [173,630]){c.beginPath();c.arc(x,230,54,0,Math.PI*2);c.fillStyle='#11161c';c.fill();c.beginPath();c.arc(x,230,34,0,Math.PI*2);c.fillStyle='#8a9ba8';c.fill();for(let j=0;j<5;j++){c.beginPath();c.moveTo(x,230);c.lineTo(x+31*Math.cos(j*1.257),230+31*Math.sin(j*1.257));c.lineWidth=7;c.strokeStyle='#24303b';c.stroke();}}
 c.fillStyle='#faf0d1';c.fillRect(717,185,46,14);c.fillStyle='#e74749';c.fillRect(28,184,42,12);c.restore();
 c.globalAlpha=.20;c.strokeStyle='#f7f2dc';for(let i=0;i<24;i++){const x=random()*1024,y=random()*384;c.beginPath();c.moveTo(x,y);c.lineTo(x,y+random()*30);c.lineWidth=random()*2+1;c.stroke();}c.globalAlpha=1;
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
}
export function addGarageMurals(scene,doc=globalThis.document){
 const group=new T.Group();group.name='GarageCarGraffiti';
 for(const [i,pos,rot] of [[0,[0,4.8,-13.80],0],[1,[-13.80,4.2,0],Math.PI/2],[2,[13.80,4.2,0],-Math.PI/2]]){
  const map=carMuralTexture(doc,i);if(!map)continue;
  const mesh=new T.Mesh(new T.PlaneGeometry(16,6),new T.MeshStandardMaterial({map,roughness:1,metalness:0,emissive:'#343434',emissiveMap:map,emissiveIntensity:.45}));mesh.name='CarMural_'+i;mesh.position.set(...pos);mesh.rotation.y=rot;group.add(mesh);
 }scene.add(group);return group;
}
