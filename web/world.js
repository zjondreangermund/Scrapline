import { tunePreparedFinish } from "./materialFinish.js";
import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// All assets in this module are native Three.js meshes, lights or generated textures.
// No external textures to download, and instanced roadside objects reduce draw calls.
const m = (color, roughness=0.8, metalness=0) =>
  new THREE.MeshStandardMaterial({color, roughness, metalness});
const box = (group, size, pos, mat) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
  o.position.set(...pos); group.add(o); return o;
};
function decalTexture(kind) {
  const canvas=document.createElement("canvas");
  canvas.width=256;canvas.height=256;
  const ctx=canvas.getContext("2d");
  if(kind==="tarmac"){
    ctx.fillStyle="#303439";ctx.fillRect(0,0,256,256);
    let seed=7713;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<6200;i++){
      const v=Math.floor(24+random()*62);
      ctx.fillStyle=`rgba(${v},${v},${v},${.02+random()*.22})`;
      ctx.fillRect(random()*256,random()*256,random()*2.4+.3,random()*2.4+.3);
    }
    // Fine aggregate and faint tar repairs remain stable under mipmapping.
    ctx.strokeStyle='rgba(13,17,20,.18)';ctx.lineWidth=1.5;
    for(let i=0;i<8;i++){ctx.beginPath();const x=random()*256,y=random()*256;ctx.moveTo(x,y);ctx.lineTo(x+10+random()*18,y+random()*6);ctx.stroke();}
  } else {
    ctx.fillStyle="#21323d";ctx.fillRect(0,0,256,256);
    ctx.strokeStyle="#536b7e";ctx.lineWidth=2;
    for(let i=0;i<=256;i+=32){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(256,i);ctx.stroke();}
    ctx.fillStyle="#1b2730";for(let i=0;i<130;i++)ctx.fillRect(Math.random()*256,Math.random()*256,2,2);
  }
  const tex=new THREE.CanvasTexture(canvas);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=4;return tex;
}
function textSprite(text, accent="#edae54") {
  const canvas=document.createElement("canvas");
  canvas.width=512;canvas.height=128;
  const ctx=canvas.getContext("2d");
  ctx.fillStyle="#101b25";ctx.fillRect(0,0,512,128);
  ctx.fillStyle=accent;ctx.fillRect(0,0,512,9);
  ctx.font="900 45px Arial, sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillStyle="#fff0d8";ctx.fillText(text,256,68);
  const tex=new THREE.CanvasTexture(canvas);
  tex.colorSpace=THREE.SRGBColorSpace;return tex;
}

export function enhanceMaterials(model) {
  // GLB exports can bake dark/non-PBR colors into materials. Respect per-part textures,
  // but improve glass, tires, metallic parts and clearcoat where applicable.
  if(model.userData.preparedAsset){
    // The prepared asset has authored glass, rubber, textures and smooth normals.
    tunePreparedFinish(model);return;
  }
  const converted=new Map(),smoothed=new Map();
  model.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=true;o.receiveShadow=true;
    const mats=Array.isArray(o.material)?o.material:[o.material];
    if(mats.some(mat=>/bodypaint|body.paint|carpaint|^metal$/i.test(mat?.name||''))&&o.geometry.attributes.position.count<180000){
      if(!smoothed.has(o.geometry))smoothed.set(o.geometry,toCreasedNormals(o.geometry,Math.PI/3));
      o.geometry=smoothed.get(o.geometry);
    }
    const result=mats.map(original=>{
      if(!original)return original;
      const name=(original.name||"").toLowerCase();
      const isSeal=/window.?rubber|rubber.?window|window.?seal|window.?trim|gasket|weatherstrip/i.test(name+' '+o.name);
      const cacheKey=isSeal?original.uuid+':window-rubber':original;
      if(converted.has(cacheKey))return converted.get(cacheKey);
      const isPaint=/bodypaint|body.paint|carpaint|^metal$/.test(name);
      const mat=isPaint ? new THREE.MeshPhysicalMaterial() : original.clone();
      if(isPaint){THREE.MeshStandardMaterial.prototype.copy.call(mat,original);mat.name=original.name;
        mat.clearcoat=.32;mat.clearcoatRoughness=.22;mat.envMapIntensity=.55;}
      if(isSeal){
        mat.name='WindowRubber';mat.color.set('#010102');mat.roughness=1;mat.metalness=0;mat.envMapIntensity=.015;
        mat.transparent=false;mat.opacity=1;mat.depthWrite=true;mat.map=null;mat.vertexColors=false;
        if('clearcoat' in mat)mat.clearcoat=0;
      } else if(/window|glass/.test(name)){
        mat.metalness=.12;mat.roughness=.08;
        if(mat.color)mat.color.set("#617b8e");
        if(mat.map)mat.map=null; // No opaque black bake hiding the interior.
        mat.transparent=true;mat.opacity=.72;mat.depthWrite=false;mat.side=THREE.DoubleSide;
        mat.needsUpdate=true;
      } else if(/tire|tyre|rubber/.test(name)){
        mat.metalness=.01;mat.roughness=.95;
        if(mat.color)mat.color.set("#101216");
        mat.map=null;mat.vertexColors=false;mat.needsUpdate=true;
      } else if(/rim|chrome|wheelout|alloy/.test(name)){
        mat.metalness=.88;mat.roughness=.18;if(mat.color)mat.color.set("#454c54");
      } else if(/metal|bodypaint|body.paint|paint/.test(name)){
        mat.metalness=.2;mat.roughness=.34;
        if('clearcoat' in mat){mat.clearcoat=.32;mat.clearcoatRoughness=.22;}
      } else if(/light|headlamp/.test(name)){
        mat.roughness=.2;
      }
      converted.set(cacheKey,mat);return mat;
    });
    o.material=Array.isArray(o.material)?result:result[0];
  });
}

