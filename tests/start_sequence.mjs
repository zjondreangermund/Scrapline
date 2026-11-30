import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DragRace} from '../web/race.js';
import {newVehicle} from '../web/racePhysics.js';
import {RaceStarter,starterPose} from '../web/raceStarter.js';
import {launchLampState,launchBulbs} from '../web/launchLights.js';
import {stageFrontBumper,placeOnStrip,START_LINE_Z} from '../web/startGrid.js';
for(const [count,state,bits] of [[3.2,'yellow1',[true,false,false]],[1.5,'yellow2',[false,true,false]],[.4,'ready',[true,true,false]]]){assert.equal(launchLampState(count,'countdown'),state);assert.deepEqual(launchBulbs(state),bits);const p=starterPose('countdown',count,0);assert.equal(p.x,0);assert.equal(p.z,-2);}
assert.deepEqual(launchBulbs(launchLampState(0,'running')),[false,false,true]);
for(const elapsed of [0,.1,.24,.8,1.5,2.9]){const p=starterPose('running',0,elapsed);assert.equal(p.x,0,'starter runs into a lane');assert.equal(p.z,-2);assert.equal(p.action,'idle');}
for(const length of [3,4.15,4.78,5.2]){
 const car=new T.Group(),body=new T.Group();body.rotation.y=Math.PI;car.position.set(-2.85,0,4);car.add(body);body.add(new T.Mesh(new T.BoxGeometry(1.8,1.4,length)));const shadow=new T.Mesh(new T.PlaneGeometry(10,20));shadow.rotation.x=-Math.PI/2;car.add(shadow);
 assert.ok(Math.abs(stageFrontBumper(car,body)-length/2)<1e-6,'shadow included in front offset');
 for(const distance of [0,5,402.336,800,0]){placeOnStrip(car,distance);car.updateMatrixWorld(true);const front=new T.Box3().setFromObject(body).min.z;assert.ok(Math.abs(front-(START_LINE_Z-distance))<1e-6,'bumper not on timing stripe');}
}
// Exercise the real countdown presenter after a multiplayer rematch reset.
const r=Object.create(DragRace.prototype);const el=()=>({dataset:{},style:{},setAttribute(){}});Object.assign(r,{phase:'countdown',countdown:3,elapsed:0,player:new T.Group(),aiCar:new T.Group(),playerVehicle:newVehicle(),aiVehicle:newVehicle(),ui:{robot:el(),signal:el(),rpm:el()},treeBulbs:Array.from({length:3},()=>({material:{emissive:{set(){}}}})),presentRivalAudio(){},updateGauge(){},showSignal(){},frameCamera(){},audio:{tick(){}}});r.player.userData.frontOffset=2;r.aiCar.userData.frontOffset=2.5;r.player.position.z=-600;r.aiCar.position.z=-700;globalThis.document={body:{classList:{toggle(){}}}};r.present(1/60);assert.equal(r.player.position.z,6);assert.equal(r.aiCar.position.z,6.5);delete globalThis.document;
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});const b=gunzipSync(readFileSync('game/assets/race-starter.glb.gz'));const asset=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');const starter=Object.create(RaceStarter.prototype);starter.root=new T.Group();starter.prepare(asset);
function hands(phase,count,elapsed){starter.update(1/60,{phase,countdown:count,elapsed});starter.root.updateMatrixWorld(true);return ['L','R'].map(side=>starter.model.getObjectByName('Wrist'+side).getWorldPosition(new T.Vector3()));}
const first=hands('countdown',3.2,0),second=hands('countdown',1.4,0),up=hands('countdown',.3,0),drop=hands('running',0,.25);
assert.ok(first[0].x>.3&&second[1].x<-.3,'arm checks point to the correct lanes');assert.ok(first[0].y>first[1].y+.25,'left arm does not check right lane');assert.ok(second[1].y>second[0].y+.25,'right arm does not check left lane');assert.ok(up.every(h=>h.y>1.75),'both hands are not overhead');assert.ok(drop.every((h,i)=>h.y<up[i].y-.6),'no clear arm drop at green');assert.equal(starter.root.position.x,0);
console.log('START_SEQUENCE_OK two yellows/green, one arm per lane, real-rig overhead-to-down drop, no running, bumper staging/finish/rematch for different car lengths');
