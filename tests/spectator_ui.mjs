import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import * as T from 'three';
import {Client} from '@colyseus/sdk';
import {startServer} from '../server.mjs';
import {liveRaces} from '../multiplayer/spectatorRegistry.js';
import {FriendRaces} from '../web/friendRaces.js';
import {DragRace} from '../web/race.js';
import {vehicleProfile} from '../web/vehicles.js';
import {newVehicle} from '../web/racePhysics.js';
class Element extends EventTarget{
 constructor(){super();this.hidden=false;this.disabled=false;this.value='';this.checked=false;this.style={};this.children=[];this.attrs={};const classes=new Set();this.classList={add:(...v)=>v.forEach(x=>classes.add(x)),remove:(...v)=>v.forEach(x=>classes.delete(x)),toggle(){},contains:x=>classes.has(x)};}
 setAttribute(k,v){this.attrs[k]=v;}replaceChildren(){this.children=[];}appendChild(e){this.children.push(e);}querySelector(s){return get(s);}
}
const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);},storage=new Map();
globalThis.document={body:new Element(),getElementById:get,createElement:()=>new Element(),querySelectorAll:s=>[get(s)],addEventListener(){}};
globalThis.Colyseus={Client};globalThis.sessionStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
const server=await startServer({listenPort:0,signals:false});globalThis.location={origin:'http://localhost:'+server.port};const sdk=new Client(location.origin);
const wait=async(fn)=>{for(let i=0;i<300;i++){if(fn())return;await delay(15);}throw Error('Timed out');};
const model=id=>{const g=new T.Group();g.userData.vehicleId=id;g.add(new T.Mesh(new T.BoxGeometry(1,.6,3),new T.MeshStandardMaterial()));return g;};
const garage=model('golf-mk1'),garagePose=garage.matrix.toArray(),disposed=[];
const audio=()=>({unlocked:0,beginStaging(){},stop(){},clearEngine(){},unlock(){this.unlocked++;},tick(){},gearChange(){},tyreSqueal(){}});
const r={phase:'garage',track:new T.Group(),getCar:()=>garage,ui:{auto:get('auto'),result:get('result'),throttle:get('pedal'),shift:get('shift'),signal:get('signal')},audio:audio(),
 cloneCar:DragRace.prototype.cloneCar,findWheels:DragRace.prototype.findWheels,drivenWheels:()=>new Set(),
 enter(){this.profile=vehicleProfile(this.getCar().userData.vehicleId);this.player=this.cloneCar(this.getCar(),-2.85);this.aiCar=this.cloneCar(this.getCar(),2.85);this.playerVehicle=newVehicle();this.aiVehicle=newVehicle();this.rivalAudio=audio();this.phase='warmup';},
 exit(){this.phase='garage';this.getCar().visible=true;this.audio.stop();this.rivalAudio?.stop();},tick(){this.solo=(this.solo||0)+1;},shiftGear(){this.shifted=true;},frameCamera(){this.cameraSaw=this.player;},presentRivalAudio(){},present(dt){this.presented=(this.presented||0)+1;this.frameCamera(dt);},clearReplayPresentation(){},showSignal(){}};
let host,peer,f;
try{
 host=await sdk.create('friend',{car:'bmw-m4-f82',name:'Host',allowSpectators:true});host.onMessage('snapshot',s=>host.snap=s);host.onMessage('event',()=>{});
 peer=await sdk.joinById(host.roomId,{code:host.roomId,car:'supra-mk4',name:'Guest'});peer.onMessage('snapshot',()=>{});peer.onMessage('event',()=>{});host.send('sync');await wait(()=>host.snap?.players.length===2);
 f=new FriendRaces(r,{getSelection:()=>({car:'golf-mk1'}),loadCar:async c=>model(c.car),disposeCar:c=>disposed.push(c)});
 const watching=f.spectator.watch(liveRaces()[0].id);assert.ok(r.audio.unlocked>0,'audio unlock must occur in Watch gesture before network/model awaits');await watching;await wait(()=>f.spectator.active);assert.equal(f.active,false);assert.equal(f.session.room,null);assert.equal(storage.size,0,'watcher stores a racer token');assert.equal(garage.visible,false);
 assert.equal(get('spectator-hud').hidden,false);assert.ok(document.body.classList.contains('spectating'));assert.equal(get('reset-race').disabled,true);
 r.tick(1/60);assert.ok(r.presented>0);assert.equal(r.cameraSaw,r.player);assert.equal(get('spectator-name-0').textContent,'Host');assert.match(get('spectator-stats-1').textContent,/Supra/);
 f.spectator.followCar(1);r.tick(1/60);assert.equal(r.cameraSaw,r.aiCar,'follow second car keeps following first');assert.equal(get('spectator-follow-1').attrs['aria-pressed'],'true');
 r.shiftGear();r.throttle=true;r.throttleValue=1;r.onThrottleInput();assert.equal(r.shifted,undefined);assert.equal(r.throttle,false);assert.equal(f.session.seq,0,'viewer sends driving inputs');
 await peer.leave();await wait(()=>f.spectator.latest?.phase==='complete');r.tick(1/60);assert.equal(get('[data-result-title]').textContent,'Host WINS');assert.equal(r.ui.result.hidden,false);assert.equal(get('spectator-hud').hidden,true,'follow cards obscure results');
 // Official replay must use driver names, never tell a spectator "YOU WIN".
 const complete={...f.spectator.latest,reason:'Server-verified finish',players:f.spectator.latest.players.map(p=>({...p,finish:12}))};
 complete.replay=[{t:0,vehicles:Object.fromEntries(complete.players.map(p=>[p.id,{distance:400,speed:40,lateral:0}]))},{t:.1,vehicles:Object.fromEntries(complete.players.map(p=>[p.id,{distance:404,speed:40,lateral:0}]))}];
 f.spectator.latest=complete;f.spectator.ended=false;let frames=0;r.advanceFinishReplay=()=>{r.replayWinnerShown='YOU WIN';return frames++===0;};r.startReplayPresentation=()=>{};
 r.tick(.016);assert.equal(f.spectator.replaying,true);r.tick(.016);assert.equal(get('finish-replay-winner').textContent,'Host WINS');r.tick(.016);assert.equal(get('[data-result-title]').textContent,'Host WINS');
 await f.spectator.stop();assert.equal(r.phase,'garage');assert.equal(garage.visible,true);assert.equal(get('spectator-hud').hidden,true);assert.equal(get('reset-race').disabled,false);assert.equal(document.body.classList.contains('spectating'),false);assert.equal(disposed.length,2);assert.deepEqual(garage.matrix.toArray(),garagePose);assert.equal(r.networkDistance,null);
 host.send('sync');await delay(50);assert.ok(host.snap.players[0].connected,'viewer exit disconnects host');r.tick(.016);r.shiftGear();assert.equal(r.solo,1);assert.equal(r.shifted,true);
 console.log('SPECTATOR_UI_OK actual SDK watch flow, both selected car profiles, follow either car, blocked driver controls, winner, no racer token, garage restoration and asset cleanup');
}finally{await f?.spectator.stop();try{await host?.leave();await peer?.leave();}catch{}await server.gameServer.gracefullyShutdown(false);for(const k of ['document','Colyseus','sessionStorage','location'])delete globalThis[k];}