export function decorateGarage3D(scene) {
  const world=new THREE.Group();world.name="ScraplineMidnightStudio";scene.add(world);
  const wall=m("#0a0c13",.82,.08), frame=m("#242633",.4,.6);
  // All opaque studio objects sit beyond the 10.5 m orbit envelope.
  box(world,[30,14,.3],[0,6.8,-14],wall);
  for(const x of [-14,14]) box(world,[.25,14,30],[x,6.8,0],wall);
  const white=new THREE.MeshBasicMaterial({color:0xddebff,toneMapped:false});
  const red=new THREE.MeshBasicMaterial({color:0xf41b48,toneMapped:false});
  // Architectural light frames, with open space around the car silhouette.
  for(const x of [-11.8,11.8]) {
    box(world,[.12,4.5,.12],[x,2.25,-12.6],frame);
    box(world,[.035,4.3,.035],[x,2.25,-12.5],x<0?white:red);
  }
  for(const z of [-3,0,3]) {
    box(world,[6,.07,.28],[0,12.8,z],frame);
    box(world,[5.8,.015,.18],[0,12.75,z],white);
  }
  for(let i=0;i<3;i++) {
    const slash=box(world,[.33,4.4,.025],[3+i*.75,2.3,-13.8],red);
    slash.rotation.z=-.48;
  }
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(3.3,.82),
    new THREE.MeshBasicMaterial({map:textSprite("CRANK","#edbf56")}));
  sign.position.set(-1.9,2.8,-13.79);world.add(sign);
  // Working bay equipment remains outside the orbit path.
  const steel=m('#343d47',.52,.55),redCabinet=m('#9e2433',.49,.25),rubber=m('#171c21',.94),wood=m('#665747',.84),yellow=m('#d49a35',.65);
  for(const x of [-7,6]){
   box(world,[3.5,.12,.92],[x,1.05,-11.9],wood);
   for(const dx of [-1.45,1.45])box(world,[.13,1,.73],[x+dx,.52,-11.9],steel);
   box(world,[1.2,.88,.67],[x-.65,.47,-11.86],redCabinet);
   for(let i=0;i<4;i++){box(world,[1.08,.13,.035],[x-.65,.23+i*.18,-11.51],redCabinet);box(world,[.65,.027,.055],[x-.65,.23+i*.18,-11.47],steel);}
   box(world,[3.4,1.45,.10],[x,1.96,-12.56],steel);
   for(let i=0;i<8;i++){const tool=box(world,[.05,.42,.05],[x-1.35+i*.38,1.87+(i%2)*.24,-12.46],i%3?steel:yellow);tool.rotation.z=(i%3-1)*.22;}
   for(let i=0;i<3;i++){const tyre=new THREE.Mesh(new THREE.TorusGeometry(.34,.095,8,24),rubber);tyre.rotation.x=Math.PI/2;tyre.position.set(x+2.5,.13+i*.2,-11.65);world.add(tyre);}
  }
  for(const x of [-11.7,11.7]){box(world,[.25,3.7,.25],[x,1.85,-5.2],redCabinet);box(world,[.26,.23,1.55],[x,.19,-4.55],yellow);}
  for(const x of [-1.3,1.3]){const stripe=box(world,[.055,.008,5.2],[x,.007,0],yellow);}

  return world;
}

