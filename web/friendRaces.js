import {RaceVoice} from './raceVoice.js';
import {OpponentChat} from './opponentChat.js';
import {engineBlown,engineFailureMessage} from './engineFailure.js';
import {multiplayerWinCredits} from './multiplayerRewards.js';
import {SpectatorRaces} from './spectatorRaces.js';
import {localRacePhase} from './serverClock.js';
import {RacePlaybackClock} from './racePlaybackClock.js';
import {OnlineRacers} from './onlineRacers.js';
import {tuningKey,onlineTuning} from './raceTuning.js';
import {renderTimeSlip} from './raceStats.js';
import {enginePower,engineSetup,engineBuildKey} from './engineUpgrades.js';
import {FinishReplay} from './finishReplay.js';
import {PredictedCar,OpponentBuffer,localPresentation} from './networkMotion.js';
import {trimOpponentInterior} from './racePerformance.js';
import {FriendSession} from './friendSession.js';
import {vehicleProfile,canAutoShift} from './vehicles.js';
import {drivingAudioProfile} from './drivingAudio.js';
import {newVehicle,raceDistance,LONG_RACE} from './racePhysics.js';
import {warmupShift} from './staging.js';
const $=id=>document.getElementById(id);
export class FriendRaces{
 constructor(race,{getSelection,getPresence=null,loadCar,disposeCar=()=>{},onPrize=()=>{},onEngineFailure=()=>{},onCareerReturn=()=>{}}){
  Object.assign(this,{race,getSelection,loadCar,disposeCar,onPrize,onEngineFailure,onCareerReturn,assets:[],active:false,preparing:false,prepareFailed:false,restored:false,latest:null,previous:null,receivedAt:0,lastInput:0,lastRace:-1,ended:false,generation:0});
  this.voice=new RaceVoice({doc:document,sendToggle:(on,token)=>this.session?.voice(on,token),sendFrame:data=>this.session?.voiceFrame(data)});
  this.chat=new OpponentChat({doc:document,storage:globalThis.localStorage,send:text=>this.session?.chat(text),onOpen:()=>this.clearPedal()});
  this.session=new FriendSession({Client:globalThis.Colyseus.Client,endpoint:location.origin,storage:sessionStorage,onVoiceStatus:m=>this.voice.serverState(m),onVoiceFrame:m=>this.voice.receive(m),onConnection:(connected,state)=>{if(!connected){if(state?.reconnecting)this.voice?.connectionLost();else this.voice?.close();}},onChat:m=>this.chat.receive(m),onChatHistory:messages=>messages.forEach(m=>this.chat.receive(m,{history:true})),onSnapshot:s=>this.receive(s),onEvent:e=>this.event(e),onStatus:t=>this.status(t),onClosed:()=>{this.leaveAndExit();this.race.notice?.('Friend room closed. Create or join a new one.');}});
  this.original={};for(const key of ['enter','exit','tick','shiftGear','presentRivalAudio'])this.original[key]=race[key].bind(race);
  race.enter=()=>this.spectator?.busy?undefined:this.session.room?this.show():this.original.enter();
  race.exit=()=>{if(this.spectator?.busy){this.spectator.stop();return;}if(this.session.room&&(this.latest?.career||this.online?.meet?.returnAfterRace))return this.leaveAndExit();this.leave();this.original.exit();};
  race.tick=dt=>{if(this.spectator?.busy){if(this.spectator.active)this.spectator.tick(dt);return;}if(this.active)this.tick(dt);else this.original.tick(dt);};
  race.shiftGear=()=>{if(this.spectator?.busy)return;if(this.active){if(['waiting','running'].includes(localRacePhase(this.latest||{},this.session.serverNow()))&&!this.latest.paused&&!this.session.dropped){if(this.latest.phase==='waiting'){const own=this.latest.players.find(p=>p.id===this.session.room?.sessionId);if(own?.ready)return;if(!this.race.warmingBurnout){this.race.warmingBurnout=true;this.sendControl(false,true);return;}const v=this.prediction?.vehicle;if(!v||v.gear>=v.tune.gears.length-1)return;const next={...v};if(!warmupShift(next,this.race.profile.shift))return;this.race.audio.gearChange(v.rpm,next.rpm,this.race.profile.factoryGearbox==='dsg');}const v=this.prediction?.vehicle;if(this.latest.phase!=='waiting'&&v?.started&&v.gear>=v.tune.gears.length-1)return;this.sendControl(true,true);}}else this.original.shiftGear();};
  race.onThrottleInput=()=>{if(this.spectator?.busy){this.clearPedal();return;}if(this.active)this.sendControl();};
  race.presentRivalAudio=()=>{if(!this.active&&!this.spectator?.active)return this.original.presentRivalAudio();const a=race.rivalAudio,p=race.aiVehicle;if(!a||!p)return;a.muted=race.audio.muted;a.pageActive=race.audio.pageActive;a.tyreBuffer=race.audio.tyreBuffer;const separation=Math.abs(race.playerVehicle.distance-p.distance);a.tick(p.rpm,p.throttle||0,!engineBlown(p)&&!race.networkPaused&&(!race.aiFinishTime||p.speed>0),p.speed,separation,race.rivalListenerPosition?.());};
  race.networkWarmupReady=()=>{if(this.spectator?.busy)return true;if(!this.active)return false;this.clearPedal();race.warmingBurnout=false;this.session.ready();return true;};
  $('friend-open').addEventListener('click',()=>this.openMeet());$('friend-close').addEventListener('click',()=>{if(this.spectator?.busy){this.spectator.stop();$('friend-panel').hidden=true;return;}if(!this.session.room)$('friend-panel').hidden=true;else this.leaveAndExit();});
  $('friend-create').addEventListener('click',()=>this.connect('create'));$('friend-join').addEventListener('click',()=>this.connect('join'));
  $('friend-ready').addEventListener('click',()=>{race.audio.unlock();this.session.ready();});$('friend-leave').addEventListener('click',()=>this.leaveAndExit());
  $('friend-copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(this.session.room?.roomId||'');this.status('Room code copied.');}catch{this.status('Share the six-digit code shown above.');}});
  this.spectator=new SpectatorRaces(this);
  this.online=getPresence?new OnlineRacers(this,getPresence):null;
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&this.active){this.clearPedal();this.session.input(0);}else if(this.active)this.session.room?.send('sync');});
 }
 status(text){$('friend-status').textContent=text;if(this.active)$('friend-network').textContent=text;}
 openMeet(){this.show();if(!this.session.room&&!this.connecting&&!this.spectator?.busy){this.online?.meet?.setBusy(this.online.profile().busy);this.online?.meet?.open();}}
 show(){if(this.latest?.career&&this.latest.phase==='complete'){this.leaveAndExit();return;}if(this.session.room&&this.latest?.players?.some(p=>engineBlown(p.vehicle))){this.status('Engine blown. Leave the room, repair the damaged car, then create a new race.');$('friend-panel').hidden=false;this.renderLobby();return;}if(this.session.room&&this.latest?.phase==='complete')this.session.room.send('warmup');if(!this.session.room&&this.race.phase!=='garage')this.original.exit();$('friend-panel').hidden=false;this.renderLobby();}
 clearPedal(){this.race.warmingBurnout=false;this.race.throttle=false;this.race.throttleValue=0;this.race.steerInput=0;this.race.ui.throttle.classList.remove('pressed');}
 async restore(){if(this.restored)return;this.restored=true;try{if(await this.session.restore())this.show();}catch(error){this.status(error.message);}}
 async connect(kind){if(this.session.room||this.connecting||this.spectator?.busy)return;this.connecting=true;$('friend-create').disabled=$('friend-join').disabled=true;this.status('Connecting…');
  try{const config={...await this.getSelection(),name:$('friend-name').value||'Racer',distance:raceDistance($('race-distance-choice')?.value),allowSpectators:$('friend-spectators')?.checked===true};if(kind==='create')await this.session.create(config);else await this.session.join($('friend-code-input').value.trim(),config);this.renderLobby();}catch(error){this.status(error.message||'Could not connect. Try again.');}finally{this.connecting=false;$('friend-create').disabled=$('friend-join').disabled=false;}
 }
 async startCareer(run){if(this.session.room){if(this.latest?.career?.id===run.id)return;throw Error('Leave the current race first.');}if(this.connecting||this.spectator?.busy)throw Error('Finish the current activity first.');this.connecting=true;try{if(run.room){if(!await this.session.restore())throw Error('This event is still reconnecting. Retry shortly or abandon it after the room closes.');}else await this.session.createCareer({run:run.id,name:$('friend-name').value||'Racer'});}finally{this.connecting=false;}}
 async startRanked(){if(this.session.room||this.connecting||this.spectator?.busy)throw Error('Leave the current room before starting a ranked run.');this.connecting=true;try{const config={...await this.getSelection(),name:$('friend-name').value||'Racer',distance:raceDistance($('race-distance-choice')?.value),rivalId:$('quick-rival')?.value||'random'};await this.session.createRanked(config);this.renderLobby();}finally{this.connecting=false;}}
 renderLobby(){const s=this.latest,hasRoom=!!this.session.room;$('friend-setup').hidden=hasRoom;$('friend-room').hidden=!hasRoom;$('friend-code').textContent=this.session.room?.roomId||'------';$('friend-ready').disabled=!this.active||this.preparing||!s||s.players.length!==2||this.session.dropped||s.players.some(p=>!p.connected||engineBlown(p.vehicle));
  $('friend-distance').textContent=(raceDistance(s?.distance)===LONG_RACE?'800 M':'¼ MILE · 402 M')+(s?.rankedSolo?' · RANKED QUICK RACE':' · WIN '+multiplayerWinCredits(raceDistance(s?.distance))+' CR');
  const players=s?.players||[],rosterKey=JSON.stringify(players.map(p=>[p.id,p.config.name,p.config.car,p.connected,p.dnf,p.ready,engineBlown(p.vehicle)]));if(rosterKey!==this.lobbyRosterKey){this.lobbyRosterKey=rosterKey;$('friend-players').replaceChildren();for(const p of players){const line=document.createElement('li');line.textContent=p.config.name+' · '+vehicleProfile(p.config.car,p.config.engineMods,p.config.gearbox).name+' · '+(engineBlown(p.vehicle)?'ENGINE BLOWN':!p.connected?(p.dnf?'left':'reconnecting'):p.ready?'ready':'not ready');$('friend-players').appendChild(line);}}
  $('friend-ready').textContent=s?.phase==='complete'?'READY FOR REMATCH':'READY TO RACE';
 }
 receive(s){const voicePlayers=s.players||[],voiceOwn=this.session.room?.sessionId,voicePeer=voicePlayers.find(p=>p.id!==voiceOwn);this.voice?.setRoom(!s.rankedSolo&&!s.career?this.session.room?.roomId:null,voiceOwn,!s.rankedSolo&&!s.career&&!this.session.dropped&&voicePlayers.length===2&&voicePlayers.every(p=>p.connected),voicePeer?.id);if(s.phase==='complete'&&s.rankingStatus&&s.rankingStatus!==this.lastRankingNotice){this.lastRankingNotice=s.rankingStatus;this.race.notice?.(s.rankingStatus);}this.chat?.setRoom(this.session.room?.roomId,this.session.room?.sessionId,!s.rankedSolo&&!this.session.dropped&&s.players.length===2&&s.players.every(p=>p.connected));const ownFailure=s.players.find(p=>p.id===this.session.room?.sessionId);if(!s.career&&engineBlown(ownFailure?.vehicle)&&this.failureCar!==ownFailure.config.car){this.failureCar=ownFailure.config.car;this.onEngineFailure(ownFailure);}if(s.phase==='waiting'&&this.latest?.phase==='complete'){this.clearPedal();this.ended=false;this.replaying=false;this.race.ui.result.hidden=true;$('friend-panel').hidden=true;}if(s.prize?.playerId===this.session.room?.sessionId&&this.lastPrizeId!==s.prize.id){this.onPrize(s.prize);this.lastPrizeId=s.prize.id;}this.previous=this.latest;this.latest=s;this.receivedAt=performance.now();
  if(s.paused||this.session.dropped){this.clearPedal();this.race.audio.stop();this.race.rivalAudio?.stop();}
  if(s.career?.receipt&&this.ended){const receipt=s.career.receipt,el=$('race-reward');el.hidden=false;el.textContent='+'+receipt.reward+' CR · +'+receipt.xp+' XP'+(receipt.repaid?' · '+receipt.repaid+' CR repaid':'');}
  if(this.active)this.updateMotion(s);
  if(s.players.length===2&&!this.active&&!this.preparing&&!this.prepareFailed)this.prepare(s);
  if(this.active&&!document.hidden&&!this.session.dropped&&s.players.find(p=>p.id===this.session.room?.sessionId)?.restoring)this.session.resume();
  if(!$('friend-panel').hidden)this.renderLobby();
 }
 async prepare(s){this.preparing=true;const version=this.generation;this.status('Preparing both cars…');const id=this.session.room.sessionId,own=s.players.find(p=>p.id===id),other=s.players.find(p=>p.id!==id);if(!own||!other){this.preparing=false;return;}
  try{const load=async config=>{const car=await this.loadCar(config);if(version!==this.generation){this.disposeCar(car);throw Error('Room closed');}this.assets.push(car);return car;};const ownSource=this.race.getCar(),local=!s.career&&!ownSource?.userData.engineRemoved&&(ownSource?.userData.vehicleId||'golf-mk1')===own.config.car&&(ownSource?.userData.liveryId||null)===(own.config.liveryId||null)&&engineBuildKey(ownSource?.userData.engineMods)===engineBuildKey(own.config.engineMods)&&tuningKey(onlineTuning(ownSource?.userData.tuning))===tuningKey(onlineTuning(own.config.tuning))?ownSource:await load(own.config);const remote=await load(other.config);const venue=s.career?await import('./careerVenue.js'):null;if(version!==this.generation)return;
   // Enter through the existing scene/HUD setup, retaining graphics and controls.
   this.race.networkDistance=raceDistance(s.distance);
   this.race.networkOpponentProfile=drivingAudioProfile(vehicleProfile(other.config.car,other.config.engineMods,other.config.gearbox));
   // Use the same server-confirmed build for both physics and offline audio setup.
   Object.assign(local.userData,{vehicleId:own.config.car,engineMods:own.config.engineMods,tuning:own.config.tuning,gearbox:own.config.gearbox});
   const getCar=this.race.getCar;try{this.race.getCar=()=>local;this.original.enter();}finally{this.race.getCar=getCar;}if(ownSource)ownSource.visible=false;
   const discarded=this.race.aiCar;this.race.releaseRaceClone(discarded);
   this.race.aiCar=this.race.cloneCar(remote,2.85);trimOpponentInterior(this.race.aiCar);this.race.engineFailureFX?.[1]?.prepare(this.race.aiCar);this.race.aiWheels=this.race.findWheels(this.race.aiCar);
   const profile=this.race.profile;this.race.profile=vehicleProfile(other.config.car,other.config.engineMods,other.config.gearbox);this.race.aiDrivenWheels=this.race.drivenWheels(this.race.aiWheels);this.race.profile=profile;

   if(venue){venue.enterCareerVenue(this.race,s.career.region);this.careerVenue=venue;}
   this.race.manual=!canAutoShift(profile,own.config.gearbox);this.race.ui.auto.checked=!this.race.manual;this.race.ui.auto.disabled=true;
   this.active=true;this.lastRace=-1;this.ended=false;this.prediction=null;this.updateMotion(this.latest);clearInterval(this.inputTimer);this.inputTimer=setInterval(()=>this.sendControl(),50);$('friend-network').hidden=false;$('reset-race').textContent=s.career?'BACK TO CAREER':'REMATCH';
   for(const el of document.querySelectorAll('[data-opponent-name]'))el.textContent=other.config.name;
   $('friend-panel').hidden=true;this.status(s.career?s.career.name+' · Warm tyres, then tap READY TO RACE.':s.rankedSolo?'Server-verified run · Warm tyres, then tap READY TO RACE.':'Warm tyres, then both racers tap READY TO RACE.');this.session.resume();
  }catch(error){if(version===this.generation){this.prepareFailed=true;this.status('Could not prepare cars: '+error.message+'. Leave and try again.');}}finally{if(version===this.generation){this.preparing=false;this.renderLobby();}}
 }
 updateMotion(s){const id=this.session.room?.sessionId,own=s.players.find(p=>p.id===id),other=s.players.find(p=>p.id!==id);if(!own||!other)return;
  if(!this.prediction||this.motionRace!==s.race){this.motionRace=s.race;this.pendingReconcile=null;this.prediction=new PredictedCar(own.config,s.distance);this.opponent=new OpponentBuffer(s.distance);this.ownMotion=new OpponentBuffer(s.distance);this.opponent.synchronized=this.ownMotion.synchronized=true;this.playbackClock=new RacePlaybackClock(s.distance);this.opponent.playbackClock=this.ownMotion.playbackClock=this.playbackClock;this.ownPose={};this.presentationOffset=0;this.serverReplay=new FinishReplay(raceDistance(s.distance));this.replayServerTime=null;const p=vehicleProfile(other.config.car,other.config.engineMods,other.config.gearbox);this.remoteVehicle=newVehicle(enginePower(p,other.config.engineMods),p.drivetrain,onlineTuning(other.config.tuning),s.distance);this.playedShifts=new Set();this.launchAudioPlayed=false;}
  this.prediction.timestamped=this.session.serverNow()!=null;
  // Packet bursts may arrive together. Reconcile once per rendered frame, while
  // retaining every authoritative snapshot for the shared playback clock.
  if(this.prediction.paused||s.paused||own.restoring||!own.connected||own.finish!=null){this.pendingReconcile=null;this.prediction.reconcile(own,s);}else this.pendingReconcile={own,s};
  const now=performance.now()/1000;
  this.playbackClock.push(s,now);this.opponent.push(other,s,now);this.ownMotion.push(own,s,now);
  // Both replay cars come from one authoritative server tick, never prediction
  // mixed with a delayed opponent. Packet arrival time is not race time.
  if(s.phase==='running'&&!s.paused){
   if(this.replayServerTime!=null)this.serverReplay.record(s.serverTime-this.replayServerTime,own.vehicle,other.vehicle);
   this.replayServerTime=s.serverTime;
  }else this.replayServerTime=null;
 }
 sendControl(shift=false,force=false){const s=this.latest;if(!this.active||!s||!this.session.room||this.session.dropped||document.hidden)return;
  if(s.phase==='complete')return;
  const own=s.players.find(p=>p.id===this.session.room.sessionId),value=own?.finish!=null||s.paused?0:this.race.throttle?this.race.throttleValue:0,now=performance.now(),steer=own?.finish!=null||s.paused?0:0,edge=(value===0)!==(this.sentThrottle===0)||steer!==this.sentSteer;
  const burnout=s.phase==='waiting'&&!!this.race.warmingBurnout&&!own?.ready;
  // The local instrument must respond even when the next network send is throttled.
  if(this.prediction){this.prediction.throttle=own?.ready?0:value;this.prediction.burnout=burnout;}
  // Keep sending held inputs during warm-up; server has a .75s dead-man timeout.
  if(!force&&!edge&&now-this.lastInput<40)return;this.lastInput=now;this.sentThrottle=value;this.sentSteer=steer;this.sentBurnout=burnout;
  const seq=this.session.input(value,shift,steer,burnout);this.prediction?.command(seq,own?.ready?0:value,shift,steer,own?.ready?false:burnout,this.session.lastSentAt);
 }
 predictedShift(e){if(e.type==='launch'){this.launchAudioPlayed=true;this.race.audio.lockLaunchTone?.(e.from,this.prediction.throttle);this.race.showSignal(this.prediction.vehicle.launchKind.toUpperCase()+' LAUNCH',this.prediction.vehicle.launchKind==='perfect'?'go':'spin');return;}if(e.type!=='shift'||this.playedShifts.has(e.gear))return;this.playedShifts.add(e.gear);this.race.audio.gearChange(e.from,e.to,this.race.profile.factoryGearbox==='dsg');}
 tick(dt){const s=this.latest,r=this.race,room=this.session.room;if(!s||!room){r.audio.stop();r.rivalAudio?.stop();return;}const own=s.players.find(p=>p.id===room.sessionId),other=s.players.find(p=>p.id!==room.sessionId);if(!own||!other)return;
  if(s.race!==this.lastRace){this.lastRace=s.race;this.ended=false;this.replaying=false;r.finishReplay=this.serverReplay||new FinishReplay(raceDistance(s.distance));r.ui.result.hidden=true;r.audio.beginStaging();r.rivalAudio?.beginStaging();}
  if(s.phase==='complete'&&this.ended){r.phase='complete';return;}
  if(this.replaying){if(r.advanceFinishReplay?.(dt))return;this.replaying=false;this.showResult(s,own,other,room);return;}
  const paused=s.paused||this.session.dropped,age=Math.min(.15,Math.max(0,(performance.now()-this.receivedAt)/1000));
  if(!this.prediction)this.updateMotion(s);
  if(this.pendingReconcile){const pending=this.pendingReconcile;this.pendingReconcile=null;this.prediction.reconcile(pending.own,pending.s);}
  const serverNow=this.session.serverNow(),localPhase=localRacePhase(s,serverNow);
  const localElapsed=Number.isFinite(serverNow)&&Number.isFinite(s.greenAt)?Math.max(0,serverNow-s.greenAt):s.elapsed+age;
  if(paused)this.clearPedal();else this.prediction.advance(dt,localPhase,localElapsed,e=>this.predictedShift(e),serverNow);
  r.playerVehicle=this.prediction.vehicle;
  // Audio follows the local engine, never the delayed visual playback pose.
  r.networkAudioVehicle={...r.playerVehicle,rpm:this.prediction.rpm()};
  const predictedPose={distance:r.playerVehicle.distance,speed:r.playerVehicle.speed,lateral:r.playerVehicle.lateral,rpm:r.playerVehicle.rpm};
  // Keep input/engine prediction immediate, but display both cars on the same
  // server clock so latency cannot make the losing car appear ahead.
  const now=performance.now()/1000,ownPose=this.ownMotion.sample(now,this.ownPose);
  r.aiVehicle=this.opponent.sample(now,this.remoteVehicle);
  let translation=0,localWeight=0;
  if(localPhase==='running'&&!paused){
   const presentation=localPresentation(this.prediction.distance(),ownPose.distance||0,r.aiVehicle.distance||0,raceDistance(s.distance));
   // Never snap both cars when a prediction correction arrives. Slew the common
   // translation, preserving authoritative lane order and exact finish positions.
   const delta=presentation.offset-(this.presentationOffset||0),h=Math.min(.1,Math.max(0,dt));
   this.presentationOffset=(this.presentationOffset||0)+Math.max(-8*h,Math.min(8*h,delta*(1-Math.exp(-h*8))));
   translation=this.presentationOffset*presentation.weight;localWeight=presentation.weight;
  }
  if(paused||localPhase!=='running')this.presentationOffset=0;
  if(s.phase==='running'||s.phase==='complete')for(const key of ['distance','speed','lateral'])r.playerVehicle[key]=ownPose[key];
  if(localPhase==='running'){r.playerVehicle.distance=(ownPose.distance||0)+translation;r.playerVehicle.speed=(ownPose.speed||0)*(1-localWeight)+predictedPose.speed*localWeight;}
  r.playerVehicle.rpm=this.prediction.rpm();
  r.aiVehicle.distance+=translation;r.aiVehicle.throttle=other.throttle;
  r.finishTime=own.finish||0;r.aiFinishTime=other.finish||0;r.elapsed=localPhase==='running'&&!paused?localElapsed:s.elapsed;r.countdown=Number.isFinite(serverNow)&&Number.isFinite(s.greenAt)&&!paused?Math.max(0,s.greenAt-serverNow):Math.max(0,s.countdown-(s.phase==='countdown'&&!paused?age:0));r.networkPaused=paused;r.phase=localPhase==='waiting'?'warmup':localPhase==='countdown'?'countdown':'running';
  r.networkReplay=true;r.present(Math.min(dt,.05));
  Object.assign(r.playerVehicle,predictedPose);
  const waiting=s.phase==='waiting';
  if(waiting){const ready=document.getElementById('warmup-ready');if(ready){const broken=s.players.some(p=>engineBlown(p.vehicle));ready.disabled=!!own.ready||broken;ready.textContent=broken?'ENGINE REPAIR REQUIRED':own.ready?'WAITING FOR OPPONENT':'READY TO RACE';}}else{const ready=document.getElementById('warmup-ready');if(ready){ready.disabled=false;ready.textContent='READY TO RACE';}}
  if(waiting||paused){r.ui.signal.hidden=!paused;r.ui.signal.style.opacity='1';r.ui.signal.textContent=paused?'RECONNECTING · RACE PAUSED':'WAITING FOR BOTH RACERS';r.ui.shift.disabled=paused||own.ready||(r.warmingBurnout&&r.playerVehicle.gear>=r.playerVehicle.tune.gears.length-1);}
  r.ui.throttle.disabled=paused||s.phase==='complete'||own.finish!=null||(waiting&&own.ready);
  this.frameMs=this.frameMs==null?Math.min(.2,dt)*1000:this.frameMs*.95+Math.min(.2,dt)*1000*.05;
  const diagnostics=' · '+(this.session.pingMs==null?'PING …':Math.round(this.session.pingMs)+' MS')+' · '+Math.min(240,Math.round(1000/Math.max(1,this.frameMs)))+' FPS · '+Math.round((this.playbackClock?.delay||0)*1000)+' MS BUFFER';
  const networkText=s.players.some(p=>engineBlown(p.vehicle))?'ENGINE BLOWN · LEAVE ROOM AND REPAIR':paused?'Connection interrupted — race paused':s.phase==='complete'?s.reason:'ROOM '+s.code+' · '+(s.phase==='countdown'?'STAGING':s.phase==='waiting'?'WAITING':'LIVE');if(!this.nextDiagnostics||performance.now()>=this.nextDiagnostics||paused){this.nextDiagnostics=performance.now()+500;const text=networkText+(paused?'':diagnostics);if($('friend-network').textContent!==text)$('friend-network').textContent=text;}
  if(s.phase==='countdown'||s.phase==='running')$('friend-panel').hidden=true;
  if(s.phase==='complete'&&!this.ended){if(s.replay?.length>1)r.finishReplay.frames=s.replay.map(f=>({t:f.t,p:f.vehicles[room.sessionId],a:f.vehicles[other.id]}));this.clearPedal();r.audio.stop();r.rivalAudio?.stop();if(s.reason==='Server-verified finish'&&r.advanceFinishReplay&&r.finishReplay?.start()){this.replaying=true;r.phase='replay';r.startReplayPresentation?.(s.winner===room.sessionId?'p':s.winner?'a':'draw');return;}this.showResult(s,own,other,room);}
 }
 showResult(s,own,other,room){const reward=$('race-reward'),prize=s.prize;reward.hidden=prize?.playerId!==room.sessionId;reward.textContent=reward.hidden?'':'+'+prize.credits+' CR · earned for this car';const r=this.race;this.ended=true;r.clearReplayPresentation?.();renderTimeSlip(document.getElementById('race-time-slip'),own.stats,other.stats,[own.config.name,other.config.name]);const failure=$('race-failure');if(failure){failure.hidden=!engineBlown(own.vehicle);failure.textContent=failure.hidden?'':engineFailureMessage(own.vehicle);}r.phase='complete';r.ui.result.hidden=false;const title=r.ui.result.querySelector('[data-result-title]');title.textContent=s.winner===room.sessionId?'YOU WIN!':s.winner?(s.career?other.config.name.toUpperCase()+' WINS':'FRIEND WINS'):s.reason==='No finish'?'RACE ENDED':'DRAW';r.ui.result.querySelector('[data-result-player]').textContent=own.finish!=null?own.finish.toFixed(3)+'s':'DNF';r.ui.result.querySelector('[data-result-ai]').textContent=other.finish!=null?other.finish.toFixed(3)+'s':'DNF';if(s.career){const receipt=s.career.receipt;reward.hidden=false;reward.textContent=receipt?'+'+receipt.reward+' CR · +'+receipt.xp+' XP'+(receipt.repaid?' · '+receipt.repaid+' CR repaid':''):s.career.status;r.ui.result.querySelector('.retry-btn').textContent='CONTINUE STORY →';r.ui.result.querySelector('.retry-secondary').textContent='BACK TO CAREER';}
 }
 event(e){if(!this.active||this.latest?.paused||this.session.dropped||e.race!==this.latest?.race)return;const self=e.id===this.session.room?.sessionId,audio=self?this.race.audio:this.race.rivalAudio;if(e.type==='launch'){if(self&&!this.launchAudioPlayed){this.launchAudioPlayed=true;audio?.lockLaunchTone(this.prediction?.rpm()||this.race.playerVehicle.rpm,this.prediction?.throttle||0);}audio?.tyreSqueal(e.feedback);if(self){this.race.showSignal(e.quality.toUpperCase()+' LAUNCH',e.quality==='perfect'?'go':'spin');this.race.launchMessageUntil=this.race.elapsed+1;}}
  if(e.type==='shift'){const p=this.latest.players.find(p=>p.id===e.id);if(!self||!this.playedShifts?.has(e.gear)){audio?.gearChange(e.from,e.to,vehicleProfile(p?.config.car,p?.config.engineMods,p?.config.gearbox).factoryGearbox==='dsg');if(self)this.playedShifts?.add(e.gear);}audio?.tyreSqueal(e.feedback);}
 }
 async leave(){if(this.latest?.career){this.race.ui.result.querySelector('.retry-btn').textContent='RACE AGAIN ↻';this.race.ui.result.querySelector('.retry-secondary').textContent='BACK TO GARAGE';}this.careerVenue?.leaveCareerVenue(this.race);this.careerVenue=null;this.voice?.close();this.chat?.close();this.failureCar=null;$('race-reward').hidden=true;clearInterval(this.inputTimer);this.prediction=null;this.pendingReconcile=null;this.opponent=null;this.generation++;this.active=false;this.preparing=false;this.prepareFailed=false;this.latest=this.previous=null;this.race.networkPaused=false;this.race.networkReplay=false;this.race.networkOpponentProfile=null;this.race.networkAudioVehicle=null;this.race.networkDistance=null;for(const asset of this.assets.splice(0))this.disposeCar(asset);this.race.ui.throttle.disabled=false;this.race.rivalAudio?.stop();this.race.rivalAudio?.clearEngine?.();this.race.audio.stop();$('friend-network').hidden=true;$('friend-panel').hidden=true;$('reset-race').textContent='↻ RESTART';for(const el of document.querySelectorAll('[data-opponent-name]'))el.textContent='AI CHALLENGER';await this.session.leave();this.renderLobby();}
 async leaveAndExit(){const career=this.latest?.career;const meet=this.online?.meet,returnToMeet=!!meet?.returnAfterRace;const leaving=this.leave();this.original.exit();await leaving;if(career){await this.onCareerReturn(career);return;}if(returnToMeet){this.show();meet.setBusy(this.online.profile().busy);meet.open();}}
}
