import {RacePlaybackClock} from './racePlaybackClock.js';
import {OpponentBuffer} from './networkMotion.js';
import {FinishReplay} from './finishReplay.js';
import {newVehicle,raceDistance} from './racePhysics.js';
import {vehicleProfile} from './vehicles.js';
import {drivingAudioProfile} from './drivingAudio.js';
import {trimOpponentInterior} from './racePerformance.js';
import {renderTimeSlip} from './raceStats.js';
const $=id=>document.getElementById(id);

export class SpectatorRaces{
 constructor(friends){
  this.friends=friends;this.race=friends.race;this.assets=[];this.generation=0;this.active=false;this.preparing=false;this.connecting=false;this.follow=0;
  for(const i of [0,1])$('spectator-follow-'+i)?.addEventListener('click',()=>this.followCar(i));
  const original=this.race.frameCamera?.bind(this.race);
  if(original)this.race.frameCamera=(dt,teleport=false)=>{
   if(!this.active||this.follow!==1)return original(dt,teleport);
   const r=this.race,p=r.player,a=r.aiCar,v=r.playerVehicle;
   try{r.player=a;r.aiCar=p;r.playerVehicle=r.aiVehicle;return original(dt,teleport);}finally{r.player=p;r.aiCar=a;r.playerVehicle=v;}
  };
 }
 get busy(){return !!this.room||this.active||this.preparing||this.connecting;}
 async watch(id){
  const f=this.friends;if(f.active||f.session.room||f.connecting){f.status('Leave your race before spectating.');return;}
  this.race.audio.unlock?.();
  await this.stop();this.connecting=true;this.friends.online?.update();const generation=++this.generation;f.status('Joining live race…');
  try{
   const room=await f.session.client.joinOrCreate('spectator',{watchId:id});
   if(generation!==this.generation){await room.leave();return;}
   this.room=room;room.reconnection.maxRetries=0;
   room.onMessage('snapshot',s=>{if(this.room===room)this.receive(s);});
   room.onMessage('closed',()=>{if(this.room===room){this.stop();f.race.notice?.('This race has closed.');}});
   room.onLeave(()=>{if(this.room===room){this.stop();f.race.notice?.('Spectator connection closed.');}});
   room.onError(()=>f.status('Could not watch this race. Try another.'));room.send('sync');
  }catch(error){if(generation===this.generation){await this.stop();f.status(error.message||'That race is no longer available.');}}
  finally{if(generation===this.generation)this.connecting=false;}
 }
 receive(s){
  if(!Array.isArray(s.players)||s.players.length!==2)return;
  const reset=s.race!==this.latest?.race||(s.phase==='waiting'&&this.latest?.phase==='complete');
  this.latest=s;this.receivedAt=performance.now();
  if(reset||!this.buffers)this.resetMotion(s);
  const now=performance.now()/1000;this.clock.push(s,now);s.players.forEach((p,i)=>this.buffers[i].push(p,s,now));
  if(!this.active&&!this.preparing)this.prepare(s);
 }
 resetMotion(s){
  this.clock=new RacePlaybackClock(raceDistance(s.distance));this.buffers=[0,1].map(()=>{const b=new OpponentBuffer(s.distance);b.synchronized=true;b.playbackClock=this.clock;return b;});
  this.poses=[newVehicle(),newVehicle()];this.ended=false;this.replaying=false;
  this.race.finishReplay=new FinishReplay(raceDistance(s.distance));this.race.clearReplayPresentation?.();this.race.ui.result.hidden=true;if(this.active)$('spectator-hud').hidden=false;
 }
 async prepare(s){
  this.preparing=true;const generation=this.generation,f=this.friends,r=this.race;
  try{
   const cars=await Promise.all(s.players.map(async p=>{const car=await f.loadCar(p.config);if(generation!==this.generation){f.disposeCar(car);throw Error('Watch cancelled');}this.assets.push(car);return car;}));
   if(generation!==this.generation)return;
   r.networkDistance=s.distance;r.networkOpponentProfile=drivingAudioProfile(vehicleProfile(s.players[1].config.car,s.players[1].config.engineMods,s.players[1].config.gearbox));
   this.garageCar=r.getCar();this.garageCar.visible=false;
   const getCar=r.getCar;try{r.getCar=()=>cars[0];this.hasScene=true;f.original.enter();}finally{r.getCar=getCar;}
   const discarded=r.aiCar;discarded.removeFromParent();this.disposeCloneExtras(discarded);
   r.aiCar=r.cloneCar(cars[1],2.85);trimOpponentInterior(r.aiCar);r.aiWheels=r.findWheels(r.aiCar);
   const profile=r.profile;r.profile=vehicleProfile(s.players[1].config.car,s.players[1].config.engineMods,s.players[1].config.gearbox);r.aiDrivenWheels=r.drivenWheels(r.aiWheels);r.profile=profile;
   this.active=true;this.follow=0;r.networkReplay=true;r.throttle=false;r.throttleValue=0;r.ui.auto.disabled=true;
   document.body.classList.add('spectating');$('spectator-hud').hidden=false;$('friend-panel').hidden=true;$('friend-network').hidden=false;
   this.previousBack=$('back-garage').textContent;$('back-garage').textContent='‹ LEAVE RACE';$('reset-race').hidden=true;$('reset-race').disabled=true;
   for(const i of [0,1]){$('spectator-name-'+i).textContent=s.players[i].config.name;$('spectator-follow-'+i).setAttribute('aria-pressed',String(i===0));}
  }catch(error){if(generation===this.generation){await this.stop();f.status('Could not load live race: '+error.message);}}
  finally{if(generation===this.generation)this.preparing=false;}
 }
 followCar(i){if(!this.active)return;this.follow=i;for(const n of [0,1])$('spectator-follow-'+n).setAttribute('aria-pressed',String(n===i));this.race.cameraAnchor=null;this.race.frameCamera?.(0,true);}
 tick(dt){
  const s=this.latest,r=this.race;if(!this.active||!s)return;
  if(this.replaying){if(r.advanceFinishReplay?.(dt)){if(r.replayWinnerShown){const winner=s.players.find(p=>p.id===s.winner);$('finish-replay-winner').textContent=winner?winner.config.name+' WINS':'DRAW';}return;}this.replaying=false;this.showResult(s);return;}
  if(this.ended)return;
  const now=performance.now()/1000;s.players.forEach((p,i)=>{this.buffers[i].sample(now,this.poses[i]);this.poses[i].throttle=p.throttle;});
  r.playerVehicle=this.poses[0];r.aiVehicle=this.poses[1];r.throttle=s.players[0].throttle>0;r.throttleValue=s.players[0].throttle;
  r.finishTime=s.players[0].finish||0;r.aiFinishTime=s.players[1].finish||0;r.networkPaused=!!s.paused;r.networkReplay=true;
  const age=Math.min(.15,Math.max(0,(performance.now()-this.receivedAt)/1000));
  r.elapsed=s.elapsed+(s.phase==='running'&&!s.paused?age:0);r.countdown=Math.max(0,s.countdown-(s.phase==='countdown'&&!s.paused?age:0));r.phase=s.phase==='waiting'?'warmup':s.phase==='countdown'?'countdown':'running';
  r.present(Math.min(.05,dt));r.ui.shift.disabled=true;r.ui.throttle.disabled=true;
  if(!this.nextHud||performance.now()>=this.nextHud){
   this.nextHud=performance.now()+200;
   $('friend-network').textContent='SPECTATING · '+(s.paused?'RACE PAUSED':s.phase==='waiting'?'WARMUP':s.phase==='countdown'?'STARTING':s.phase==='complete'?'FINISHED':'LIVE')+' · '+s.viewers+' WATCHING';
   for(const i of [0,1])$('spectator-stats-'+i).textContent=vehicleProfile(s.players[i].config.car).name+' · '+Math.round(this.poses[i].speed*3.6)+' km/h · G'+this.poses[i].gear;
  }
  if(s.phase==='complete'){
   r.audio.stop();r.rivalAudio?.stop();
   if(s.reason==='Server-verified finish'&&s.replay?.length>1&&r.advanceFinishReplay){r.finishReplay.frames=s.replay.map(frame=>({t:frame.t,p:frame.vehicles[s.players[0].id],a:frame.vehicles[s.players[1].id]}));if(r.finishReplay.start()){this.replaying=true;r.phase='replay';r.startReplayPresentation?.(s.winner===s.players[0].id?'p':s.winner?'a':'draw');return;}}
   this.showResult(s);
  }
 }
 showResult(s){
  const r=this.race;this.ended=true;$('spectator-hud').hidden=true;r.clearReplayPresentation?.();r.phase='complete';r.ui.result.hidden=false;
  const winner=s.players.find(p=>p.id===s.winner);r.ui.result.querySelector('[data-result-title]').textContent=winner?winner.config.name+' WINS':s.reason==='No finish'?'RACE ENDED':'DRAW';
  r.ui.result.querySelector('[data-result-player]').textContent=s.players[0].finish==null?'DNF':s.players[0].finish.toFixed(3)+'s';r.ui.result.querySelector('[data-result-ai]').textContent=s.players[1].finish==null?'DNF':s.players[1].finish.toFixed(3)+'s';
  for(const el of document.querySelectorAll('[data-player-car]'))el.textContent=s.players[0].config.name;
  for(const el of document.querySelectorAll('[data-opponent-name]'))el.textContent=s.players[1].config.name;
  renderTimeSlip($('race-time-slip'),s.players[0].stats,s.players[1].stats,s.players.map(p=>p.config.name));
 }
 disposeCloneExtras(clone){
  const geometries=new Set(),materials=new Set();for(const car of this.assets)car.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});
  const extraGeometry=new Set(),extraMaterial=new Set();clone?.traverse(o=>{if(o.isMesh){if(!geometries.has(o.geometry))extraGeometry.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(!materials.has(m))extraMaterial.add(m);}});
  extraGeometry.forEach(g=>g.dispose());extraMaterial.forEach(m=>m.dispose());
 }
 async stop(){
  ++this.generation;const room=this.room;this.room=null;this.active=false;this.preparing=false;this.connecting=false;this.replaying=false;this.latest=null;this.buffers=null;this.nextHud=0;
  const r=this.race;document.body.classList.remove('spectating');$('spectator-hud').hidden=true;
  if(this.hasScene){this.hasScene=false;this.friends.original.exit();for(const car of [r.player,r.aiCar]){this.disposeCloneExtras(car);car?.removeFromParent();}r.player=r.aiCar=null;}
  if(this.garageCar){this.garageCar.visible=true;this.garageCar=null;}
  for(const car of this.assets.splice(0))this.friends.disposeCar(car);
  r.networkDistance=null;r.networkOpponentProfile=null;r.networkPaused=false;r.networkReplay=false;r.ui.throttle.disabled=false;r.ui.shift.disabled=false;
  $('reset-race').hidden=false;$('reset-race').disabled=false;if(this.previousBack)$('back-garage').textContent=this.previousBack;
  $('friend-network').hidden=true;for(const el of document.querySelectorAll('[data-opponent-name]'))el.textContent='AI CHALLENGER';
  this.friends.online?.update();if(room)try{await room.leave();}catch{}
 }
}