export function decorateTrack3D(track,{previewClean=false}={}) {
  const world=new THREE.Group();world.name="DragStrip3DWorld";track.add(world);
  const tarmac=decalTexture("tarmac");tarmac.repeat.set(3,240);
  const asphalt=new THREE.MeshStandardMaterial({map:tarmac,roughness:.92,metalness:.02,polygonOffset:false});
  const surface=new THREE.Mesh(new THREE.PlaneGeometry(11.25,1260),asphalt);
  surface.name='VenueRoadSurface';surface.rotation.x=-Math.PI/2;surface.position.set(0,.053,-600);world.add(surface);
  const grass=m("#51664c",.98), dry=m("#a29a70",1), steel=m("#a6b7c4",.4,.6),
    concrete=m("#9ea2a0",.9), dark=m("#19242a",.88), white=new THREE.MeshBasicMaterial({color:"#e3ecea"});
  for(const x of [-10,10]){
    const verge=new THREE.Mesh(new THREE.PlaneGeometry(previewClean?4:6,1260),grass);
    verge.rotation.x=-Math.PI/2;verge.position.set(previewClean?Math.sign(x)*11.5:x,.044,-600);world.add(verge);
    const edge=new THREE.Mesh(new THREE.PlaneGeometry(.4,1260),concrete);
    edge.rotation.x=-Math.PI/2;edge.position.set(Math.sign(x)*5.95,.071,-600);world.add(edge);
    const dirt=new THREE.Mesh(new THREE.PlaneGeometry(previewClean?3.2:2.7,1260),dry);
    dirt.rotation.x=-Math.PI/2;dirt.position.set(Math.sign(x)*(previewClean?7.9:8.55),previewClean?.026:.045,-600);world.add(dirt);
    for(const z of [1,-11,-24,-37,-50,-63]){
      const banner=box(world,[.12,1.7,2.8],[Math.sign(x)*7.5,1.35,z],dark);
      banner.rotation.y=x>0?Math.PI/2:-Math.PI/2;
      const side=new THREE.Mesh(new THREE.PlaneGeometry(2.65,.85),
        new THREE.MeshBasicMaterial({map:textSprite(z===1?"START":"CRANK"),side:THREE.DoubleSide}));
      side.rotation.y=x>0?Math.PI/2:-Math.PI/2;
      side.position.set(Math.sign(x)*7.42,1.8,z);world.add(side);
    }
  }
  buildStripDetails(world);
  // Roadside cones near the staging lanes.
  const coneMaterial=m("#dd6e27",.7), coneWhite=m("#fff8e7",.8);
  const coneGeo=new THREE.ConeGeometry(.21,.7,9);
  const coneMesh=new THREE.InstancedMesh(coneGeo,coneMaterial,28);
  const dummy=new THREE.Object3D();let ci=0;
  for(const sign of [-1,1])for(let n=0;n<14;n++){
    dummy.position.set(sign*5.35,.36,6-n*4);
    dummy.updateMatrix();coneMesh.setMatrixAt(ci++,dummy.matrix);
  }
  coneMesh.instanceMatrix.needsUpdate=true;world.add(coneMesh);
  // More substantial 3D pit lane garages near the start.
  for(const x of [-18,18]){
    box(world,[10,3.4,8],[x,1.7,2],dark);
    box(world,[10.6,.4,8.6],[x,3.6,2],steel);
    for(let j=0;j<3;j++){
      box(world,[2.6,2.3,.07],[x-3.2+j*3.2,1.3,-2.05],concrete);
      box(world,[2.6,.16,.13],[x-3.2+j*3.2,2.45,-2],m("#dca256",.45));
    }
  }
  // Spectator stands: stepped geometry, separated from race lanes.
  const stand=m("#788b99",.7,.35), seat=m("#2a4052",.78);
  for(const sign of [-1,1]){
    for(let row=0;row<4;row++){
      box(world,[1.8,.34,23],[sign*(12+row*1.8),.45+row*.46,-17],stand);
      box(world,[1.5,.12,23],[sign*(12+row*1.8),.69+row*.46,-17],seat);
    }
  }
  // Trees and grass beyond the barriers, using instancing on mobile.
  const trunkMat=m("#54453b",1), leafMat=m("#405f48",1);
  const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.1,.14,1.5,5),trunkMat,46);
  const canopies=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.93,0),leafMat,46);
  for(let i=0;i<46;i++){
    const side=i%2===0?-1:1,z=5-Math.floor(i/2)*3.6,x=side*(23+(i%4)*.9);
    dummy.position.set(x,.85,z);dummy.scale.set(1,1,1);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
    dummy.position.set(x,2.15,z);dummy.scale.set(.8+(i%3)*.08,.9+(i%4)*.07,.8);dummy.updateMatrix();canopies.setMatrixAt(i,dummy.matrix);
  }
  trunks.instanceMatrix.needsUpdate=true;canopies.instanceMatrix.needsUpdate=true;world.add(trunks,canopies);
  // No backdrop terrain in the race road corridor.
  return world;
}


