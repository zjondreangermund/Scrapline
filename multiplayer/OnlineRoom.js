import {liveRaces} from './spectatorRegistry.js';
import {Room,matchMaker} from '@colyseus/core';
import {randomUUID} from 'node:crypto';
import {selection} from './RaceSimulation.js';
// Send only normalized cosmetics, not private engine or tuning setup.
function meetDisplay(s){const {car,paint,wheelDark,rimStyle,bonnetStyle,interiorStyle,modular,fourLights}=s;return {car,paint,wheelDark,rimStyle,bonnetStyle,interiorStyle,modular,fourLights};}
export class OnlineRoom extends Room{
 maxClients=128;maxMessagesPerSecond=8;patchRate=null;
 onCreate(){this.people=new Map();this.pending=new Map();this.lastChallenge=new Map();this.onMessage('profile',(c,m)=>{const p=this.people.get(c.sessionId);if(!p||Date.now()-(p.updatedAt||0)<500)return;p.updatedAt=Date.now();let s;try{s=selection(m||{});}catch{return;}Object.assign(p,{name:s.name,car:s.car,busy:!!m?.busy,meet:m?.meet===true,display:meetDisplay(s)});if(p.busy)this.cancelFor(c.sessionId);this.publish();});this.onMessage('sync',()=>{this.publish();this.publishRaces(true);});this.clock.setInterval(()=>this.publishRaces(),1000);this.onMessage('challenge',(c,m)=>this.challenge(c,m));this.onMessage('answer',(c,m)=>this.answer(c,m));this.clock.setInterval(()=>{for(const [id,q] of this.pending)if(q.expires<Date.now())this.cancel(id,'Challenge expired.');},1000);}
 onAuth(c,m){selection(m);return true;}
 onJoin(c,m){c.send('races',liveRaces());const s=selection(m);this.people.set(c.sessionId,{id:c.sessionId,name:s.name,car:s.car,busy:!!m.busy,meet:m.meet===true,display:meetDisplay(s)});this.publish();}
 publishRaces(force=false){const races=liveRaces(),key=JSON.stringify(races);if(force||key!==this.lastRaces){this.lastRaces=key;this.broadcast('races',races);}}
 publish(){this.broadcast('players',[...this.people.values()].map(({updatedAt,...p})=>p));}
 tell(id,type,m){this.clients.find(c=>c.sessionId===id)?.send(type,m);}
 cancel(id,message){const q=this.pending.get(id);if(!q)return;this.pending.delete(id);for(const who of [q.from,q.to])this.tell(who,'notice',message);}
 cancelFor(who){for(const [id,q] of this.pending)if(q.from===who||q.to===who)this.cancel(id,'Challenge cancelled.');}
 challenge(c,m){const from=this.people.get(c.sessionId),to=this.people.get(m?.to),now=Date.now();if(!from||!to||from===to||from.busy||to.busy)return c.send('notice','That racer is unavailable.');if(now-(this.lastChallenge.get(from.id)||0)<5000)return c.send('notice','Wait a few seconds before challenging again.');if([...this.pending.values()].some(q=>[q.from,q.to].some(id=>id===from.id||id===to.id)))return c.send('notice','A challenge is already pending.');this.lastChallenge.set(from.id,now);const q={id:randomUUID(),from:from.id,to:to.id,expires:now+30000,distance:m?.distance===800?800:402.336};this.pending.set(q.id,q);this.tell(to.id,'challenge',{id:q.id,name:from.name,car:from.car,distance:q.distance});c.send('notice','Challenge sent. Waiting for a reply…');}
 async answer(c,m){const q=this.pending.get(m?.id);if(!q||q.to!==c.sessionId)return;if(q.expires<Date.now())return this.cancel(q.id,'Challenge expired.');if(m.accept!==true)return this.cancel(q.id,'Challenge rejected.');this.pending.delete(q.id);const a=this.people.get(q.from),b=this.people.get(q.to);if(!a||!b||a.busy||b.busy)return; a.busy=b.busy=true;this.publish();try{const tokens=[randomUUID(),randomUUID()];const room=await matchMaker.createRoom('friend',{distance:q.distance,inviteTokens:tokens,allowSpectators:true});for(const [i,p] of [a,b].entries())this.tell(p.id,'accepted',{code:room.roomId,inviteToken:tokens[i]});}catch{a.busy=b.busy=false;this.publish();for(const p of [a,b])this.tell(p.id,'notice','Could not create race. Try again.');}}
 onLeave(c){this.cancelFor(c.sessionId);this.people.delete(c.sessionId);this.lastChallenge.delete(c.sessionId);this.publish();}
}
