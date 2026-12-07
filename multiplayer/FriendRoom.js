import {validVoicePacket,VOICE_PACKETS_PER_SECOND} from '../web/raceVoiceProtocol.js';
import {chatText} from '../web/opponentChatProtocol.js';
import {registerRace,publishSpectators,unregisterRace} from './spectatorRegistry.js';
import {liveryRegistry} from './liveries.js';
import {Room,ServerError} from '@colyseus/core';
import {createMultiplayerPrize} from '../web/multiplayerRewards.js';
import {randomInt,randomUUID} from 'node:crypto';
import {RaceSimulation,selection} from './RaceSimulation.js';
const codes=new Set();
export class FriendRoom extends Room{
 maxClients=2;maxMessagesPerSecond=100;autoDispose=true;patchRate=null;
 async onCreate(options={}){
  if(codes.size>=Number(process.env.MAX_FRIEND_ROOMS||64))throw new ServerError(503,'Friend races are busy. Try again shortly.');
  let code;do{code=String(randomInt(100000,1000000));}while(codes.has(code));codes.add(code);this.roomId=code;this.rewardInstance=randomUUID();
  await this.setPrivate(true);this.inviteTokens=options.inviteTokens;if(this.inviteTokens){this.autoDispose=false;this.clock.setTimeout(()=>{if(!this.clients.length)this.disconnect();},45000);}this.createdAt=performance.now();this.lastTick=this.createdAt;this.sim=new RaceSimulation(options.distance);this.allowSpectators=options.allowSpectators===true;this.watchId=registerRace(this);this.lastSpectatorBroadcast=-Infinity;this.buckets=new Map();this.clockProbes=new Map();this.liveryPins=[];this.age=0;this.completedAt=null;this.lastBroadcast=0;this.nextBroadcast=0;
  this.chatHistory=[];this.chatSequence=0;this.voiceEnabled=new Set();this.voiceSubscribed=new Set();this.voiceEpoch=0;
  this.onMessage('voiceSync',client=>{if(this.allow(client,'voiceSync',2)){this.voiceSubscribed.add(client.sessionId);client.send('voiceStatus',this.voiceState());}});
  this.onMessage('voiceToggle',(client,m)=>{if(!m||typeof m.enabled!=='boolean'||!Number.isSafeInteger(m.token)||m.token<0||Object.keys(m).some(k=>!['enabled','token'].includes(k)))return;this.voiceSubscribed.add(client.sessionId);const enabled=m.enabled&&this.voiceAvailable()&&this.allow(client,'voiceToggle',3);if(enabled)this.voiceEnabled.add(client.sessionId);else this.voiceEnabled.delete(client.sessionId);this.voiceEpoch++;this.sendVoiceState(client.sessionId,m.token);});
  this.onMessage('voiceFrame',(client,data)=>{if(!this.voiceAvailable()||!this.voiceEnabled.has(client.sessionId)||!validVoicePacket(data)||!this.allow(client,'voiceFrame',VOICE_PACKETS_PER_SECOND))return;const peer=this.clients.find(c=>c.sessionId!==client.sessionId);if(!peer||!this.voiceEnabled.has(peer.sessionId)||Number(peer.ref?.bufferedAmount||0)>4096)return;peer.send('voiceFrame',{from:client.sessionId,epoch:this.voiceEpoch,data});});
  this.onMessage('chat',(client,m)=>{if(!this.allow(client,'chat',3)||!m||Object.keys(m).some(k=>k!=='text'))return;const text=chatText(m.text),player=this.sim.player(client.sessionId);if(!text||!player||this.sim.players.length!==2||!this.sim.players.every(p=>p.connected))return;const entry={id:this.rewardInstance+':chat:'+(++this.chatSequence),sender:client.sessionId,name:player.config.name,text,at:Date.now()};this.chatHistory.push(entry);if(this.chatHistory.length>40)this.chatHistory.shift();this.broadcast('chat',entry);});
  this.onMessage('chatSync',client=>{if(this.allow(client,'chatSync',2))client.send('chatHistory',this.chatHistory);});
  this.onMessage('input',(client,m)=>{if(this.allow(client,'input',60))this.sim.input(client.sessionId,m);});
  this.onMessage('warmup',client=>{if(this.allow(client,'control',4)){this.sim.warmup(client.sessionId);this.sendState();}});
  this.onMessage('ready',client=>{if(this.allow(client,'control',4)){this.sim.ready(client.sessionId);this.sendState();}});
  this.onMessage('resume',client=>{if(this.allow(client,'control',4)){this.sim.resume(client.sessionId);this.sendState();}});
  this.onMessage('sync',client=>{if(this.allow(client,'control',4))client.send('snapshot',this.snapshot());});
  this.onMessage('ping',(client,m)=>{
   if(!this.allow(client,'clock',4))return;
   if(Number.isFinite(m)){client.send('pong',m);return;}
   if(!m||m.version!==2||!Number.isFinite(m.sent))return;
   const token=String(randomInt(1,2147483647));this.clockProbes.set(client.sessionId,{token,sent:performance.now()});
   client.send('pong',{sent:m.sent,serverTime:this.sim.time,token});
  });
  this.onMessage('clockAck',(client,m)=>{
   if(!this.allow(client,'clock',4))return;const probe=this.clockProbes.get(client.sessionId);
   if(!probe||m!==probe.token)return;this.clockProbes.delete(client.sessionId);
   this.sim.setInputLatency(client.sessionId,(performance.now()-probe.sent)/1000);
  });
  this.onMessage('*',()=>{});
  this.setSimulationInterval(()=>{
   const now=performance.now(),dt=Math.min((now-this.lastTick)/1000,.25);this.lastTick=now;this.age=(now-this.createdAt)/1000;
   this.accumulator=(this.accumulator||0)+dt;
   while(this.accumulator>=1/120){this.sim.step(1/120);this.accumulator-=1/120;}
   if(['countdown','running'].includes(this.sim.phase))for(const p of this.sim.players)if(p.connected&&!p.restoring&&this.sim.time-p.lastInput>2){p.restoring=true;p.restoreAt=this.age;p.throttle=0;this.sim.updatePause();}
   for(const event of this.sim.events.splice(0))this.broadcast('event',event);
   const active=['countdown','running'].includes(this.sim.phase)&&!this.sim.paused;
   const warming=this.sim.phase==='waiting'&&this.sim.players.some(p=>p.throttle>0||p.burnout);const interval=active?.05:warming?.1:1;if(this.broadcastInterval!==interval){this.broadcastInterval=interval;this.nextBroadcast=this.age;}if(this.age>=this.nextBroadcast){this.sendState();this.nextBroadcast=this.age+interval-(this.age%interval);}
   if(this.sim.phase==='complete')this.completedAt??=this.age;else this.completedAt=null;
   if(this.age>300&&this.sim.phase==='waiting'||this.completedAt!=null&&this.age-this.completedAt>120)this.disconnect();
   for(const p of this.sim.players)if(p.restoring&&p.connected&&this.age-(p.restoreAt??this.age)>30)this.sim.leave(p.id);
  },1000/60);
  // Clear the framework clock-only patch interval now that simulation owns it.
  this.patchRate=null;
 }
 onAuth(client,options){if(this.inviteTokens&&!this.inviteTokens.includes(options.inviteToken))throw new ServerError(403,'This challenge is private.');const config=selection(options);if(config.liveryId&&!liveryRegistry.get(config.liveryId))throw new ServerError(400,'Livery expired. Reconnect from the garage to share it again.');if(this.sim.players.length&&options.code!==this.roomId)throw new ServerError(403,'Room code is required.');return true;}
 onJoin(client,options){this.voiceEnabled.delete(client.sessionId);this.autoDispose=true;this.sim.add(client.sessionId,options);const id=this.sim.player(client.sessionId).config.liveryId;if(id){liveryRegistry.pin(id);this.liveryPins.push(id);}this.sendState();}
 allow(client,type,rate){const key=client.sessionId+type,now=Date.now();let b=this.buckets.get(key);if(!b||now-b.at>1000){b={at:now,n:0};this.buckets.set(key,b);}return ++b.n<=rate;}
 voiceAvailable(){return this.clients.length===2&&this.sim.players.length===2&&!this.sim.paused&&this.sim.players.every(p=>p.connected&&!p.restoring&&this.clients.some(c=>c.sessionId===p.id));}
 voiceState(){const available=this.voiceAvailable();if(!available&&this.voiceEnabled.size){this.voiceEnabled.clear();this.voiceEpoch++;}return {available,enabled:[...this.voiceEnabled],epoch:this.voiceEpoch};}
 sendVoiceState(requester,token){const state=this.voiceState();this.voiceStateKey=JSON.stringify(state);for(const client of this.clients)if(this.voiceSubscribed.has(client.sessionId))client.send('voiceStatus',{...state,...(requester?{requester,token}:{})});}
 snapshot(){const s=this.sim.snapshot(this.roomId);if(this.prize?.race!==s.race||s.phase!=='complete')this.prize=null;this.prize??=createMultiplayerPrize(s,this.rewardInstance);return {...s,prize:this.prize};}
 sendState(){const voice=this.voiceState();if(JSON.stringify(voice)!==this.voiceStateKey)this.sendVoiceState();this.lastBroadcast=this.age;this.broadcast('snapshot',this.snapshot());if(this.age-this.lastSpectatorBroadcast>=.099&&publishSpectators(this))this.lastSpectatorBroadcast=this.age;}
 async onDrop(client){this.voiceSubscribed.delete(client.sessionId);this.voiceEnabled.delete(client.sessionId);this.voiceEpoch++;this.sim.disconnect(client.sessionId);this.sendState();try{await this.allowReconnection(client,30);}catch{/* onLeave determines the forfeit */}}
 onReconnect(client){this.voiceEnabled.delete(client.sessionId);this.voiceEpoch++;this.buckets.delete(client.sessionId+'voiceFrame');this.clockProbes.delete(client.sessionId);this.sim.player(client.sessionId).inputWindow=0;this.buckets.delete(client.sessionId+'control');this.buckets.delete(client.sessionId+'input');this.sim.reconnect(client.sessionId);this.sim.player(client.sessionId).restoreAt=this.age;this.sendState();}
 onLeave(client){this.voiceSubscribed.delete(client.sessionId);this.voiceEnabled.delete(client.sessionId);this.voiceEpoch++;for(const key of ['voiceFrame','voiceToggle','voiceSync'])this.buckets.delete(client.sessionId+key);this.clockProbes.delete(client.sessionId);this.sim.leave(client.sessionId);this.buckets.delete(client.sessionId+'input');this.buckets.delete(client.sessionId+'control');this.sendState();}
 onDispose(){unregisterRace(this.watchId);for(const id of this.liveryPins)liveryRegistry.release(id);codes.delete(this.roomId);liveryRegistry.clean();}
}
