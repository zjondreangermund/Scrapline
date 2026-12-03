import {onlineTuning} from './raceTuning.js';
import {advanceWarmup,warmupShift} from './staging.js';
import {enginePower} from './engineUpgrades.js';
import {newVehicle,advanceVehicle,advanceFreeRev,shift,beginLaunch,launchQuality,raceDistance,QUARTER_MILE,advanceSteering,brakeRunout} from './racePhysics.js';
import {vehicleProfile,canAutoShift} from './vehicles.js';
const STEP=1/120;
export class PredictedCar{
 constructor(config,distance=QUARTER_MILE){this.distanceLimit=raceDistance(distance);this.config=config;this.profile=vehicleProfile(config.car,config.engineMods,config.gearbox);this.auto=canAutoShift(this.profile,config.gearbox);this.vehicle=newVehicle(enginePower(this.profile,config.engineMods),this.profile.drivetrain,onlineTuning(config.tuning),this.distanceLimit);this.frames=[];this.seq=0;this.throttle=0;this.steer=0;this.action=false;this.remainder=0;this.offset=0;this.rpmOffset=0;this.lastDistance=0;this.paused=true;this.localRev=null;this.freeRevDisplay=false;}
 command(seq,throttle,action=false,steer=0,burnout=false,at=null){if(!Number.isInteger(seq))return;this.seq=seq;this.burnout=burnout;this.throttle=throttle;this.steer=steer;if(action)this.action={seq,at};}
 integrate(frame,notify){const v=this.vehicle,p=this.profile,previousGear=v.gear;let result=null;
  if(frame.action&&frame.phase==='waiting')warmupShift(v,p.shift);
  if(frame.action&&frame.phase==='running'){
   if(!v.started){const from=v.rpm;beginLaunch(v,launchQuality(v.rpm,frame.elapsed,p),p.traction,frame.elapsed);result={type:'launch',gear:1,from};}
   else{const q=shift(v,true,p.shift.min,p.shift.max,p.traction);if(q!=='busy'&&q!=='max')result={type:'shift',gear:v.gear,from:v.shiftFromRpm,to:v.rpm};}
  }
  const gear=v.gear;if(frame.phase==='waiting')advanceWarmup(v,STEP,frame.throttle,frame.burnout,p.traction);else if(frame.phase==='countdown')advanceFreeRev(v,STEP,frame.throttle);else if(frame.phase==='running')advanceVehicle(v,STEP,frame.throttle,this.auto);
  if(v.gear!==gear)result={type:'shift',gear:v.gear,from:v.shiftFromRpm,to:v.rpm};
  if(v.gear!==previousGear)this.rpmOffset=0;
  if(frame.phase==='running')advanceSteering(v,STEP,frame.steer);v.distance=Math.min(this.distanceLimit,v.distance);if(result&&notify)notify(result);
 }
 reconcile(player,snapshot){const previousDistance=this.vehicle.distance,previousRpm=this.vehicle.rpm,previousGear=this.vehicle.gear,wasStarted=this.vehicle.started;
  const ack=player.ack??player.seq;
  const awaitingAction=this.timestamped&&this.frames.some(f=>f.action&&f.actionSeq>ack&&f.at<=snapshot.serverTime);
  if(awaitingAction&&!snapshot.paused&&!player.restoring&&player.connected&&!player.dnf&&player.finish==null)return;
  Object.assign(this.vehicle,player.vehicle);this.finished=player.finish!=null;this.paused=snapshot.paused||player.restoring||!player.connected||player.dnf;
  if(this.paused||this.finished){this.throttle=0;this.steer=0;this.action=false;this.seq=0;this.remainder=0;this.lastDistance=this.paused?this.vehicle.distance:Math.max(this.lastDistance,this.vehicle.distance);}
  this.frames=this.paused?[]:this.frames.filter(f=>this.timestamped&&Number.isFinite(f.at)?f.at>snapshot.serverTime+1e-8:f.seq>ack).slice(-240).map(f=>f.action&&f.actionSeq<=ack?{...f,action:false}:f);
  if(this.finished)this.frames=[];else for(const frame of this.frames)this.integrate(frame);
  if(!this.paused&&wasStarted&&this.vehicle.started)this.offset=Math.max(-20,Math.min(20,previousDistance+this.offset-this.vehicle.distance));else this.offset=0;
  if(this.paused){this.localRev=null;this.freeRevDisplay=false;}
  this.rpmOffset=!this.paused&&previousGear===this.vehicle.gear?Math.max(-this.vehicle.tune.limiter,Math.min(this.vehicle.tune.limiter,previousRpm+this.rpmOffset-this.vehicle.rpm)):0;
 }
 advance(dt,phase,elapsed,notify,serverNow=null){if(this.paused||!['waiting','running','countdown','complete'].includes(phase))return this.vehicle;
  if(this.finished){brakeRunout(this.vehicle,Math.min(.2,Math.max(0,dt)));this.smoothOffset(dt);return this.vehicle;}
  // Free-rev instruments follow this device's pedal every animation frame.
  // Delayed snapshots can reconcile physics without pulling the needle back.
  this.freeRevDisplay=!this.vehicle.started&&!(phase==='waiting'&&this.burnout);
  if(this.freeRevDisplay){this.localRev??={rpm:this.vehicle.rpm,tune:this.vehicle.tune};this.localRev.tune=this.vehicle.tune;advanceFreeRev(this.localRev,Math.min(.2,Math.max(0,dt)),this.throttle);}
  else this.localRev=null;
  this.remainder+=Math.min(.2,Math.max(0,dt));while(this.remainder+1e-9>=STEP){const at=Number.isFinite(serverNow)?serverNow-this.remainder+STEP:null;
   const action=!!this.action;
   const actionAt=action&&Number.isFinite(this.action.at)?this.action.at:at;
   const f={seq:this.seq,at,burnout:!!this.burnout,throttle:this.throttle,steer:this.steer,action,actionSeq:this.action?.seq,phase,elapsed:Number.isFinite(serverNow)&&Number.isFinite(actionAt)?Math.max(0,elapsed-(serverNow-actionAt)):elapsed};if(action)this.action=false;this.integrate(f,notify);this.frames.push(f);if(this.frames.length>240)this.frames.shift();this.remainder-=STEP;}
  this.smoothOffset(dt);this.rpmOffset*=Math.exp(-dt*18);return this.vehicle;
 }
 smoothOffset(dt){const decay=this.offset*(1-Math.exp(-dt*6));this.offset-=this.offset>0?Math.min(decay,Math.max(0,this.vehicle.speed)*dt*.3):decay;}
 distance(){const d=Math.max(0,Math.min(this.finished?Infinity:this.distanceLimit,this.vehicle.distance+this.offset));this.lastDistance=this.vehicle.started?Math.max(this.lastDistance,d):d;return this.lastDistance;}
 rpm(){return Math.max(this.vehicle.tune.idle,Math.min(this.vehicle.tune.limiter,this.freeRevDisplay&&this.localRev?this.localRev.rpm:this.vehicle.rpm+this.rpmOffset));}
 reset(){this.localRev=null;this.freeRevDisplay=false;this.frames=[];this.action=false;this.remainder=0;this.offset=0;this.rpmOffset=0;this.lastDistance=0;}
}
export class OpponentBuffer{
 constructor(distance=QUARTER_MILE){this.distanceLimit=raceDistance(distance);this.samples=[];this.offset=null;this.jitter=0;this.offsets=[];this.lastTarget=-Infinity;this.lastNow=null;this.displayDistance=null;this.correction=0;this.version=0;this.shownVersion=-1;}
 push(player,snapshot,now){const time=snapshot.serverTime??snapshot.elapsed,previous=this.samples.at(-1);if(previous&&time<previous.time)return;
  if(previous){const variation=Math.abs((now-previous.at)-(time-previous.time));this.jitter+=.15*(Math.min(.2,variation)-this.jitter);}
  const measured=now-time;this.offsets.push(measured);if(this.offsets.length>12)this.offsets.shift();this.offset=Math.min(...this.offsets);
  this.paused=!!snapshot.paused;if(snapshot.paused){this.lastTarget=time;this.lastNow=now;this.displayDistance=null;this.correction=0;}
  this.version++;const entry={time,at:now,frozen:snapshot.paused||snapshot.phase==='complete'||player.vehicle.speed===0,finished:player.finish!=null,vehicle:{...player.vehicle}};if(previous?.time===time)this.samples[this.samples.length-1]=entry;else this.samples.push(entry);if(this.samples.length>24)this.samples.shift();
 }
 sample(now,out){if(!this.samples.length)return out;if(this.paused){const last=this.samples.at(-1);Object.assign(out,last.vehicle);this.lastNow=now;this.lastTarget=last.time;this.displayDistance=out.distance;this.correction=0;return out;}const dt=this.lastNow==null?0:Math.max(0,Math.min(.2,now-this.lastNow));this.lastNow=now;
  const delay=.10+Math.min(.15,this.jitter*3),desired=now-this.offset-delay;
  // Slew the playback clock instead of jumping it when latency changes.
  const target=this.playbackClock?this.playbackClock.sample(now):Number.isFinite(this.lastTarget)?this.lastTarget+dt*Math.max(.9,Math.min(1.1,1+(desired-this.lastTarget)*2)):desired;this.lastTarget=target;
  const first=this.samples[0],last=this.samples.at(-1);let a=first,b=first;
  for(const sample of this.samples){if(sample.time<=target)a=sample;if(sample.time>=target){b=sample;break;}b=last;}
  Object.assign(out,a.vehicle);
  if(b.time>a.time){const t=Math.max(0,Math.min(1,(target-a.time)/(b.time-a.time)));for(const key of ['distance','speed','lateral','stagingOffset','stagingSpeed','stagingYaw','stagingLateral','smokeLevel','launchYaw','launchLateral'])out[key]=(a.vehicle[key]||0)+((b.vehicle[key]||0)-(a.vehicle[key]||0))*t;if(a.vehicle.gear===b.vehicle.gear)out.rpm=a.vehicle.rpm+(b.vehicle.rpm-a.vehicle.rpm)*t;}
  else if(target>last.time&&last.vehicle.started&&!last.frozen&&(!this.synchronized||this.playbackClock?.canPredict)){Object.assign(out,last.vehicle);if(last.finished){let remaining=Math.min(.15,target-last.time);while(remaining>1e-6){const dt=Math.min(.05,remaining);brakeRunout(out,dt);remaining-=dt;}}else out.distance=Math.min(this.distanceLimit,last.vehicle.distance+last.vehicle.speed*Math.min(.15,target-last.time));}
  // Packet corrections change a target, never teleport the rendered car.
  const raw=out.distance,latest=this.samples.at(-1),frozen=latest.frozen&&latest.vehicle.speed===0;
  if(this.displayDistance!=null&&!frozen&&(!this.synchronized||this.playbackClock?.canPredict)){if(this.shownVersion!==this.version)this.correction=this.displayDistance+(this.displaySpeed??out.speed??0)*dt-raw;this.correction*=Math.exp(-dt*6);out.distance=Math.max(this.displayDistance,Math.min(raw+this.correction,this.displayDistance+(Math.max(this.displaySpeed||0,out.speed||0)+4)*dt));}
  else this.correction=0;
  this.shownVersion=this.version;this.displayDistance=out.distance;this.displaySpeed=out.speed;return out;
 }
}

// One translation moves the camera and both lanes together. Relative race order
// stays authoritative, and the offset disappears before either finish crossing.
export function localPresentation(predictedDistance,ownDistance,rivalDistance,limit){
 const weight=Math.max(0,Math.min(1,(limit-Math.max(predictedDistance,ownDistance,rivalDistance)-25)/60));
 return {weight,offset:Math.max(-20,Math.min(20,predictedDistance-ownDistance))*weight};
}