// Imported GLBs often have no interior. These are independently-addressable,
// game-ready mesh parts attached to the actual car, not a flat image.
export function installInterior(car) {
  const existing=car.getObjectByName("ScraplineInterior");
  if(existing)return existing;
  car.updateWorldMatrix(true,true);
  const interior=new THREE.Group();interior.name="ScraplineInterior";
  const inv=1/Math.max(.001,car.scale.x);
  interior.scale.setScalar(inv);
  interior.position.copy(car.worldToLocal(new THREE.Vector3(0,0,0)));
  const charcoal=new THREE.MeshStandardMaterial({color:"#181f27",roughness:.9,metalness:0});
  const upholstery=new THREE.MeshStandardMaterial({color:"#29333b",roughness:.88});
  const stitch=new THREE.MeshStandardMaterial({color:"#56646e",roughness:.8});
  const dash=new THREE.MeshStandardMaterial({color:"#1a222a",roughness:.78,metalness:.08});
  const glass=new THREE.MeshStandardMaterial({color:"#8398a3",roughness:.2,metalness:.35});
  const add=(name,w,h,d,x,y,z,material,parent=interior)=>{
    const obj=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d)*.18),material);
    obj.name=name;obj.position.set(x,y,z);obj.castShadow=true;parent.add(obj);return obj;
  };
  // Cabin floor and door-darkening reduce the hollow black-glass look.
  add("CabinFloor",1.47,.045,2.2,0,.30,-.12,charcoal);
  for(const x of [-.37,.37]){
    const side=x<0?"Driver":"Passenger";
    add(side+"SeatBase",.38,.17,.46,x,.50,.29,upholstery);
    const back=add(side+"SeatBack",.38,.61,.17,x,.82,.02,upholstery);
    back.rotation.x=-.11;
    const head=add(side+"Headrest",.27,.18,.13,x,1.17,-.02,stitch);
    head.rotation.x=-.04;
    add(side+"SeatStitch",.03,.03,.30,x,.61,.30,stitch);
  }
  add("RearBenchBase",1.38,.19,.46,0,.48,-.70,upholstery);
  add("RearBenchBack",1.38,.48,.12,0,.73,-.94,upholstery);
  add("Dashboard",1.42,.19,.34,0,.83,.99,dash);
  add("CenterConsole",.22,.22,.64,0,.47,.48,dash);
  const steer=new THREE.Group();steer.name="SteeringAssembly";
  steer.position.set(-.38,.94,.79);interior.add(steer);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.17,.025,8,26),charcoal);
  ring.rotation.x=.35;steer.add(ring);
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.022,.027,.23,8),dash);
  stem.rotation.x=Math.PI/2;stem.position.z=.09;steer.add(stem);
  add("InstrumentCluster",.34,.10,.08,-.38,.95,.87,glass);
  // A simple seated driver silhouette gives cabin depth and casts a shadow.
  const jacket=new THREE.MeshStandardMaterial({color:"#27323d",roughness:.95});
  const skin=new THREE.MeshStandardMaterial({color:"#9b785d",roughness:.93});
  add("DriverTorso",.27,.40,.22,-.37,.82,.19,jacket);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.12,14,10),skin);
  head.name="DriverHead";head.position.set(-.37,1.14,.19);head.castShadow=true;interior.add(head);
  car.add(interior);
  return interior;
}

