import {Room,ServerError} from '@colyseus/core';
import {MAX_SPECTATORS,watchedRace,claimSpectatorRoom,releaseSpectatorRoom,spectatorSnapshot} from './spectatorRegistry.js';
export class SpectatorRoom extends Room{
 maxClients=MAX_SPECTATORS;maxMessagesPerSecond=8;patchRate=null;
 onCreate(options){
  this.watchId=options.watchId;this.race=watchedRace(this.watchId);this.syncTimes=new Map();
  if(!this.race||!claimSpectatorRoom(this.race,this,s=>{if(s)this.broadcast('snapshot',s);else{this.broadcast('closed','This race has closed.');this.disconnect();}}))throw new ServerError(409,'This race is unavailable or its spectator area is full.');
  // There are deliberately no handlers for input, ready, warmup or resume.
  this.onMessage('sync',client=>{const now=Date.now();if(now-(this.syncTimes.get(client.sessionId)||0)<250)return;this.syncTimes.set(client.sessionId,now);client.send('snapshot',spectatorSnapshot(this.race));});
  this.onMessage('*',()=>{});
 }
 onAuth(client,options){const row=watchedRace(options.watchId);if(row!==this.race||row.friend.sim.players.length!==2||row.friend.sim.phase==='complete')throw new ServerError(404,'That race has ended. Choose another live race.');return true;}
 onJoin(client){this.race.viewers.add(client.sessionId);client.send('snapshot',spectatorSnapshot(this.race));}
 onLeave(client){this.race.viewers.delete(client.sessionId);this.syncTimes.delete(client.sessionId);}
 onDispose(){if(this.race)releaseSpectatorRoom(this.race,this);}
}
