import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import * as THREE from 'three';
import {Client} from '@colyseus/sdk';
import {startServer} from '../server.mjs';
import {FriendRaces} from '../web/friendRaces.js';
import {FriendSession} from '../web/friendSession.js';
// A delayed clock probe must not timestamp a launch before an already received green or far in the future.
const clockFixture=Object.create(FriendSession.prototype);Object.assign(clockFixture,{latest:{phase:'running',serverTime:4.016,greenAt:4},snapshotReceivedAt:1000,pingMs:10,serverClock:{now:()=>3.91}});assert.equal(clockFixture.inputTime(1010),4.016);clockFixture.serverClock.now=()=>4.3;assert.ok(clockFixture.inputTime(1010)<=4.032);clockFixture.pingMs=300;assert.ok(clockFixture.inputTime(1020)>4.15);
import {DragRace} from '../web/race.js';
import {vehicleProfile} from '../web/vehicles.js';
import {newVehicle} from '../web/racePhysics.js';
class Element extends EventTarget{constructor(){super();this.value='';this.hidden=false;this.disabled=false;this.style={};this.children=[];this.classList={remove(){},add(){},toggle(){}};}replaceChildren(){this.children=[];}appendChild(e){this.children.push(e);}querySelector(s){return get(s);}}
const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id)};
const store=new Map();globalThis.document={getElementById:get,createElement:()=>new Element(),querySelectorAll:()=>[get('opponent-label'),get('opponent-result')],addEventListener(){}};globalThis.sessionStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};globalThis.Colyseus={Client};
const server=await startServer({listenPort:0,signals:false});globalThis.location={origin:'http://localhost:'+server.port};
const wait=async(f,label,frame=()=>{})=>{for(let i=0;i<400;i++){if(f())return;frame();await delay(20);}throw Error(label);};
function source(id){const g=new THREE.Group(),body=new THREE.Mesh(new THREE.BoxGeometry(1,.6,3));g.add(body);g.userData.vehicleId=id;return g;}
const golf=source('golf-mk1'),before=golf.matrix.toArray(),heard=[];
const audio=()=>({ctx:{currentTime:1},muted:false,pageActive:true,beginStaging(){},stop(){},unlock(){},tick(...a){heard.push(a)},tyreSqueal(){},launchCalls:[],lockLaunchTone(...a){this.launchCalls.push(a);},gearCalls:[],gearChange(from,to){this.gearCalls.push([from,to]);},outputBus:{gain:{setTargetAtTime(){}}}});
const r={phase:'garage',track:new THREE.Group(),getCar:()=>golf,ui:{auto:get('auto'),result:get('result'),throttle:get('pedal'),shift:get('shift'),signal:get('signal')},audio:audio(),
 cloneCar:DragRace.prototype.cloneCar,releaseRaceClone:DragRace.prototype.releaseRaceClone,findWheels:DragRace.prototype.findWheels,drivenWheels:()=>new Set(),
 enter(){this.profile=vehicleProfile(this.getCar().userData.vehicleId);this.player=this.cloneCar(this.getCar(),-2.85);this.aiCar=this.cloneCar(this.getCar(),2.85);this.playerVehicle=newVehicle();this.aiVehicle=newVehicle();this.prepareRivalAudio(this.networkOpponentProfile);this.phase='countdown';},
 prepareRivalAudio(p){this.rivalProfile=p;this.rivalAudio=audio();},exit(){this.phase='garage';},tick(){this.singleTicks=(this.singleTicks||0)+1;},shiftGear(){this.singleShift=true;},presentRivalAudio(){},present(){this.presented=(this.presented||0)+1;this.presentRivalAudio();},showSignal(){}};