// Longer three-dimensional roadside environment, with distinct 3D shop units
// rather than repeated flat signs. Lightweight geometry keeps mobile FPS viable.
export function buildStripBuildings(track) {
  const buildings=new THREE.Group();buildings.name="StripSideBuildings";
  track.add(buildings);
  const walls=[
    m("#697683",.78,.13),m("#576675",.82,.14),
    m("#777b78",.86,.06),m("#4e6671",.77,.20)];
  const roof=m("#273640",.55,.42),door=m("#27323a",.81,.17);
  const windowMat=new THREE.MeshStandardMaterial({color:"#7398ae",metalness:.05,roughness:.35,
    emissive:"#0c1b23",emissiveIntensity:.3});
  const trim=m("#dba252",.45,.50);
  const signMat=m("#161f29",.72,.25);
  const asphalt=m("#465258",1,.05);
  for(let i=0;i<40;i++){
    const side=i%2===0?-1:1;
    const z=6-Math.floor(i/2)*48;
    const x=side*(21+(i%3)*2.3);
    const width=7+(i%3)*1.25;
    const depth=6+(i%4)*1.3;
    const height=3.6+(i%4)*.9;
    const tint=walls[i%4];
    box(buildings,[width,height,depth],[x,height/2,z],tint);
    if(i%2===0){
      const profile=new THREE.Shape();profile.moveTo(-width/2-.2,0);profile.lineTo(0,1.05);profile.lineTo(width/2+.2,0);profile.closePath();
      const gable=new THREE.Mesh(new THREE.ExtrudeGeometry(profile,{depth:depth+.4,bevelEnabled:false}),roof);
      gable.name='PitchedWarehouseRoof';gable.position.set(x,height,z-depth/2-.2);buildings.add(gable);
    }else{
      box(buildings,[width+.45,.26,depth+.4],[x,height+.18,z],roof);
      for(const off of [-1,1])box(buildings,[.15,.4,depth+.45],[x+off*width/2,height+.35,z],tint);
    }
    box(buildings,[width+.2,.20,depth+.2],[x,.12,z],roof);
    // Each industrial building faces the track with independent shutter, sign and windows.
    const nearFace=x<0?x+width/2+.04:x-width/2-.04;
    const shutter=box(buildings,[.075,2.3,2.5],[nearFace,1.34,z],door);
    shutter.name='RecessedRollerDoor';
    const facing=-side;
    for(const edge of [-1,1])box(buildings,[.16,2.55,.12],[nearFace+facing*.04,1.4,z+edge*1.32],trim);
    for(let slat=0;slat<10;slat++)box(buildings,[.035,.035,2.35],[nearFace+facing*.06,.33+slat*.21,z],roof);
    const awning=box(buildings,[1.2,.12,3.3],[nearFace+facing*.48,2.9,z],roof);awning.name='ShopAwning';
    for(const edge of [-1,1])box(buildings,[.07,2.75,.07],[nearFace+facing*.95,1.4,z+edge*1.48],trim);
    box(buildings,[.10,height,.10],[nearFace+facing*.1,height/2,z-depth*.4],roof);
    box(buildings,[.1,.12,2.5],[nearFace+side*.03,2.46,z],trim);
    for(let j=-1;j<=1;j++){
      if(j===0)continue;
      box(buildings,[.17,1.14,.91],[nearFace,2.2,z+j*1.95],roof);
      box(buildings,[.19,.92,.70],[nearFace+facing*.03,2.2,z+j*1.95],windowMat);
    }
    // Roof units have depth and actual castable geometry.
    box(buildings,[1,.55,1.2],[x,height+.60,z-.7],roof);
    box(buildings,[.75,.06,.9],[x,height+.9,z-.7],trim);
    if(i%3===0){
      const banner=box(buildings,[.08,1.05,3.8],
        [nearFace,3.15,z],signMat);
      box(buildings,[.11,.09,3.5],[nearFace,3.7,z],trim);
    }
    // Concrete shop apron.
    const driveway=new THREE.Mesh(new THREE.PlaneGeometry(5,depth+2),asphalt);
    driveway.rotation.x=-Math.PI/2;
    driveway.position.set(side*14,.06,z);
    buildings.add(driveway);
  }
  // Static speed stripes and road markers are tracked in world space while cars advance.
  const markerMat=new THREE.MeshBasicMaterial({color:"#d6e7e2"});
  for(let n=0;n<44;n++){
    const z=2-n*12;
    for(const x of [-5.2,5.2]){
      const mark=new THREE.Mesh(new THREE.PlaneGeometry(.25,.7),markerMat);
      mark.position.set(x,.095,z);mark.rotation.x=-Math.PI/2;buildings.add(mark);
    }
  }
  return buildings;
}

