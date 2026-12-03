import {ServerError} from '@colyseus/core';
import {FriendRoom} from './FriendRoom.js';
import {chooseRival,rivalBuild,rivalDriving} from '../web/aiRivals.js';
export function rankingRoomClasses(service){
 class RankingFriendRoom extends FriendRoom{
  async onCreate(options){this.rankingOwners=new Map();this.rankingRounds=new Set();this.rankingStatus=null;await super.onCreate(options);}
  async onAuth(client,options,context){super.onAuth(client,options);const owner=await service.identity(context?.headers);if(this.solo&&!owner)throw new ServerError(401,'Open your online garage before starting a ranked run.');if(owner){owner.thumbnail=service.thumbnails.get(owner.id+'|'+options.car)||null;this.rankingOwners.set(client.sessionId,owner);}return true;}
  snapshot(){const s=super.snapshot();if(this.solo){s.mode='ranked-quick';s.prize=null;}if(s.phase==='complete'&&s.reason==='Server-verified finish'&&service.store&&this.rankingOwners.size&&!this.rankingRounds.has(s.race)&&this.age>=(this.rankingRetryAt||0)){this.rankingRounds.add(s.race);this.rankingStatus='Saving verified record…';const jobs=s.players.filter(p=>this.rankingOwners.has(p.id)&&!p.dnf&&p.stats?.finished).map(player=>service.store.record({owner:this.rankingOwners.get(player.id),player,snapshot:s,instance:this.rewardInstance}));Promise.all(jobs).then(results=>{this.rankingStatus=!jobs.length?'No completed player run to rank':results.some(Boolean)?'Verified rankings updated':'Verified run checked · previous best kept';this.sendState();}).catch(e=>{this.rankingRounds.delete(s.race);this.rankingRetryAt=this.age+5;this.rankingStatus='Retrying ranking save…';console.warn('Ranking persistence failed',e.message);});}s.rankingStatus=this.rankingStatus;s.rankedSolo=!!this.solo;return s;}
 }
 class RankedQuickRoom extends RankingFriendRoom{
  async onCreate(options={}){this.solo=true;await super.onCreate({...options,allowSpectators:false});this.maxClients=1;this.rival=chooseRival(options.rivalId);this.rivalBuild=rivalBuild(this.rival);this.aiId='crank-ai';const step=this.sim.step.bind(this.sim);this.sim.step=dt=>{this.driveRival();step(dt);};}
  onJoin(client,options){super.onJoin(client,options);const r=this.rival,b=this.rivalBuild;this.sim.add(this.aiId,{car:r.car,name:r.name,paint:r.paint,gearbox:b.gearbox,engineMods:b.mods,tuning:b.tuning});this.drive=rivalDriving(r,b.profile);this.sim.ready(this.aiId);this.sendState();}
  driveRival(){const ai=this.sim.player(this.aiId);if(!ai)return;ai.lastInput=this.sim.time;ai.restoring=false;ai.connected=true;if(this.sim.paused)this.sim.updatePause();if(this.sim.phase==='waiting'){if(!ai.ready){this.drive=rivalDriving(this.rival,this.rivalBuild.profile);this.sim.ready(this.aiId);}ai.lastInput=this.sim.time;return;}if(!['countdown','running'].includes(this.sim.phase))return;const v=ai.vehicle,shift=this.sim.phase==='running'&&(!v.started?this.sim.elapsed>=this.drive.delay:v.rpm>=this.drive.shiftRpm&&v.shiftBlend<=0);this.sim.input(this.aiId,{seq:ai.seq+1,throttle:this.sim.phase==='countdown'?this.drive.stageThrottle:1,shift});}
 }
 return {RankingFriendRoom,RankedQuickRoom};
}
