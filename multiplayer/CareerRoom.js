import {ServerError} from '@colyseus/core';
import {FriendRoom} from './FriendRoom.js';
import {cookieToken} from './garageSaves.js';
import {settleCareer} from './careerEconomy.js';
import {CAREER_EVENTS} from '../web/careerCatalog.js';
import {rivalById,rivalBuild,rivalDriving} from '../web/aiRivals.js';
import {serviceCondition} from '../web/workshopService.js';

// Reuses the production race transport and 120 Hz physics. Only controls travel
// from the player; ownership, starting condition, rival and payout stay server-side.
export function careerRoomClass({store,allowed,rooms}){
 return class CareerRoom extends FriendRoom{
  async onCreate(options={}){
   await super.onCreate({...options,allowSpectators:false});this.maxClients=1;this.aiId='career-ai';
   this.settlementStatus='Racing';const step=this.sim.step.bind(this.sim);
   this.sim.step=dt=>{this.driveRival();step(dt);};
   this.sim.warmup=()=>false; // Every paid event needs a new server-owned entry.
   const ready=this.sim.ready.bind(this.sim);this.sim.ready=id=>{if(this.sim.phase!=='complete')ready(id);};
   const start=this.sim.start.bind(this.sim);this.sim.start=()=>{start();this.applyCondition(false);};
  }
  async onAuth(client,options,context){
   const raw=typeof context?.headers?.get==='function'?context.headers.get('cookie'):context?.headers?.cookie;
   const req={headers:{cookie:raw||''}};if(!allowed(req))throw new ServerError(403,'Career is in private testing.');
   const token=cookieToken(req);if(!token)throw new ServerError(401,'Open your online garage first.');
   if(typeof options.run!=='string')throw new ServerError(400,'Choose a career event first.');
   const result=await store.mutateCareer(token,c=>{
    const run=c.active;if(!run||run.id!==options.run||run.room)throw new ServerError(409,'This event is already running or has expired.');
    return {status:200,career:{...c,revision:c.revision+1,active:{...run,room:this.roomId}}};
   });
   if(result.status!==200)throw new ServerError(401,'Garage session expired.');
   this.token=token;this.run=result.career.active;this.ownerId=client.sessionId;this.event=CAREER_EVENTS.find(e=>e.id===this.run.event);
   this.rival=rivalById(this.run.rival);this.rivalBuild=rivalBuild(this.rival);this.sim.distance=this.run.distance;
   rooms.set(this.roomId,this);return true;
  }
  onJoin(client,options){
   const run=this.run,b=run.build;
   super.onJoin(client,{car:run.car,name:options.name||'Racer',paint:'#d6d5cf',engineMods:b.mods,gearbox:b.gearbox,tuning:b.tuning});
   const rival=this.rival,rb=this.rivalBuild;
   this.sim.add(this.aiId,{car:rival.car,name:rival.name,paint:rival.paint,engineMods:rb.mods,gearbox:rb.gearbox,tuning:rb.tuning});
   this.drive=rivalDriving(rival,rb.profile);this.applyCondition(true);this.sim.ready(this.aiId);this.sendState();
  }
  applyCondition(initial){
   const p=this.sim.player(this.ownerId);if(!p||!this.run)return;
   const condition=serviceCondition(this.run.build.service,this.run.build.mods,this.run.car);
   if(initial)Object.assign(p.vehicle,condition);
   else for(const k of ['serviceCooling','serviceTurbocharged','serviceClutch','serviceGearbox','serviceTyres'])p.vehicle[k]=condition[k];
   p.vehicle.gripSeed=this.run.seed;
  }
  driveRival(){
   const ai=this.sim.player(this.aiId);if(!ai)return;
   ai.lastInput=this.sim.time;ai.connected=true;ai.restoring=false;
   if(this.sim.phase==='waiting'){if(!ai.ready)this.sim.ready(this.aiId);return;}
   if(!['countdown','running'].includes(this.sim.phase))return;
   const v=ai.vehicle,shift=this.sim.phase==='running'&&(!v.started?this.sim.elapsed>=this.drive.delay:v.rpm>=this.drive.shiftRpm&&v.shiftBlend<=0);
   this.sim.input(this.aiId,{seq:ai.seq+1,throttle:this.sim.phase==='countdown'?this.drive.stageThrottle:1,shift});
  }
  snapshot(){
   const s=super.snapshot();s.prize=null;s.mode='career';s.rankedSolo=true;
   for(const p of s.players){const actual=this.sim.player(p.id)?.vehicle;for(const key of ['serviceCooling','serviceTurbocharged','serviceClutch','serviceGearbox','serviceTyres'])if(actual?.[key]!==undefined)p.vehicle[key]=actual[key];}
   if(this.run){
    if(s.phase==='complete'&&!this.finalState){this.finalState=s;this.saveResult();}
    s.career={id:this.run.id,event:this.event.id,name:this.event.name,region:this.event.region,status:this.settlementStatus,receipt:this.receipt||null};
   }
   return s;
  }
  async saveResult(){
   if(!this.finalState||this.saving||this.receipt)return;this.saving=true;this.settlementStatus='Saving career result…';
   try{
    const s=this.finalState,p=this.sim.player(this.ownerId),other=s.players.find(v=>v.id===this.aiId),own=s.players.find(v=>v.id===this.ownerId);
    const result={won:s.reason==='Server-verified finish'&&s.winner===this.ownerId&&own?.finish!=null&&!own.dnf,own:own?.finish??null,opponent:other?.finish??null,vehicle:p?.vehicle||{started:false}};
    const saved=await store.mutateCareer(this.token,c=>({status:200,career:settleCareer(c,this.run.id,result)}));
    if(saved.status!==200)throw Error('Garage session expired.');
    this.receipt=saved.career.results.find(r=>r.id===this.run.id);this.settlementStatus='Career saved';rooms.delete(this.roomId);
   }catch(e){this.settlementStatus='Career save pending · reconnect to retry';console.warn('Career settlement pending',e.message);this.retryTimer=setTimeout(()=>this.saveResult(),2000);this.retryTimer.unref?.();}
   finally{this.saving=false;if(this.clients.length)this.sendState();}
  }
  onLeave(client){super.onLeave(client);if(!this.finalState)this.finalState=this.sim.snapshot(this.roomId);this.saveResult();}
  onDispose(){
   super.onDispose();if(this.run&&!this.finalState)this.finalState=this.sim.snapshot(this.roomId);
   if(this.run)this.saveResult();else rooms.delete(this.roomId);
  }
 };
}
