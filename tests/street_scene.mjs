import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DragRace} from '../web/race.js';
import {dronePose} from '../web/droneCamera.js';
import {daylightAt,StreetAtmosphere} from '../web/streetScene.js';
import {RaceStarter,starterPose} from '../web/raceStarter.js';
import {batchStaticScenery} from '../web/staticBatching.js';
const stamp=h=>Date.UTC(2026,10,30,h-2);
assert.equal(daylightAt(stamp(12)),1);assert.equal(daylightAt(stamp(0)),0);assert.ok(daylightAt(stamp(6))>0&&daylightAt(stamp(6))<1);
for(let t=0;t<120;t+=.1){const pose=dronePose({player:{x:-2.85,z:-t*50},opponent:{x:2.85,z:-t*52},time:t,distance:12,height:1.2});assert.ok(pose.position[1]>=8.2,'drone clips street furniture');assert.ok(Math.abs(pose.position[0])<=11,'drone enters house facades');assert.ok(Math.abs(pose.anchor[2]+t*50)<=8.001);assert.ok(pose.position.every(Number.isFinite));}
const before=dronePose({player:{x:-2.85,z:0},opponent:{x:2.85,z:0},time:3}),after=dronePose({player:{x:-2.85,z:-100},opponent:{x:2.85,z:-100},time:3});assert.equal(after.position[2]-before.position[2],-100,'road movement changes orbit offset');
globalThis.window={innerWidth:390,innerHeight:844};
const race=Object.create(DragRace.prototype);Object.assign(race,{player:new T.Group(),aiCar:new T.Group(),playerVehicle:{speed:30},camera:new T.PerspectiveCamera(72,390/844,.12,350),cameraMode:'drone',cameraDistance:6,cameraHeight:1.7,cameraPitch:0,cameraYaw:.14});race.player.position.set(-2.85,0,-100);race.aiCar.position.set(2.85,0,-100);race.frameCamera(.016,true);race.camera.updateMatrixWorld();for(const x of [-3.65,3.65]){const p=new T.Vector3(x,.9,-100).project(race.camera);assert.ok(Math.abs(p.x)<.98,'portrait drone crops the two lanes');}delete globalThis.window;
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})};
const scene=new T.Scene();scene.fog=new T.FogExp2('#000',.01);const root=new T.Group();scene.add(root);const a=new StreetAtmosphere(root,scene);let meshBefore=0,lights=0,roofs=0;root.traverse(o=>{if(o.isMesh)meshBefore++;if(o.isLight)lights++;if(o.name==='HousePitchedRoof')roofs++;});assert.equal(roofs,28);assert.equal(lights,4,'unbounded street point lights');a.mode='night';a.update(stamp(12),-800);assert.ok(a.lamps.fills.every(l=>l.intensity>0));assert.ok(a.homes.windows.emissiveIntensity>1);a.mode='day';a.update(stamp(0),-800);assert.ok(a.lamps.fills.every(l=>l.intensity===0));assert.equal(a.homes.windows.emissiveIntensity,0);
batchStaticScenery(root);let meshAfter=0;root.traverse(o=>{if(o.isMesh)meshAfter++});assert.ok(meshAfter<meshBefore*.1,'houses/lamp geometry is not batched');
const staging=starterPose('countdown',1.5,0),go=starterPose('running',0,1.5);assert.equal(staging.state,'yellow2');assert.equal(staging.x,0);assert.equal(go.x,0);assert.equal(starterPose('running',0,3).visible,false);assert.equal(starterPose('replay',0,20).visible,false);
const html=readFileSync('web/index.html','utf8');assert.ok(!html.includes('id="steer-left"')&&!html.includes('id="steer-right"'));
const code=readFileSync('web/race.js','utf8');assert.ok(!code.includes("e.code==='ArrowLeft'"));assert.match(readFileSync('web/world.js','utf8'),/polygonOffset:false/);
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});const b=gunzipSync(readFileSync('game/assets/race-starter.glb.gz'));const asset=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');for(const name of ['Idle_Neutral','Wave','Run'])assert.ok(asset.animations.some(c=>c.name.endsWith('|'+name)));assert.ok(asset.scene.getObjectByName('WristR'));
const starter=Object.create(RaceStarter.prototype);starter.root=new T.Group();starter.prepare(asset);for(let i=0;i<120;i++)starter.update(1/60,{phase:'countdown',countdown:1.5});assert.equal(starter.root.visible,true);assert.equal(starter.current,starter.actions.idle);starter.update(1/60,{phase:'running',elapsed:1.5});assert.equal(starter.root.position.x,0);assert.equal(starter.current,starter.actions.idle);starter.update(1/60,{phase:'complete',elapsed:20});assert.equal(starter.root.visible,false);

delete globalThis.document;
console.log('STREET_SCENE_OK drone clearance/translation, Namibia daylight, 28 homes, two local point lights, batching',meshBefore,'->',meshAfter,'same rigged female starter, staging/clearance, steering controls removed');
