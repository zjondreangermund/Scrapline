import {engineBlown} from '../web/engineFailure.js';
import {clearControls,recordControlFrame,applyControl,replayControls,recordFinishFrame,finishFrames} from './ControlHistory.js';
import {advanceWarmup,warmupShift} from '../web/staging.js';
import {onlineTuning} from '../web/raceTuning.js';
import {engineSetup,enginePower} from '../web/engineUpgrades.js';
import {modularSetup} from '../web/modularStyles.js';
import {bonnetStyle,interiorStyle} from '../web/golfPartStyles.js';
import {wheelStyle} from '../web/wheelStyles.js';
import {newVehicle,advanceVehicle,advanceFreeRev,beginLaunch,shift,launchQuality,raceDistance,brakeRunout,advanceSteering} from '../web/racePhysics.js';
import {VEHICLES,vehicleProfile,canAutoShift,gearboxSelection} from '../web/vehicles.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function selection(options={}){
 if(!options||typeof options!=='object'||!Object.hasOwn(VEHICLES,options.car)||options.car==='generic')throw Error('Choose a supported car.');
 return {tuning:onlineTuning(options.tuning),liveryId:options.car==='golf-mk1'&&typeof options.liveryId==='string'&&/^[a-f0-9]{64}$/.test(options.liveryId)?options.liveryId:null,car:options.car,name:typeof options.name==='string'?options.name.replace(/[\x00-\x1f<>]/g,'').trim().slice(0,24)||'Racer':'Racer',paint:/^#[\da-f]{6}$/i.test(options.paint)?options.paint:'#dfded8',wheelDark:options.wheelDark===true,rimStyle:options.car==='golf-mk1'?wheelStyle(options.rimStyle):'original',bonnetStyle:options.car==='golf-mk1'?bonnetStyle(options.bonnetStyle):'original',interiorStyle:options.car==='golf-mk1'?interiorStyle(options.interiorStyle):'original',modular:modularSetup(options.car==='golf-mk1'?options.modular:{}),fourLights:options.fourLights!==false,engineMods:engineSetup(options.engineMods,options.car),gearbox:gearboxSelection(options.gearbox)};
}
export class RaceSimulation{
 constructor(distance){this.distance=raceDistance(distance);this.players=[];this.phase='waiting';this.race=0;this.elapsed=0;this.countdown=4;this.paused=false;this.events=[];this.winner=null;this.reason='';this.time=0;this.greenAt=null;}
 add(id,options){if(this.players.length>=2)throw Error('Room is full.');const config=selection(options);this.players.push({id,config,connected:true,restoring:false,ready:false,vehicle:newVehicle(enginePower(vehicleProfile(config.car,config.engineMods,config.gearbox),config.engineMods),vehicleProfile(config.car,config.engineMods,config.gearbox).drivetrain,config.tuning,this.distance),throttle:0,steer:0,seq:-1,ack:-1,lastInput:0,finish:null,dnf:false,pendingShift:false,inputWindow:0,appliedSeq:-1,history:[],controls:[],lastControlAt:-Infinity,announced:new Set()});}
 warmup(id){if(this.phase!=='complete'||!this.player(id)?.connected||this.players.some(p=>engineBlown(p.vehicle)))return false;this.phase='waiting';this.elapsed=0;this.winner=null;this.reason='';for(const p of this.players){const profile=vehicleProfile(p.config.car,p.config.engineMods,p.config.gearbox),gripSeed=(p.vehicle.gripSeed||0)+1;p.vehicle=newVehicle(enginePower(profile,p.config.engineMods),profile.drivetrain,p.config.tuning,this.distance);p.vehicle.gripSeed=gripSeed;p.ready=false;p.finish=null;p.dnf=false;p.pendingShift=false;p.throttle=0;p.burnout=false;p.steer=0;p.lastInput=this.time;clearControls(p);}this.greenAt=null;this.updatePause();return true;}
 ready(id){const p=this.player(id);if(!p||!p.connected||p.restoring||this.players.some(p=>engineBlown(p.vehicle)))return;if(!['waiting','complete'].includes(this.phase))return;p.ready=true;p.throttle=0;p.burnout=false;p.vehicle.stagingOffset=0;p.vehicle.stagingSpeed=0;p.vehicle.stagingYaw=0;p.vehicle.stagingLateral=0;p.vehicle.handbrake=false;p.vehicle.gripActive=false;p.vehicle.tyreSpinLeft=0;p.vehicle.smokeLeft=0;p.vehicle.smokeLevel=0;if(this.players.length===2&&this.players.every(p=>p.ready&&p.connected&&!p.restoring))this.start();}
 start(){this.phase='countdown';this.race++;this.countdown=4;this.elapsed=0;this.winner=null;this.reason='';this.events=[];this.replayHistory=[];this.replaySealed=false;this.finishCaptureEnd=null;this.greenAt=this.time+this.countdown;for(const p of this.players){const profile=vehicleProfile(p.config.car,p.config.engineMods,p.config.gearbox);const condition={engineBlown:p.vehicle.engineBlown,engineFailure:p.vehicle.engineFailure,enginePeakHeat:p.vehicle.enginePeakHeat,engineAbuseTime:p.vehicle.engineAbuseTime,engineHealth:p.vehicle.engineHealth,engineHeat:p.vehicle.engineHeat,engineLimiterSeconds:p.vehicle.engineLimiterSeconds};const heat=p.vehicle.tyreHeat||0,gripSeed=p.vehicle.gripSeed||0,gripAttempt=p.vehicle.gripAttempt||0;p.vehicle=newVehicle(enginePower(profile,p.config.engineMods),profile.drivetrain,p.config.tuning,this.distance);Object.assign(p.vehicle,{...condition,tyreHeat:heat,gripSeed,gripAttempt});p.burnout=false;p.finish=null;p.dnf=false;p.pendingShift=false;p.throttle=0;p.steer=0;p.lastInput=this.time;p.ready=false;clearControls(p);} }
 player(id){return this.players.find(p=>p.id===id);}
 input(id,m){const p=this.player(id);if(!p||!p.connected||p.restoring||this.paused||!m||typeof m!=='object'||Array.isArray(m))return false;
 if(Object.keys(m).some(k=>!['seq','throttle','shift','steer','burnout','at','race'].includes(k))||!Number.isSafeInteger(m.seq)||m.seq<=p.seq||m.seq>2147483647||!Number.isFinite(m.throttle)||m.throttle<0||m.throttle>1||typeof m.shift!=='boolean'||(m.steer!==undefined&&(!Number.isFinite(m.steer)||Math.abs(m.steer)>1)))return false;
 if(m.burnout!==undefined&&typeof m.burnout!=='boolean')return false;
 if(m.at!==undefined||m.race!==undefined){
  if(!Number.isFinite(m.at)||m.race!==this.race||p.inputWindow<=0||m.at<this.time-p.inputWindow-1e-8||m.at>this.time+.05||m.at<(p.lastControlAt??-Infinity)-1e-8||!['countdown','running'].includes(this.phase))return false;
  const at=Math.min(this.time,m.at),command={...m,at,receivedAt:this.time};
  if(!p.history?.length||at<p.history[0].time-1e-8)return false;
  p.seq=m.seq;p.lastControlAt=at;p.controls.push(command);
  replayControls(p,at,(player,dt,elapsed,phase,time)=>this.advancePlayer(player,dt,elapsed,phase,time));
  // A command on the current tick boundary is applied by the next step.
  for(const pending of p.controls)if(pending.seq>(p.appliedSeq??-1)&&pending.at<=this.time+1e-8)applyControl(p,pending,this.phase);
  p.lastInput=this.time;return true;
 }
 if(['countdown','running'].includes(this.phase)){p.controls??=[];p.controls.push({...m,at:this.time,receivedAt:this.time});p.appliedSeq=m.seq;}
 p.seq=m.seq;p.burnout=this.phase==='waiting'&&!p.ready&&!!m.burnout;p.throttle=p.ready?0:m.throttle;p.steer=m.steer??0;p.lastInput=this.time;if(m.shift&&this.phase==='waiting'&&!p.ready)warmupShift(p.vehicle,vehicleProfile(p.config.car,p.config.engineMods,p.config.gearbox).shift);if(m.shift&&this.phase==='running'&&!p.dnf&&p.finish==null)p.pendingShift=true;return true;}
 disconnect(id){const p=this.player(id);if(p){p.connected=false;p.restoring=true;p.throttle=0;p.burnout=false;p.steer=0;p.pendingShift=false;}this.updatePause();}
 reconnect(id){const p=this.player(id);if(p){p.connected=true;p.restoring=true;p.throttle=0;p.steer=0;p.seq=-1;p.ack=-1;}this.updatePause();}
 resume(id){const p=this.player(id);if(p&&p.connected){p.restoring=false;p.lastInput=this.time;p.throttle=0;p.steer=0;}this.updatePause();}
 setInputLatency(id,roundTrip){const p=this.player(id);if(p&&Number.isFinite(roundTrip)&&roundTrip>=0&&roundTrip<3)p.inputWindow=Math.min(.45,roundTrip/2+.075);}
 updatePause(){const paused=this.players.some(p=>!p.connected||p.restoring);if(paused!==this.paused)for(const p of this.players)clearControls(p);this.paused=paused;}
 emit(p,event){p.announced??=new Set();const key=event.type==='launch'?'launch':'shift:'+event.gear;if(p.announced.has(key))return;p.announced.add(key);this.events.push({...event,id:p.id,race:this.race});}
 advancePlayer(p,dt,elapsed,phase,time=this.time){
  if(p.dnf){if(engineBlown(p.vehicle)&&p.vehicle.speed>0)brakeRunout(p.vehicle,dt);return;}
  if(time-p.lastInput>.75){p.throttle=0;p.steer=0;}
  if(phase==='countdown'){advanceFreeRev(p.vehicle,dt,p.throttle);p.ack=p.appliedSeq??p.seq;return;}
  if(p.finish!=null){brakeRunout(p.vehicle,dt);advanceSteering(p.vehicle,dt,0);return;}
  const profile=vehicleProfile(p.config.car,p.config.engineMods,p.config.gearbox),v=p.vehicle;
  if(p.pendingShift){p.pendingShift=false;if(!v.started){const quality=launchQuality(v.rpm,elapsed,profile);beginLaunch(v,quality,profile.traction,Math.max(0,elapsed-dt));this.emit(p,{type:'launch',quality,feedback:v.lastTyreFeedback});}else{const q=shift(v,true,profile.shift.min,profile.shift.max,profile.traction);if(q!=='busy'&&q!=='max')this.emit(p,{type:'shift',gear:v.gear,from:v.shiftFromRpm,to:v.rpm,quality:q,feedback:v.lastTyreFeedback});}}
  const oldGear=v.gear;advanceVehicle(v,dt,p.throttle,canAutoShift(profile,p.config.gearbox));advanceSteering(v,dt,p.steer);
  if(v.gear!==oldGear)this.emit(p,{type:'shift',gear:v.gear,from:v.shiftFromRpm,to:v.rpm,feedback:v.lastTyreFeedback});
  p.ack=p.appliedSeq??p.seq;
  if(v.distance>=this.distance){p.finish=Number.isFinite(v.stats?.raceET)?v.stats.raceET:elapsed-(v.distance-this.distance)/Math.max(1,v.speed);p.throttle=0;p.steer=0;}
  if((!v.started&&elapsed>12||engineBlown(v)&&v.speed===0)&&p.finish==null)p.dnf=true;
 }
 leave(id){const p=this.player(id);if(!p)return;p.connected=false;p.restoring=false;p.dnf=true;p.throttle=0;p.steer=0;if(this.players.length===2){this.phase='complete';this.reason='Opponent left or reconnection expired';const other=this.players.find(x=>x!==p);this.winner=other.connected?other.id:null;this.paused=false;}else this.players=this.players.filter(x=>x!==p);}
 step(dt){this.time+=dt;if(this.phase==='waiting'&&!this.paused){for(const p of this.players){if(this.time-p.lastInput>.75){p.throttle=0;p.burnout=false;}advanceWarmup(p.vehicle,dt,p.ready?0:p.throttle,p.ready?false:p.burnout,vehicleProfile(p.config.car,p.config.engineMods,p.config.gearbox).traction);p.ack=p.seq;}return;}if(this.paused||!['countdown','running'].includes(this.phase)){if(this.paused&&this.phase==='countdown')this.greenAt+=dt;return;}
 if(this.phase==='countdown'){
  for(const p of this.players){recordControlFrame(p,this.time,dt,'countdown',0);this.advancePlayer(p,dt,0,'countdown');}
  this.countdown=Math.max(0,this.countdown-dt);if(this.countdown<1e-8){this.phase='running';this.elapsed=0;this.greenAt=this.time;}return;
 }
 this.elapsed+=dt;const entries=[];
 for(const p of this.players){
  if(this.time-p.lastInput>.75){p.throttle=0;p.steer=0;}
  entries.push({id:p.id,entry:recordControlFrame(p,this.time,dt,'running',this.elapsed)});this.advancePlayer(p,dt,this.elapsed,'running');
 }
 recordFinishFrame(this,entries);
 const finishes=this.players.filter(p=>p.finish!=null);if(this.elapsed>(this.distance===800?90:60)||finishes.length&&this.elapsed-Math.min(...finishes.map(p=>p.finish))>(this.distance===800?25:15))for(const p of this.players)if(p.finish==null)p.dnf=true;
 if(this.players.every(p=>(p.finish!=null&&p.vehicle.speed===0)||p.dnf)){this.phase='complete';const ranked=this.players.filter(p=>p.finish!=null).sort((a,b)=>a.finish-b.finish);this.winner=ranked.length===2&&Math.abs(ranked[0].finish-ranked[1].finish)<.0005?null:ranked[0]?.id||null;this.reason=ranked.length?'Server-verified finish':'No finish';}
 }
 snapshot(code){return {code,replay:this.phase==='complete'&&this.reason==='Server-verified finish'?finishFrames(this):undefined,greenAt:this.greenAt,distance:this.distance,serverTime:this.time,race:this.race,phase:this.phase,elapsed:this.elapsed,countdown:this.countdown,paused:this.paused,winner:this.winner,reason:this.reason,players:this.players.map(p=>({id:p.id,config:p.config,connected:p.connected,restoring:p.restoring,ready:p.ready,seq:p.seq,ack:p.ack,throttle:p.throttle,burnout:!!p.burnout,finish:p.finish,dnf:p.dnf,stats:this.phase==='complete'?p.vehicle.stats:undefined,vehicle:Object.fromEntries(['engineBlown','engineFailure','enginePeakHeat','engineAbuseTime','engineHeat','engineHealth','engineLimiterSeconds','speed','distance','gear','rpm','started','spinLeft','tyreSpinLeft','smokeLeft','smokeLevel','shiftBlend','shiftFromRpm','launchKind','shiftQuality','shiftPenalty','shiftBoost','launchBoost','launchAge','launchRpm','lateral','lateralVelocity','tyreHeat','burnoutSpin','stagingOffset','stagingSpeed','handbrake','stagingShiftLeft','stagingFeedbackLeft','stagingYaw','stagingLateral','stagingSwayTime','gripSeed','gripAttempt','gripActive','gripMode','gripSide','gripVariation','gripLane','gripAxle','launchYaw','launchLateral'].map(k=>[k,p.vehicle[k]??0]))}))};}
}
