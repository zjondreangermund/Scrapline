import * as T from 'three';
// Original spray-paint mural accents, no generated cartoon cars. No brand
// logos or external downloads. One texture per wall, generated once.
export function carMuralTexture(doc,index=0){
 const canvas=doc.createElement('canvas');canvas.width=1024;canvas.height=384;const c=canvas.getContext('2d');if(!c)return null;
 const colors=['#30b2be','#e86054','#ba9bd9'],accent=colors[index%3];let seed=813+index;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 c.fillStyle='#252931';c.fillRect(0,0,1024,384);
 for(let y=0;y<384;y+=32)for(let x=-48;x<1024;x+=96){c.fillStyle='rgb('+[40,43,48].map(v=>Math.round(v+random()*13)).join(',')+')';c.fillRect(x+(y%64?48:0),y,94,30);}
 for(let i=0;i<2600;i++){c.globalAlpha=.03+random()*.12;c.fillStyle=i%3===0?accent:'#d0d3ca';const x=random()*1024,y=random()*384;c.fillRect(x,y,random()*3+1,random()*3+1);}c.globalAlpha=1;
 // No stock cartoon cars. A temporary original spray-paint design remains
 // until the supplied mural photos can be cropped and uploaded as textures.
 const palettes=[['#ffb629','#f07817','#ec145f','#11141d'],['#244bce','#e62d99','#6ae2dc','#f9db3b'],['#01b7df','#6347bd','#8ddcfa','#121c37']];
 const palette=palettes[index%3];c.fillStyle=palette[3];c.fillRect(0,0,1024,384);
 for(let i=0;i<17;i++){const x=-130+i*83,y=40+random()*280;c.save();c.translate(x,y);c.rotate((random()-.5)*1.2);c.fillStyle=palette[i%3];c.beginPath();c.moveTo(-120,-24);c.bezierCurveTo(-25,-100,45,45,160,-70);c.bezierCurveTo(105,4,90,82,-65,67);c.bezierCurveTo(-130,50,-145,-4,-120,-24);c.fill();c.restore();}
 for(let i=0;i<1200;i++){c.globalAlpha=.18+random()*.48;c.fillStyle=palette[i%3];const x=random()*1024,y=random()*384,r=1+random()*4;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}c.globalAlpha=1;
 c.save();c.translate(95,105);c.rotate(-.09);c.font='italic 900 132px sans-serif';c.lineWidth=14;c.strokeStyle='#10131d';const title='CRANK';c.strokeText(title,0,86);c.fillStyle='#f5c66b';c.fillText(title,0,86);c.font='italic 900 56px sans-serif';c.lineWidth=8;c.strokeText(['CULTURE','WORKSHOP','MOTOR CLUB'][index%3],18,153);c.fillStyle='#f0f0e7';c.fillText(['CULTURE','WORKSHOP','MOTOR CLUB'][index%3],18,153);c.restore();
 c.globalAlpha=.20;c.strokeStyle='#f7f2dc';for(let i=0;i<24;i++){const x=random()*1024,y=random()*384;c.beginPath();c.moveTo(x,y);c.lineTo(x,y+random()*30);c.lineWidth=random()*2+1;c.stroke();}c.globalAlpha=1;
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
}
export function addGarageMurals(scene,doc=globalThis.document){
 const group=new T.Group();group.name='GarageCarGraffiti';
 for(const [i,pos,rot] of [[0,[0,5.0,-13.80],0],[1,[-13.80,5.0,0],Math.PI/2],[2,[13.80,5.0,0],-Math.PI/2]]){
  const map=carMuralTexture(doc,i);if(!map)continue;
  const mesh=new T.Mesh(new T.PlaneGeometry(25,9.375),new T.MeshStandardMaterial({map,roughness:1,metalness:0,emissive:'#343434',emissiveMap:map,emissiveIntensity:.45}));mesh.name='CarMural_'+i;mesh.position.set(...pos);mesh.rotation.y=rot;group.add(mesh);
 }scene.add(group);addCrankSign(scene,0,5.9,-13.72,0,doc);return group;
}

// Clone the live shared artwork. Each
// texture wrapper belongs to the meet; closing it must not dispose garage maps.
export const MEET_WALL=30;
export function addMeetMurals(scene,garage,doc=globalThis.document){
 const walls=new T.Group();walls.name='MeetGarageGraffiti';
 const w=MEET_WALL,panel=w*2/3,y=3.75,locations=[];for(let i=0;i<3;i++){const t=(i-1)*panel;locations.push([i,[t,y,-w],0],[(i+1)%3,[-w,y,t],Math.PI/2],[(i+2)%3,[w,y,t],-Math.PI/2],[i,[t,y,w],Math.PI]);}
 for(const [i,pos,angle] of locations){const original=garage?.getObjectByName('CarMural_'+i)?.material;
  const source=original?.map,map=source?source.clone():carMuralTexture(doc,i);if(map)map.needsUpdate=true;
  const material=new T.MeshStandardMaterial({color:map?'#ffffff':'#282d37',map,emissive:'#343434',emissiveMap:map,emissiveIntensity:.5,roughness:1});
  const wall=new T.Mesh(new T.PlaneGeometry(panel,7.5),material);wall.position.set(...pos);wall.rotation.y=angle;wall.userData.muralIndex=i;walls.add(wall);}
 // A player can enter the meet before the garage textures finish loading.
 const refresh=({index})=>{const source=garage?.getObjectByName('CarMural_'+index)?.material?.map;if(!source)return;for(const wall of walls.children){if(wall.userData.muralIndex!==index)continue;const map=source.clone();map.needsUpdate=true;const old=wall.material.map;wall.material.map=wall.material.emissiveMap=map;wall.material.color.set('#ffffff');wall.material.needsUpdate=true;old?.dispose();}};
 garage?.addEventListener('workshop-mural-changed',refresh);
 walls.userData.dispose=()=>garage?.removeEventListener('workshop-mural-changed',refresh);
 scene.add(walls);addCrankSign(walls,0,6,-MEET_WALL+.08,0,doc);addCrankSign(walls,-MEET_WALL+.08,6,0,Math.PI/2,doc);addCrankSign(walls,MEET_WALL-.08,6,0,-Math.PI/2,doc);return walls;
}

// Provisional gold wordmark. Keep it independent of uploaded wall artwork.
function addCrankSign(scene,x,y,z,yaw,doc){
 const canvas=doc.createElement('canvas');canvas.width=1024;canvas.height=256;const c=canvas.getContext('2d');if(!c)return;
 c.clearRect(0,0,1024,256);c.save();c.translate(512,128);c.transform(1,0,-.16,1,0,0);c.textAlign='center';c.textBaseline='middle';c.font='italic 900 174px sans-serif';c.lineJoin='round';c.strokeStyle='#100c08';c.lineWidth=24;c.strokeText('CRANK',0,0);c.strokeStyle='#c79336';c.lineWidth=7;c.strokeText('CRANK',0,0);const g=c.createLinearGradient(0,-100,0,90);g.addColorStop(0,'#fff0a7');g.addColorStop(.45,'#edbf56');g.addColorStop(1,'#96601d');c.fillStyle=g;c.fillText('CRANK',0,0);c.restore();
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;const mesh=new T.Mesh(new T.PlaneGeometry(10,2.5),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));mesh.name='CrankBrandSign';mesh.position.set(x,y,z);mesh.rotation.y=yaw;scene.add(mesh);
}