let friend,remote,peerTimer;
try{
 friend=new FriendRaces(r,{getSelection:()=>({car:'golf-mk1',paint:'#123456',wheelDark:true}),loadCar:async c=>source(c.car),disposeCar(){}});get('friend-name').value='Host';friend.show();await friend.connect('create');await wait(()=>friend.latest,'host snapshot');assert.equal(get('friend-setup').hidden,true);assert.match(get('friend-code').textContent,/^\d{6}$/);assert.equal(get('friend-ready').disabled,true);
 remote=await new Client(location.origin).joinById(friend.session.room.roomId,{code:friend.session.room.roomId,car:'bmw-m4-f82',name:'Friend <script>',paint:'#ff0000'});remote.onMessage('snapshot',s=>{remote.snap=s;});remote.onMessage('event',()=>{});let peerSeq=0;peerTimer=setInterval(()=>remote.send('input',{seq:++peerSeq,throttle:.4,shift:false}),50);remote.send('sync');await wait(()=>friend.active,'two rendered cars');assert.equal(get('friend-ready').disabled,false);assert.equal(r.rivalProfile.recordedTone,undefined);assert.equal(r.manual,true);assert.equal(golf.visible,false,'garage source must be hidden when entering a network race');assert.equal(r.aiCar.children[0].children[0].userData.vehicleId,'bmw-m4-f82');assert.ok(get('friend-players').children.some(e=>e.textContent.includes('Friend script')));
 await wait(()=>Number.isFinite(friend.session.pingMs),'measured ping echo');assert.ok(friend.session.pingMs>=0);
 // Both-ready drives the existing display; local inputs cannot start a race.
 get('friend-ready').dispatchEvent(new Event('click'));await delay(80);assert.equal(friend.latest.phase,'waiting');remote.send('ready');await wait(()=>friend.latest.phase==='countdown','countdown');r.tick(.016);assert.equal(r.phase,'countdown');assert.equal(get('friend-panel').hidden,true);assert.ok(r.presented>0);assert.match(get('friend-network').textContent,/\d+ MS.*\d+ FPS/);assert.deepEqual(golf.matrix.toArray(),before);
 // Partial pedal movement must update the instrument before the 40 ms send gate.
 friend.lastInput=performance.now();friend.sentThrottle=.4;r.throttle=true;r.throttleValue=.55;
 const priorSeq=friend.session.seq;r.onThrottleInput();assert.equal(friend.prediction.throttle,.55);assert.equal(friend.session.seq,priorSeq,'pedal test did not exercise the send gate');
 // Server messages, rather than peer positions, determine both scene vehicles.
 r.throttle=true;r.throttleValue=.4;r.tick(.05);await delay(100);r.tick(.05);assert.ok(heard.length>0);assert.equal(r.playerVehicle.distance,0);assert.equal(r.aiVehicle.distance,0);
 // Keep the render/input loop running while waiting, as the actual game does.
 await wait(()=>friend.latest.phase==='running','server green',()=>r.tick(.02));r.shiftGear();r.tick(.016);assert.equal(r.playerVehicle.started,true,'local launch waits for the network');assert.equal(r.audio.launchCalls.length,1,'online launch uses the offline tone lock');assert.ok(Number.isFinite(r.audio.launchCalls[0][0]));assert.equal(r.networkAudioVehicle.speed,friend.prediction.vehicle.speed,'sound uses immediate physics rather than delayed visuals');assert.equal(r.networkAudioVehicle.rpm,friend.prediction.rpm());await wait(()=>friend.latest.players.find(p=>p.id===friend.session.room.sessionId).vehicle.started,'launch acknowledged',()=>r.tick(.02));
 assert.equal(r.audio.launchCalls.length,1,'server launch confirmation must not replay the tone lock');
 // A locally predicted valid shift plays immediately, then the server event
 // confirms it without playing the clack/cut a second time.
 friend.prediction.vehicle.rpm=6400;friend.prediction.vehicle.speed=14;friend.prediction.vehicle.shiftBlend=0;const clacks=r.audio.gearCalls.length;r.shiftGear();r.tick(.016);assert.equal(r.audio.gearCalls.length,clacks+1,'predicted shift is silent');await wait(()=>friend.latest.players.find(p=>p.id===friend.session.room.sessionId).vehicle.gear===2,'server shift',()=>r.tick(.02));assert.equal(r.audio.gearCalls.length,clacks+1,'server confirmation duplicates shift sound');
 clearInterval(peerTimer);await remote.leave();await wait(()=>friend.latest.phase==='complete','server forfeit');r.tick(.016);assert.equal(get('[data-result-title]').textContent,'YOU WIN!');assert.equal(r.phase,'complete');
 await friend.leave();r.exit();assert.equal(store.size,0);assert.equal(friend.session.pingMs,null);assert.equal(friend.session.pingTimer._destroyed,true);assert.equal(get('friend-network').hidden,true);assert.equal(get('friend-panel').hidden,true);assert.equal(r.ui.throttle.disabled,false);assert.equal(r.networkOpponentProfile,null);assert.equal(r.networkAudioVehicle,null);r.tick(.016);r.shiftGear();assert.equal(r.singleTicks,1);assert.equal(r.singleShift,true);
 console.log('FRIEND_UI_OK create/join lobby, readiness, different rival car/audio, immutable garage, predicted local launch/shift and single clack, server results, cleanup and single-player restoration');
}finally{clearInterval(peerTimer);if(friend)await friend.leave();try{await remote?.leave();}catch{}await server.gameServer.gracefullyShutdown(false);for(const key of ['document','sessionStorage','Colyseus','location'])delete globalThis[key];}
