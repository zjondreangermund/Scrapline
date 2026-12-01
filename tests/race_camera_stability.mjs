import assert from 'node:assert/strict';
import * as T from 'three';
import {DragRace} from '../web/race.js';
import {dronePose} from '../web/droneCamera.js';
globalThis.window={innerWidth:390,innerHeight:844};
function rig(mode,speed){
 const r=Object.create(DragRace.prototype);Object.assign(r,{player:new T.Group(),aiCar:new T.Group(),playerVehicle:{speed},camera:new T.PerspectiveCamera(72,390/844,.12,350),cameraMode:mode,cameraDistance:6,cameraHeight:1.7,cameraPitch:0,cameraYaw:.14,cameraLocked:true,cameraSurface:{width:390,height:844},controls:{domElement:{parentElement:{getBoundingClientRect(){throw Error('forced HUD layout in camera loop');}}}}});
 r.player.position.set(-2.85,0,-100);r.aiCar.position.set(2.85,0,-100);return r;
}
for(const mode of ['chase','side','hood','cinematic','drone','auto'])for(const fps of [10,30,60,120])for(const speed of [0,60,120]){
 const r=rig(mode,speed);r.frameCamera(1/fps,true);const offset=r.camera.position.z-r.player.position.z;
 for(let i=0;i<fps*3;i++){
  const prior=r.camera.position.z;r.player.position.z-=speed/fps;
  // Late opponent updates and passing lamp posts cannot drive the chase anchor.
  r.aiCar.position.z=r.player.position.z+(i%2?45:-45);r.frameCamera(1/fps);
  assert.ok(Math.abs(r.camera.position.z-r.player.position.z-offset)<1e-8,mode+' camera falls behind or surges');
  if(speed>0)assert.ok(r.camera.position.z<prior,'camera moves backwards at speed');
  assert.ok(Math.abs(r.camera.position.x)<=12&&Number.isFinite(r.camera.position.y));
 }
}
for(const mode of ['chase','side','cinematic','drone','auto'])for(const yaw of [-Math.PI/2,Math.PI/2]){
 const r=rig(mode,100);r.cameraDistance=12;r.cameraYaw=yaw;r.player.position.x=2.85;r.frameCamera(1/60,true);
 assert.ok(Math.abs(r.camera.position.x)<=12,'camera enters buildings/fences');
 const empty=r.camera.position.clone();r.track=new T.Group();
 for(let i=0;i<20;i++){const pole=new T.Mesh(new T.CylinderGeometry(.1,.1,10,8));pole.position.copy(empty);pole.raycast=()=>{throw Error('camera raycasts scenery');};r.track.add(pole);}
 r.frameCamera(1/60,true);assert.ok(r.camera.position.distanceTo(empty)<1e-8,'poles push camera');
}
for(const gap of [-100,-45,-5,0,5,45,100]){const pose=dronePose({player:{x:-2.85,z:-400},opponent:{x:2.85,z:-400+gap},time:2});assert.equal(pose.anchor[2],-400);assert.equal(pose.position[2],dronePose({player:{x:-2.85,z:-400},opponent:{x:2.85,z:-400},time:2}).position[2]);}
delete globalThis.window;
console.log('RACE_CAMERA_STABILITY_OK six modes, 10–120 FPS, 0–432 km/h, constant follow distance, opponent jitter isolation, building corridor, pass-through poles and no forced HUD layout');