// Static, batched detail; no extra real-time lights or per-frame scene work.
export function buildStripDetails(root){
 const details=new THREE.Group();details.name='StripSurfaceDetails';root.add(details);
 const concrete=m('#777b7b',.96),dark=m('#12171b',.96),steel=m('#65717b',.65,.3),accent=m('#d9aa56',.8);
 const apron=new THREE.Mesh(new THREE.PlaneGeometry(11.1,24),concrete);apron.rotation.x=-Math.PI/2;apron.position.set(0,.057,16);apron.name='StagingConcrete';details.add(apron);
 // Seams and drainage stay outside the wheel paths.
 for(const x of [-5.4,5.4]){box(details,[.14,.025,64],[x,.067,-4],dark);for(let z=24;z>-25;z-=4)box(details,[.22,.025,.07],[x,.08,z],steel);}
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=512;const ctx=canvas.getContext('2d');
 let seed=593;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<58;i++){ctx.fillStyle=`rgba(4,7,9,${.018+rand()*.035})`;ctx.fillRect(12+rand()*104,rand()*120,1+rand()*6,180+rand()*330);}
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 const rubber=new THREE.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.94,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 for(const lane of [-2.8,2.8])for(const wheel of [-.77,.77]){const groove=new THREE.Mesh(new THREE.PlaneGeometry(.58,90),rubber);groove.name='RubberedLaunchLane';groove.rotation.x=-Math.PI/2;groove.position.set(lane+wheel,.061,-41);details.add(groove);}
 const reflectors=new THREE.InstancedMesh(new THREE.BoxGeometry(.08,.11,.2),new THREE.MeshBasicMaterial({color:'#e8bf79'}),124),dummy=new THREE.Object3D();let n=0;
 for(let z=8;z>-1220;z-=20)for(const side of [-1,1]){dummy.position.set(side*6.1,.67,z);dummy.updateMatrix();reflectors.setMatrixAt(n++,dummy.matrix);}reflectors.count=n;reflectors.name='BarrierReflectors';details.add(reflectors);
 for(const [metres,label] of [[60.96,'60 FT'],[201.168,'1/8 MILE'],[402.336,'1/4 MILE'],[800,'800 M']])for(const side of [-1,1]){
  const z=4-metres;box(details,[.09,2.2,.09],[side*8.8,1.1,z],steel);
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.2,.65),new THREE.MeshBasicMaterial({map:textSprite(label),side:THREE.DoubleSide}));sign.position.set(side*8.8,2.15,z);sign.name='DistanceBoard';details.add(sign);
 }
 // Timing hut and pit awnings give the staging area a recognizable silhouette.
 for(const side of [-1,1]){box(details,[4,.18,7],[side*12,3.2,14],dark);for(const z of [11,17])for(const dx of [-1.8,1.8])box(details,[.09,3.2,.09],[side*12+dx,1.6,z],steel);box(details,[4,.08,.12],[side*12,3.07,10.5],accent);}
 box(details,[4,2.7,3],[12,1.35,-38],concrete);box(details,[4.4,.2,3.4],[12,2.8,-38],dark);box(details,[3.4,.95,.05],[12,1.85,-36.47],new THREE.MeshStandardMaterial({color:'#385264',roughness:.25,metalness:.1}));
 return details;
}
