import {wheelPreviewFor} from '../web/track-test/customs/bmwFactoryWheelPreviews.js';
import {E36_OPTIONS,isE36Option} from '../web/track-test/customs/e36Catalog.js';
import {liveryRegistry} from './liveries.js';
import {Room,ServerError} from '@colyseus/core';
import {validPreviewKey} from './trackPreviewAccess.js';
import {selection} from './RaceSimulation.js';
import {engineSetup as privateEngineSetup} from '../web/track-test/customs/engineUpgrades.js';
import {existsSync} from 'node:fs';
import {bikeEntry} from '../web/track-test/world-bike-catalog.js';
import {privateCarEntry} from '../web/track-test/world-private-catalog.js';
export function worldSelection(input={},available=b=>existsSync(new URL('../web/track-test/motorcycles/'+b.file,import.meta.url))||existsSync(new URL('../web/track-test/motorcycles/'+b.file+'.gz',import.meta.url))){const bike=bikeEntry(input?.car)||privateCarEntry(input?.car);if(!bike){const out=selection(input);out.engineMods=privateEngineSetup(input.engineMods,out.car);if(out.car==='bmw-e36'){if(['e36-stock','e36-m3-preview'].includes(input.rimStyle)||!input.rimStyle)out.rimStyle=input.rimStyle||'e36-stock';out.modular.mouldings=input.modular?.mouldings==='paint'?'paint':'original';for(const slot of Object.keys(E36_OPTIONS))if(isE36Option(slot,input.modular?.[slot]))out.modular[slot]=input.modular[slot];for(const slot of ['front','rear','skirts','lamps','tails','tint'])if(input.modular?.[slot]==='imported')out.modular[slot]='imported';}if(out.car==='bmw-m3-e30'&&input.modular?.tails==='imported')out.modular.tails='imported';if(out.car==='bmw-m3-e92')out.modular.mouldings=input.modular?.mouldings==='paint'?'paint':'original';if((out.car==='bmw-m3-e92'&&input.rimStyle==='e92-260m-preview')||wheelPreviewFor(input.rimStyle,out.car))out.rimStyle=input.rimStyle;return out;}if(!available(bike))throw new ServerError(400,'Shared motorcycle model is not deployed.');return {...selection({...input,car:'golf-mk1',engineMods:{},modular:{},gearbox:'factory'}),car:bike.id};}
// One two-seat room, reachable only with the current world-preview capability.
// Nearby opted-in media frames are forwarded transiently, never persisted.
const WORLD_HASH=process.env.CRANK_WORLD_PREVIEW_HASH||'3511617db9c695f7814969dafe8f94ff040ffad94b0100e30410fb6282ac6d4d';
let activeRoom=null;
function availableLivery(config){if(!config.liveryId)return true;try{return JSON.parse(liveryRegistry.get(config.liveryId)||'null')?.vehicle===config.car;}catch{return false;}}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function worldPose(m){
 if(!m||!['x','z','heading','speed'].every(k=>typeof m[k]==='number'&&Number.isFinite(m[k])))return null;
 return {x:clamp(m.x,-655,365),z:clamp(m.z,-1400,145),heading:Math.atan2(Math.sin(m.heading),Math.cos(m.heading)),speed:clamp(m.speed,0,150),steer:clamp(Number.isFinite(m.steer)?m.steer:0,-1,1),direction:m.direction===-1?-1:1,rpm:clamp(Number.isFinite(m.rpm)?m.rpm:900,0,16500),throttle:clamp(Number.isFinite(m.throttle)?m.throttle:0,0,1),engineRunning:m.engineRunning!==false,micOn:m.micOn===true,radioOn:m.radioOn===true,lightsOn:m.lightsOn!==false};
}
export function signalPart(m){return !!m&&typeof m.to==='string'&&m.to.length<=64&&typeof m.id==='string'&&/^[a-z0-9-]{1,40}$/.test(m.id)&&Number.isInteger(m.i)&&Number.isInteger(m.n)&&m.n>=1&&m.n<=32&&m.i>=0&&m.i<m.n&&typeof m.data==='string'&&m.data.length<=700;}
export class PrivateWorldRoom extends Room{
 maxClients=2;patchRate=null;maxMessagesPerSecond=120;
 onCreate(options){
  if(!validPreviewKey(options?.key,WORLD_HASH))throw new ServerError(403,'Private world invite required.');
  if(activeRoom)throw new ServerError(409,'Private world already has a room; retry when a seat is free.');
  activeRoom=this;this.people=new Map();
  this.onMessage('pose',(c,m)=>{const p=this.people.get(c.sessionId),pose=worldPose(m),now=Date.now();if(!p||!p.connected||!pose||now-p.last<70)return;p.pose=pose;p.last=now;});
  this.onMessage('build',(c,m)=>{const p=this.people.get(c.sessionId),now=Date.now();if(!p?.connected||p.pose.speed>.5||Math.abs(p.pose.x-38)>6||p.pose.z<4||p.pose.z>26||now-(p.buildAt||0)<1000)return;try{const config=worldSelection({...m,car:p.config.car,name:p.config.name});if(!availableLivery(config))return;if(p.config.liveryId!==config.liveryId){if(config.liveryId)liveryRegistry.pin(config.liveryId);if(p.config.liveryId)liveryRegistry.release(p.config.liveryId);}p.config={...p.config,paint:config.paint,wheelDark:config.wheelDark,rimStyle:config.rimStyle,bonnetStyle:config.bonnetStyle,modular:config.modular,liveryId:config.liveryId,engineMods:config.engineMods};p.buildAt=now;this.publish();}catch{/* Invalid previews never replace a valid build. */}});
  this.onMessage('signal',(c,m)=>{const p=this.people.get(c.sessionId);if(!p||!signalPart(m)||m.to===c.sessionId||!this.people.has(m.to))return;const now=Date.now();if(now-p.signalAt>1000){p.signalAt=now;p.signalCount=0;}if(++p.signalCount>48)return;this.clients.find(x=>x.sessionId===m.to)?.send('signal',{from:c.sessionId,id:m.id,i:m.i,n:m.n,data:m.data});});
  // Relay only short transient audio frames between the two nearby opted-in players.
  this.onMessage('audioFrame',(c,m)=>{const p=this.people.get(c.sessionId),q=[...this.people.values()].find(x=>x.id!==c.sessionId),now=Date.now();if(!p?.connected||!q?.connected||!m||now-p.last>700||now-q.last>700)return;
   const voice=m.kind==='voice',radio=m.kind==='radio';if(!voice&&!radio)return;const a=p.pose,b=q.pose,dist=Math.hypot(a.x-b.x,a.z-b.z);if(voice?(!a.micOn||a.speed>=1.5||b.speed>=1.5||dist>=12):(!a.radioOn||dist>=22))return;
   const length=voice?856:1708;if(typeof m.data!=='string'||m.data.length!==length||!/^[A-Za-z0-9+/]+={0,2}$/.test(m.data))return;
   const bucket=voice?'voiceBucket':'radioBucket',rate=voice?28:15;let times=p[bucket]||[];times=times.filter(t=>now-t<1000);if(times.length>=rate)return;times.push(now);p[bucket]=times;
   this.clients.find(x=>x.sessionId===q.id)?.send('audioFrame',{from:p.id,kind:m.kind,data:m.data});
  });
  this.lastAudioRetry=0;this.audioEpoch=0;
  this.onMessage('audioRetry',c=>{const now=Date.now();if(!this.people.has(c.sessionId)||this.people.size!==2||now-this.lastAudioRetry<2500)return;this.lastAudioRetry=now;this.broadcast('audioRetry',{epoch:++this.audioEpoch});});
  this.clock.setInterval(()=>this.publish(),100);
 }
 onAuth(c,m){if(!validPreviewKey(m?.key,WORLD_HASH))throw new ServerError(403,'Private world invite required.');const config=worldSelection(m.config||{});if(!availableLivery(config))throw new ServerError(400,'Artwork expired. Save the design again.');return {config};}
 onJoin(c,m,auth){
  const slot=[...this.people.values()].some(p=>p.slot===0)?1:0,config=auth.config;
  const {name,car,paint,wheelDark,rimStyle,bonnetStyle,interiorStyle,modular,fourLights,engineMods,liveryId}=config;
  const p={id:c.sessionId,slot,config:{name,car,paint,wheelDark,rimStyle,bonnetStyle,interiorStyle,modular,fourLights,liveryId,engineMods:privateEngineSetup(engineMods,car)},pose:{x:slot?4:0,z:72,heading:0,speed:0,steer:0,direction:1},last:Date.now(),connected:true,signalAt:0,signalCount:0};
  if(liveryId)liveryRegistry.pin(liveryId);this.people.set(c.sessionId,p);this.publish();
 }
 publish(){const now=Date.now();this.broadcast('worldPlayers',[...this.people.values()].map(({id,slot,config,pose,connected,last})=>({id,slot,config,pose,connected,fresh:connected&&now-last<700})));}
 async onDrop(c){const p=this.people.get(c.sessionId);if(!p)return;p.connected=false;p.pose={...p.pose,speed:0,throttle:0,micOn:false,radioOn:false};this.publish();try{await this.allowReconnection(c,60);}catch{/* onLeave frees the reserved seat */}}
 onReconnect(c){const p=this.people.get(c.sessionId);if(!p)return;p.connected=true;p.last=Date.now();p.voiceBucket=[];p.radioBucket=[];this.publish();}
 onLeave(c){const p=this.people.get(c.sessionId);if(p?.config.liveryId)liveryRegistry.release(p.config.liveryId);this.people.delete(c.sessionId);this.publish();}
 onDispose(){for(const p of this.people.values())if(p.config.liveryId)liveryRegistry.release(p.config.liveryId);this.people.clear();if(activeRoom===this)activeRoom=null;}
}
