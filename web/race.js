import {rivalDriving} from './aiRivals.js';
import {readPreference,writePreference,raceView,restoreGarageView,RACE_VIEW_KEY} from './playerPreferences.js';
import {engineBlown,engineFailureMessage} from './engineFailure.js';
import {EngineFailureFx,failureBuffer} from './engineFailureFx.js';
import {isRacerResource} from './racerResources.js';
import {advanceWarmup,warmupShift} from './staging.js';
import {tuningSetup,tuningKey,onlineTuning} from './raceTuning.js';
import {renderTimeSlip} from './raceStats.js';
import {enginePower,engineSetup,engineBuildKey} from './engineUpgrades.js';
import {dronePose} from './droneCamera.js';
import {StreetAtmosphere} from './streetScene.js';
import {RaceStarter} from './raceStarter.js';
import {FinishReplay,replayWinnerLabel,FINISH_REPLAY_RATE} from './finishReplay.js';
import {SkidMarks} from './skidMarks.js';
import {wheelSlip} from './differentialGrip.js';
import {RivalAudio} from './rivalAudio.js';
import {prepareBodyMotion,updateBodyMotion} from './bodyMotion.js';
import {drivingAudioProfile} from './drivingAudio.js';
import {trimOpponentInterior} from "./racePerformance.js";
import * as THREE from "three";
import { decorateTrack3D, buildStripBuildings } from "./world.js";
import { QUARTER_MILE, LONG_RACE, raceDistance, PERFECT_SHIFT_MIN, PERFECT_SHIFT_MAX, newVehicle, beginLaunch, shift, advanceVehicle, advanceFreeRev, launchQuality, pedalThrottle, tuneVehicle, brakeRunout, advanceSteering } from "./racePhysics.js";
import {stageFrontBumper,placeOnStrip} from './startGrid.js';
import { launchLampState,launchBulbs } from "./launchLights.js";
import { spinWheel,groundVehicle,prepareFrontSteering,setFrontSteering,burnoutCountersteer } from "./carDetails.js";
import { RaceClock } from "./raceClock.js";
import { batchStaticScenery } from "./staticBatching.js";
import { vehicleProfile,canAutoShift,readGearbox } from "./vehicles.js";
import { buildTachometer,buildSpeedometer,rpmAngle } from "./tachometer.js";
import { RaceAudio } from "./raceAudio.js";

// One scene unit is one metre, matching the normalized 4.15m car.
const METERS_TO_WORLD=1;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

export class DragRace {
  constructor({scene,camera,controls,getCar,garageObjects,onNotice,beforeEnter=()=>{},onCondition=()=>{},getCondition=()=>({})}) {
    Object.assign(this,{scene,camera,controls,getCar,garageObjects,notice:onNotice,beforeEnter,onCondition,getCondition});
    this.track=new THREE.Group();
    this.track.name="ScraplineDragStrip";
    this.track.visible=false;
    scene.add(this.track);
    this.raceDistance=QUARTER_MILE;
    this.makeTrack();
    this.skidMarks=new SkidMarks(this.track);
    this.ui={};
    this.audio=new RaceAudio();
    this.phase="garage";
    this.throttle=false;
    this.manual=true;
    this.throttleValue=0;
    this.profile=vehicleProfile();
    this.cameraMode="drone";
    this.cameraDistance=6.0;
    this.cameraHeight=1.7;
    this.cameraYaw=.14;
    this.cameraPitch=0;
    const view=raceView(readPreference(RACE_VIEW_KEY));Object.assign(this,{cameraMode:view.mode,cameraDistance:view.distance,cameraHeight:view.height,cameraYaw:view.yaw,cameraPitch:view.pitch,cameraLocked:view.locked});this.audio.muted=view.muted;this.atmosphere.mode=view.light;
    this.contacts=new Map();
    this.engineFailureFX=[new EngineFailureFx(scene),new EngineFailureFx(scene)];
    this.smoke=[];this.smokePool=[];
    this.clock=new RaceClock();
    this.best=this.getBest();
    this.bindUI();
    this.syncViewSettings();this.renderBest();
  }
  object(geometry,material,x,y,z) {
    const obj=new THREE.Mesh(geometry,material);
    obj.position.set(x,y,z);this.track.add(obj);return obj;
  }
  makeTrack() {
    const asphalt=new THREE.MeshStandardMaterial({color:0x252c32,roughness:.86});
    const grass=new THREE.MeshStandardMaterial({color:0x475344,roughness:1});
    const white=new THREE.MeshBasicMaterial({color:0xf3f0dd,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
    const gold=new THREE.MeshBasicMaterial({color:0xdcb45e});
    const silver=new THREE.MeshStandardMaterial({color:0xc2cdd1,roughness:.3,metalness:.76});
    const metal=new THREE.MeshStandardMaterial({color:0x566b77,roughness:.62,metalness:.42});
    const courseZ=4-QUARTER_MILE*METERS_TO_WORLD;
    const earth=this.object(new THREE.PlaneGeometry(800,1500),grass,0,-.04,-600);earth.rotation.x=-Math.PI/2;

    // A purpose-built twin-lane drag strip: asphalt racing surface, concrete
    // shoulders, clean lane separation and proper edge lines.
    const shoulderMat=new THREE.MeshStandardMaterial({color:0x777b79,roughness:.94});
    const rubberMat=new THREE.MeshStandardMaterial({color:0x171b1e,roughness:.98});
    const road=this.object(new THREE.PlaneGeometry(15,1260),asphalt,0,.015,-600);road.rotation.x=-Math.PI/2;
    const shoulder=this.object(new THREE.PlaneGeometry(19,1260),shoulderMat,0,-.005,-600);shoulder.rotation.x=-Math.PI/2;
    // Restore the asphalt above the shoulder slab so the surface is continuous.
    road.position.y=.025;
    for(const x of [-7.05,7.05]){
      const edge=this.object(new THREE.PlaneGeometry(.16,1260),white,x,.085,-600);edge.rotation.x=-Math.PI/2;
    }
    // Broken centre divider keeps the two lanes visually distinct without
    // looking like an ordinary public road.
    for(let z=2;z>-1220;z-=12){
      const dash=this.object(new THREE.PlaneGeometry(.13,5.2),white,0,.087,z);dash.rotation.x=-Math.PI/2;
    }
    // Dark, slightly irregular tyre-rubber lanes through both launch grooves.
    for(const laneX of [-2.85,2.85]){
      for(const grooveX of [-.48,.48]){
        const groove=this.object(new THREE.PlaneGeometry(.34,1130),rubberMat,laneX+grooveX,.079,-555);groove.rotation.x=-Math.PI/2;
      }
      // Staging/pre-stage and 60-foot reference bars.
      for(const z of [1.5,-2.5,-18.3]){
        const bar=this.object(new THREE.PlaneGeometry(3.35,.13),gold,laneX,.09,z);bar.rotation.x=-Math.PI/2;
      }
      // Repeated subtle lane-side reflectors.
      for(let z=-30;z>-1210;z-=60){
        const marker=this.object(new THREE.BoxGeometry(.09,.12,.32),gold,laneX+(laneX<0?-1.88:1.88),.12,z);
        marker.castShadow=false;
      }
    }
    // Start line and quarter-mile finish checkerboards span both lanes.
    for(const z of [4,courseZ]){
      for(let x=-7.0;x<7.0;x+=.5){
        const check=this.object(new THREE.PlaneGeometry(.5,.5),Math.round((x+7)/.5)%2===0?white:asphalt,x,.095,z);
        check.rotation.x=-Math.PI/2;
      }
    }
    // Guardrails sit outside the concrete shoulders with regularly spaced posts.
    for(const x of [-8.25,8.25]){
      this.object(new THREE.BoxGeometry(.18,.24,1260),silver,x,.62,-600);
      this.object(new THREE.BoxGeometry(.18,.18,1260),silver,x,.34,-600);
      for(let z=8;z>-1220;z-=6){
        const post=this.object(new THREE.BoxGeometry(.14,.9,.14),metal,x,.43,z);post.castShadow=true;
      }
    }
    // Run-off zone beyond the quarter-mile finish, with broad painted braking
    // chevrons to make the shutdown area read as a real motorsport facility.
    const shutdown=this.object(new THREE.PlaneGeometry(15,150),asphalt,0,.027,courseZ-75);shutdown.rotation.x=-Math.PI/2;
    const chevronMat=new THREE.MeshBasicMaterial({color:0xd9d6c9});
    for(let z=courseZ-18;z>courseZ-145;z-=18){
      for(const x of [-5.4,5.4]){
        const stripe=this.object(new THREE.PlaneGeometry(.18,7),chevronMat,x,.09,z);stripe.rotation.x=-Math.PI/2;stripe.rotation.z=x<0?-.42:.42;
      }
    }
    this.treeBulbs=[];
    this.object(new THREE.CylinderGeometry(.10,.13,3.7,10),metal,7.35,1.85,2.4);
    for(let n=0;n<3;n++){
      const mat=new THREE.MeshStandardMaterial({color:n===2?0x0c4b28:0x56360c,emissive:0x0d110c,emissiveIntensity:1.5});
      this.treeBulbs.push(this.object(new THREE.SphereGeometry(.18,14,10),mat,7.35,3.25-n*.55,2.3));
    }
    decorateTrack3D(this.track);
    buildStripBuildings(this.track);
    this.atmosphere=new StreetAtmosphere(this.track,this.scene);
    batchStaticScenery(this.track);
    this.starter=new RaceStarter(this.track);
    // Active finish gate is movable, so build it after batching static scenery.
    this.finishGate=new THREE.Group();
    this.finishGate.name="ActiveFinishGate";
    const gatePart=(geometry,material,x,y,z=0,flat=false)=>{
      const mesh=new THREE.Mesh(geometry,material);
      mesh.position.set(x,y,z);if(flat)mesh.rotation.x=-Math.PI/2;
      this.finishGate.add(mesh);
    };
    const paint=new THREE.MeshBasicMaterial({color:0xf3f0dd,polygonOffset:true,polygonOffsetFactor:-4});
    const darkPaint=new THREE.MeshBasicMaterial({color:0x20282e,polygonOffset:true,polygonOffsetFactor:-4});
    for(let row=0;row<2;row++)for(let col=0;col<20;col++)
      gatePart(new THREE.PlaneGeometry(.55,.55),(row+col)%2?darkPaint:paint ,-5.225+col*.55,.095,(row-.5)*.55,true);
    gatePart(new THREE.BoxGeometry(12,.5,.45),metal,0,5.1);
    for(const x of [-5.8,5.8])gatePart(new THREE.BoxGeometry(.22,5,.22),silver,x,2.5);
    batchStaticScenery(this.finishGate);
    this.finishGate.position.z=courseZ;this.track.add(this.finishGate);

  }
  bindUI() {
    const $=id=>document.getElementById(id);
    for(const [key,id] of Object.entries({race:"race-ui",raceBtn:"race-start",back:"back-garage",reset:"reset-race",
      throttle:"throttle",shift:"shift",auto:"auto-shift",rpm:"rpm-value",speed:"speed-value",
      gear:"gear-value",timer:"race-timer",distance:"distance-value",signal:"race-signal",
      opponent:"opponent-progress",player:"player-progress",result:"race-result",
      best:"best-time",camera:"camera-mode",tach:"tach-needle",tachReadout:"tach-readout",
      tachHint:"shift-hint",mute:"sound-toggle",zoom:"camera-zoom",height:"camera-height",cameraLock:"camera-lock",robot:"launch-robot",compactTimer:"compact-race-timer"})){
      this.ui[key]=$(id);
    }
    const quarter=$('distance-quarter'),long=$('distance-long'),distanceChoice=$('race-distance-choice');
    const chooseDistance=value=>{
      if(!distanceChoice)return;
      distanceChoice.value=String(value);
      quarter?.setAttribute?.('aria-pressed',String(value===QUARTER_MILE));
      long?.setAttribute?.('aria-pressed',String(value===LONG_RACE));this.saveViewSettings();
    };
    if(distanceChoice){const saved=raceView(readPreference(RACE_VIEW_KEY));distanceChoice.value=String(saved.distanceChoice);quarter?.setAttribute?.('aria-pressed',String(saved.distanceChoice===QUARTER_MILE));long?.setAttribute?.('aria-pressed',String(saved.distanceChoice===LONG_RACE));}
    quarter?.addEventListener('click',()=>chooseDistance(QUARTER_MILE));
    long?.addEventListener('click',()=>chooseDistance(LONG_RACE));
    this.ui.raceBtn.addEventListener("click",()=>this.startQuickRace?this.startQuickRace():this.enter());
    this.ui.back.addEventListener("click",()=>this.exit());
    this.ui.reset.addEventListener("click",()=>this.enter());
    this.ui.camera.addEventListener("click",()=>{
      if(this.cameraLocked)return;
      const modes=["drone","chase","hood"];
      this.cameraMode=modes[(modes.indexOf(this.cameraMode)+1)%modes.length];
      this.ui.camera.textContent="CAMERA: "+this.cameraMode.toUpperCase()+" ↻";this.saveViewSettings();
    });
    this.ui.cameraLock.addEventListener("click",()=>{this.cameraLocked=!this.cameraLocked;this.contacts.clear();document.body.classList.toggle("camera-locked",this.cameraLocked);this.ui.cameraLock.textContent=this.cameraLocked?"UNLOCK CAMERA ↻":"LOCK CAMERA";this.ui.cameraLock.setAttribute?.("aria-pressed",String(this.cameraLocked));this.saveViewSettings();});
    this.ui.zoom.addEventListener("input",e=>{if(!this.cameraLocked){this.cameraDistance=Number(e.target.value);this.saveViewSettings();}});
    this.ui.height.addEventListener("input",e=>{if(!this.cameraLocked){this.cameraHeight=Number(e.target.value);this.saveViewSettings();}});
    this.ui.mute.addEventListener("click",()=>{
      this.audio.muted=!this.audio.muted;
      if(this.audio.muted){this.audio.stop();this.rivalAudio?.stop();}else this.audio.unlock();
      if(this.rivalAudio)this.rivalAudio.muted=this.audio.muted;
      this.ui.mute.textContent=this.audio.muted?"SOUND OFF":"SOUND ON";this.saveViewSettings();
    });
    document.getElementById('lighting-mode')?.addEventListener('click',()=>{
      const modes=['auto','day','night'];this.atmosphere.mode=modes[(modes.indexOf(this.atmosphere.mode)+1)%3];this.atmosphere.last=-1;
      document.getElementById('lighting-mode').textContent='LIGHT: '+this.atmosphere.mode.toUpperCase();this.saveViewSettings();
    });
    const steerLeft=document.getElementById('steer-left'),steerRight=document.getElementById('steer-right');
    const setSteer=(direction,active)=>{if(active)this.steerInput=direction;else if(this.steerInput===direction)this.steerInput=0;};
    for(const [button,direction] of [[steerLeft,-1],[steerRight,1]]){if(!button)continue;button.addEventListener('pointerdown',event=>{event.preventDefault();button.setPointerCapture?.(event.pointerId);setSteer(direction,true);button.classList.add('pressed');});const stop=()=>{setSteer(direction,false);button.classList.remove('pressed');};button.addEventListener('pointerup',stop);button.addEventListener('pointercancel',stop);button.addEventListener('lostpointercapture',stop);}
    const th=this.ui.throttle;
    const press=event=>{
      event?.preventDefault();
      if(event?.pointerId!=null && th.setPointerCapture)th.setPointerCapture(event.pointerId);
      this.audio.unlock();
      this.throttle=true;th.classList.add("pressed");
      this.throttleValue=1;
      this.pedalStartY=event?.clientY;this.onThrottleInput?.();
    };
    const release=()=>{this.throttle=false;this.throttleValue=0;th.classList.remove("pressed");this.onThrottleInput?.()};
    th.addEventListener("pointermove",event=>{
      if(!this.throttle||this.pedalStartY==null)return;
      this.throttleValue=pedalThrottle(1+(this.pedalStartY-event.clientY)/100,this.phase!=='warmup'&&!this.playerVehicle?.started,this.profile);this.onThrottleInput?.();
    });
    th.addEventListener("pointerdown",press);
    th.addEventListener("pointerup",release);
    th.addEventListener("pointercancel",release);
    th.addEventListener("lostpointercapture",release);
    // Pointer-down works with a second finger while throttle remains held.
    // Do not require isPrimary: on touchscreens the throttle may own that pointer.
    let lastShiftPointer=-Infinity;
    this.ui.shift.addEventListener("pointerdown",event=>{
      if(event.button!=null&&event.button!==0)return;
      event.preventDefault();lastShiftPointer=performance.now();
      this.ui.shift.classList.add('pressed');
      this.shiftGear();
    });
    const releaseShift=()=>this.ui.shift.classList.remove('pressed');
    this.ui.shift.addEventListener('pointerup',releaseShift);
    this.ui.shift.addEventListener('pointercancel',releaseShift);
    this.ui.shift.addEventListener('pointerleave',releaseShift);
    window.addEventListener('blur',releaseShift);
    this.ui.shift.addEventListener("click",event=>{
      // Retain keyboard/assistive clicks, suppress the touch-generated duplicate.
      if(event.detail===0&&performance.now()-lastShiftPointer>350)this.shiftGear();
    });
    this.ui.auto.addEventListener("change",e=>{
      const equipped=this.gearbox??readGearbox(this.profile,localStorage);
      this.manual=!canAutoShift(this.profile,equipped)||!e.target.checked;
      e.target.checked=!this.manual;this.updateShiftButton();
    });
    this.ui.shift.disabled=false;
    window.addEventListener("keydown",e=>{
      if(this.phase==="garage")return;
      if(["ArrowUp","Space"].includes(e.code)){
        e.preventDefault();if(!e.repeat)press();
      }
      if(["KeyE","ShiftLeft"].includes(e.code)&&!e.repeat){e.preventDefault();this.shiftGear();}
      if(e.code==="Escape")this.exit();
      if(["ArrowLeft","KeyA"].includes(e.code)){e.preventDefault();this.steerInput=-1;}
      if(["ArrowRight","KeyD"].includes(e.code)){e.preventDefault();this.steerInput=1;}
    });
    window.addEventListener("keyup",e=>{if(["ArrowUp","Space"].includes(e.code))release();if(["ArrowLeft","KeyA"].includes(e.code)&&this.steerInput<0)this.steerInput=0;if(["ArrowRight","KeyD"].includes(e.code)&&this.steerInput>0)this.steerInput=0;});
    window.addEventListener("blur",release);
    document.addEventListener("visibilitychange",()=>{if(document.hidden)release()});
    // On the uncovered 3D canvas, one-finger drag adjusts the chase angle.
    // Two fingers pinch the follow distance.
    const canvas=this.controls.domElement;
    canvas.addEventListener("pointerdown",e=>{
      if(this.phase==="garage"||this.cameraLocked)return;
      if(e.button!=null&&e.button!==0)return;
      e.preventDefault();canvas.setPointerCapture?.(e.pointerId);
      this.contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    });
    canvas.addEventListener("pointermove",e=>{
      if(this.phase==="garage"||this.cameraLocked||!this.contacts.has(e.pointerId))return;
      e.preventDefault();
      const before=this.contacts.get(e.pointerId);
      const oldPinch=this.pinchDistance();
      this.contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(this.contacts.size===1){
        if(this.cameraMode!=="chase"){this.cameraYaw=this.cameraMode==="side"?Math.PI/2:this.cameraMode==="cinematic"?Math.atan2(-.85,.48):0;this.cameraMode="chase";this.ui.camera.textContent="CAMERA: CHASE ↻";}
        this.cameraYaw=Math.atan2(Math.sin(this.cameraYaw+(e.clientX-before.x)*.005),Math.cos(this.cameraYaw+(e.clientX-before.x)*.005));
        this.cameraPitch=clamp(this.cameraPitch-(e.clientY-before.y)*.012,-1.2,2.3);
      }else if(this.contacts.size===2){
        const next=this.pinchDistance();
        this.cameraDistance=clamp(this.cameraDistance+(oldPinch-next)*.023,4,12);
        this.ui.zoom.value=String(this.cameraDistance);
      }
    });
    const end=e=>{if(this.contacts.delete(e.pointerId))this.saveViewSettings();};
    canvas.addEventListener("pointerup",end);canvas.addEventListener("pointercancel",end);canvas.addEventListener("lostpointercapture",end);
    window.addEventListener("blur",()=>this.contacts.clear());
  }
  saveViewSettings(){return writePreference(RACE_VIEW_KEY,raceView({mode:this.cameraMode,distance:this.cameraDistance,height:this.cameraHeight,yaw:this.cameraYaw,pitch:this.cameraPitch,locked:this.cameraLocked,muted:this.audio.muted,light:this.atmosphere?.mode,distanceChoice:Number(document.getElementById('race-distance-choice')?.value)}));}
  syncViewSettings(){this.ui.camera.textContent='CAMERA: '+this.cameraMode.toUpperCase()+' ↻';this.ui.zoom.value=String(this.cameraDistance);this.ui.height.value=String(this.cameraHeight);this.ui.cameraLock.textContent=this.cameraLocked?'UNLOCK CAMERA ↻':'LOCK CAMERA';this.ui.cameraLock.setAttribute?.('aria-pressed',String(!!this.cameraLocked));this.ui.mute.textContent=this.audio.muted?'SOUND OFF':'SOUND ON';const light=document.getElementById('lighting-mode');if(light)light.textContent='LIGHT: '+this.atmosphere.mode.toUpperCase();}
  prepareRivalAudio(profile){
    this.rivalAudio?.stop();this.rivalAudio?.clearEngine();this.rivalAudio?.ownerChannel?.close();this.rivalAudio=null;
    if(profile?.synthesis&&this.audio?.ctx){this.rivalAudio=new RivalAudio(this.audio,profile);this.rivalAudio.prepare();}
  }
  setAudioActive(active){if(!active){this.rivalAudio?.stop();this.engineFailureFX?.forEach(fx=>fx.stopSound());}this.audio.setPageActive(active);if(this.rivalAudio)this.rivalAudio.pageActive=active;}
  presentRivalAudio(){const a=this.aiVehicle;if(!a||!this.rivalAudio)return;this.rivalAudio.muted=this.audio.muted;this.rivalAudio.pageActive=this.audio.pageActive;this.rivalAudio.tick(a.rpm,this.aiFinishTime||this.phase==='warmup'?0:a.started?1:this.aiStageThrottle??.55,!engineBlown(a)&&!this.networkPaused&&(this.phase==='warmup'||this.phase==='countdown'||this.phase==='running')&&(!this.aiFinishTime||a.speed>0),a.speed,a.distance-this.playerVehicle.distance,this.rivalListenerPosition());}
  rivalListenerPosition(){if(!this.camera||!this.aiCar)return null;const p=this.rivalListenerVector||=(new THREE.Vector3());p.copy(this.aiCar.position);return this.camera.worldToLocal(p);}
  pinchDistance() {
    const p=[...this.contacts.values()];
    return p.length===2?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0;
  }
  getBest(){try{return Number(localStorage.getItem(this.bestKey()))||0}catch{return 0}}
  bestKey(){const key=this.raceDistance===LONG_RACE?'scrapline-best-800m':'scrapline-best-quarter-mile';const carKey=this.profile.id==='golf-mk1'?key:key+'-'+this.profile.id,build=engineBuildKey(this.engineMods)+(tuningKey(this.tuning)===tuningKey({})?'':'-'+tuningKey(this.tuning));const transmission=this.profile.equippedGearbox|| (this.gearbox==='automatic-conversion'?'automatic-conversion':'');return (build==='stock'?carKey:carKey+'-'+build)+(transmission?'-'+transmission:'');}
  selectDistance(value){this.raceDistance=raceDistance(value);if(this.finishGate)this.finishGate.position.z=4-this.raceDistance*METERS_TO_WORLD;const label=this.raceDistance===LONG_RACE?'800 M':'¼ MILE';for(const id of ['race-distance-title','best-distance-label']){const el=document.getElementById(id);if(el)el.textContent=label;}const total=document.getElementById('race-distance-total');if(total)total.textContent=String(Math.round(this.raceDistance));}
  renderBest(){this.ui.best.textContent=this.best?this.best.toFixed(2)+"s":"--.--"}
  saveBest(time) {
    if(this.best>0 && time>=this.best)return;
    this.best=time;try{localStorage.setItem(this.bestKey(),String(time))}catch{}
    this.renderBest();
  }
  clearQuickRival(){const q=this.quickRival;if(!q)return;this.quickRival=null;this.releaseRaceClone(this.aiCar);this.aiCar=null;q.dispose(q.model);}
  releaseRaceClone(car){if(!car)return;car.removeFromParent();for(const m of car.userData?.raceOwnedMaterials||[])m.dispose();car.userData?.raceOwnedMaterials?.clear();const shadow=car.userData?.raceShadow;if(shadow){shadow.geometry.dispose();shadow.material.dispose();car.userData.raceShadow=null;}}
  enter() {
    if(this.networkDistance)this.clearQuickRival();
    const quick=this.networkDistance?null:this.quickRival;
    const source=this.getCar();
    if(!source){this.notice("Choose a car first.");return;}
    if(source.userData.engineRemoved){this.notice("Install the engine before racing.");return;}
    const savedCondition=this.getCondition?.(source,source.userData.engineMods);if(!this.networkDistance&&engineBlown(savedCondition)){this.notice(engineFailureMessage(savedCondition));return;}
    this.recordWorkshopCondition(false);this.beforeEnter();
    this.selectDistance(this.networkDistance??document.getElementById('race-distance-choice')?.value);
    this.gearbox=source.userData.gearbox??readGearbox(vehicleProfile(source.userData.vehicleId||'golf-mk1'),localStorage);this.profile=vehicleProfile(source.userData.vehicleId||'golf-mk1',source.userData.engineMods,this.gearbox);this.engineMods=engineSetup(source.userData.engineMods);this.tuning=this.networkDistance?onlineTuning(source.userData.tuning):tuningSetup(source.userData.tuning);
    this.aiProfile=quick?.build.profile||this.profile;this.aiName=quick?.rival.name||'AI CHALLENGER';
    if(!this.networkDistance)document.querySelectorAll('[data-opponent-name]').forEach(el=>el.textContent=this.aiName+(quick?' · '+this.aiProfile.name:''));
    document.querySelectorAll('[data-player-car]').forEach(el=>el.textContent=this.profile.name.toUpperCase());
    this.best=this.getBest();this.renderBest();
    const allowed=canAutoShift(this.profile,this.gearbox??readGearbox(this.profile,localStorage));
    this.manual=!allowed;this.ui.auto.checked=allowed;this.ui.auto.disabled=!allowed;
    this.ui.auto.closest('label').hidden=!allowed;
    this.dial=buildTachometer(document.querySelector('.tach-inner'),this.profile);
    buildSpeedometer(document.querySelector('.speed-inner'),this.profile);
    const audioProfile=drivingAudioProfile(this.profile);
    this.audio.beginStaging();this.audio.setProfile(audioProfile);this.audio.unlock();this.audio.startEngine?.(this.profile.drivetrain?.idle||1100);
    this.prepareRivalAudio(this.networkOpponentProfile||(quick?drivingAudioProfile(this.aiProfile):audioProfile));
    this.syncViewSettings();
    this.engineFailureFX?.forEach(fx=>fx.clear());
    this.clock.reset();this.queuedShiftUntil=0;this.greenShownAt=null;this.contacts.clear();
    document.body.classList.remove("camera-locked","driving");
    this.clearReplayPresentation();
    this.skidMarks?.breakPaths();
    this.releaseRaceClone(this.player);this.releaseRaceClone(this.aiCar);
    this.player=this.cloneCar(source,-2.85);
    this.aiCar=this.cloneCar(quick?.model||source,2.85);trimOpponentInterior(this.aiCar);
    this.engineFailureFX?.[0]?.prepare(this.player);this.engineFailureFX?.[1]?.prepare(this.aiCar);if(this.audio.ctx)failureBuffer(this.audio.ctx);
    this.playerWheels=this.findWheels(this.player);
    this.aiWheels=this.findWheels(this.aiCar);
    this.playerDrivenWheels=this.drivenWheels(this.playerWheels);this.aiDrivenWheels=this.drivenWheels(this.aiWheels,this.aiProfile);
    // Independent AI body colour; never mutate saved garage paint.
    this.aiCar.traverse(obj=>{
      if(!obj.isMesh)return;
      const materials=Array.isArray(obj.material)?obj.material:[obj.material];
      const m2=materials.map(m=>{
        if(!m)return m;
        const cloned=m.clone();
        (this.aiCar.userData.raceOwnedMaterials||=new Set()).add(cloned);
        if(!isRacerResource(obj)&&cloned.color && /bodypaint|carpaint|metal|paint/i.test(m.name||""))
          cloned.color.set(quick?.rival.paint||"#b82036");
        return cloned;
      });
      obj.material=Array.isArray(obj.material)?m2:m2[0];
    });
    if(this.phase==="garage"){
      this.previousFog=this.scene.fog;
      this.previousBackground=this.scene.background;
      this.previousFov=this.camera.fov;this.previousEnvironmentIntensity=this.scene.environmentIntensity;this.previousClip=[this.camera.near,this.camera.far];
    }
    this.scene.fog=new THREE.FogExp2("#7d96ad",.0025);
    this.camera.near=.12;this.camera.far=350;this.camera.updateProjectionMatrix();this.cameraOrbitTime=0;this.cameraAnchor=null;
    this.atmosphere.last=-1;this.atmosphere.update(Date.now(),4);

    this.playerVehicle=newVehicle(enginePower(this.profile,this.engineMods),this.profile.drivetrain,this.tuning,this.raceDistance);
    this.conditionSource=this.networkDistance?null:source;this.conditionRecorded=false;this.conditionBuild={...this.engineMods};
    if(this.conditionSource)Object.assign(this.playerVehicle,this.getCondition(source,this.engineMods));
    this.aiVehicle=newVehicle(quick?quick.build.power:(this.profile.engine?.power||1)*(.94+Math.random()*.10),this.aiProfile.drivetrain,quick?.build.tuning,this.raceDistance);
    this.gripRun=(this.gripRun||0)+1;this.playerVehicle.gripSeed=this.gripRun;this.aiVehicle.gripSeed=this.gripRun+701;
    this.aiDelay=.30+Math.random()*.28;
    const tune=tuneVehicle(this.profile.drivetrain),roll=Math.random();
    const stageRpm=roll<.2?this.profile.launch.max+650:roll<.3?this.profile.launch.min-1000:(this.profile.launch.min+this.profile.launch.max)/2;
    this.aiStageThrottle=clamp((stageRpm-tune.idle)/(tune.limiter-tune.idle),0,1);this.aiShiftRpm=(this.aiProfile.shift.min+this.aiProfile.shift.max)/2;
    if(quick){const drive=rivalDriving(quick.rival,this.aiProfile);this.aiDelay=drive.delay;this.aiStageThrottle=drive.stageThrottle;this.aiShiftRpm=drive.shiftRpm;}
    this.phase="warmup";this.warmingBurnout=false;const readyControl=document.getElementById?.('warmup-ready');if(readyControl){readyControl.disabled=false;readyControl.textContent='READY TO RACE';}this.countdown=3.2;this.elapsed=0;this.throttle=false;this.throttleValue=0;this.steerInput=0;
    this.earlyThrottle=false;this.finishTime=0;this.aiFinishTime=0;this.steerInput=0;this.finishReplay=new FinishReplay(this.raceDistance);
    this.recycleAllSmoke();this.playerSmokeCredit=this.rivalSmokeCredit=0;
    this.ui.throttle.classList.remove("pressed");
    this.ui.race.hidden=false;this.ui.result.hidden=true;this.ui.signal.style.opacity="1";
    this.ui.robot.hidden=false;this.ui.robot.dataset.state="yellow1";this.ui.signal.hidden=true;
    this.ui.signal.dataset.signal="staging";this.ui.signal.textContent="WATCH THE LIGHTS";
    this.ui.player.style.width="0%";this.ui.opponent.style.width="0%";
    this.ui.timer.textContent="0.00";this.ui.compactTimer.textContent="0.00";this.ui.speed.textContent="0";
    this.ui.distance.textContent="0";this.ui.gear.textContent="1";
    this.ui.rpm.textContent=String(this.playerVehicle.rpm);
    this.ui.camera.textContent="CAMERA: "+this.cameraMode.toUpperCase()+" ↻";
    this.ui.zoom.value=String(this.cameraDistance);this.ui.height.value=String(this.cameraHeight);
    this.garageObjects.forEach(o=>o.visible=false);
    this.getCar().visible=false;
    this.track.visible=true;this.controls.enabled=false;
    document.body.classList.add("in-race");
    this.presentedLamp=null;this.treeBulbs.forEach(b=>b.material.emissive.set("#231509"));
    this.updateGauge(this.playerVehicle.rpm);this.updateSpeedometer(0,1);
    this.frameCamera(.5,true);
    this.updateShiftButton();
    this.notice("Rev and tap LAUNCH to warm tyres; use every gear, then tap READY TO RACE.");
  }
  cloneCar(source,x){
    const car=new THREE.Group();
    const pivot=new THREE.Group();
    const clone=source.clone(true);
    const engine=clone.getObjectByName('EngineBayMount')||clone.getObjectByName('EngineAssembly');if(engine)engine.visible=false;
    clone.getObjectByName('EngineStorage')?.removeFromParent();
    clone.visible=true;
    // Preserve GLB's normalized transform; rotate the enclosing pivot only.
    pivot.rotation.y=Math.PI;
    pivot.add(clone);car.add(pivot);
    const shadow=new THREE.Mesh(new THREE.CircleGeometry(1,28),new THREE.MeshBasicMaterial({
      color:0x101319,transparent:true,opacity:.42,depthWrite:false}));
    shadow.rotation.x=-Math.PI/2;shadow.scale.set(1.2,2.5,1);
    shadow.position.y=.08;car.add(shadow);car.userData.raceShadow=shadow;
    car.position.set(x,0,4);this.track.add(car);
    groundVehicle(car,.06);
    shadow.position.y=.054-car.position.y;
    stageFrontBumper(car,pivot);
    prepareBodyMotion(car,pivot);
    const wheels=this.findWheels(car);car.updateWorldMatrix(true,true);for(const w of wheels)w.userData.gripSide=car.worldToLocal(w.getWorldPosition(new THREE.Vector3())).x<0?-1:1;
    prepareFrontSteering(car,wheels);
    return car;
  }
  findWheels(vehicle){
    const wheels=[];vehicle.traverse(node=>{if(node.name.startsWith('WheelSpin_')&&node.userData.spinAxis)wheels.push(node);});return wheels;
  }
  recordWorkshopCondition(completed=false){
    if(!this.conditionSource||this.conditionRecorded||!this.playerVehicle)return;
    this.conditionRecorded=true;this.onCondition(this.conditionSource,this.conditionBuild,this.playerVehicle,{completed:completed&&!!this.finishTime,driven:!!this.playerVehicle.started});
  }
  exit(){
    this.clearQuickRival();
    this.recycleAllSmoke();
    this.engineFailureFX?.forEach(fx=>fx.clear());
    this.recordWorkshopCondition(this.phase==='complete');
    this.clearReplayPresentation();
    this.skidMarks?.clear();this.gripRun=0;
    document.getElementById?.('warmup-controls')?.setAttribute('hidden','');document.getElementById?.('tyre-heat-meter')?.setAttribute('hidden','');this.warmingBurnout=false;
    this.phase="garage";this.throttle=false;this.steerInput=0;this.finishReplay=null;this.contacts.clear();this.rivalAudio?.stop();this.rivalAudio?.clearEngine();this.rivalAudio=null;
    this.ui.race.hidden=true;document.body.classList.remove("in-race","driving","camera-locked","perfect-shift-window");
    this.track.visible=false;this.audio.stop();this.releaseRaceClone(this.player);this.releaseRaceClone(this.aiCar);this.player=this.aiCar=null;
    if(this.previousFog)this.scene.fog=this.previousFog;
    if(this.previousBackground)this.scene.background=this.previousBackground;
    if(this.previousEnvironmentIntensity!=null)this.scene.environmentIntensity=this.previousEnvironmentIntensity;
    if(this.previousClip)[this.camera.near,this.camera.far]=this.previousClip;
    this.camera.clearViewOffset();
    this.camera.fov=this.previousFov||42;this.camera.updateProjectionMatrix();
    this.garageObjects.forEach(o=>o.visible=true);
    if(this.getCar())this.getCar().visible=true;
    this.controls.enabled=true;
    if(!restoreGarageView(this.camera,this.controls)){this.camera.position.set(...(window.innerWidth<700?[8.6,1.9,7.4]:[6.3,1.6,5.6]));this.controls.target.set(0,window.innerWidth<700?.65:.75,0);this.controls.update();}
  }
  launch(kind){
    if(this.playerVehicle.started)return;
    this.audio.lockLaunchTone(this.playerVehicle.rpm,this.throttle?this.throttleValue:0);
    beginLaunch(this.playerVehicle,kind,this.profile?.traction,this.elapsed);
    this.audio.tyreSqueal(this.playerVehicle.lastTyreFeedback);
    if(kind==="perfect"){this.showSignal("PERFECT LAUNCH!","go");}
    else if(kind==="spin"){this.showSignal("WHEELSPIN!","spin");}
    else if(kind==="bog"){this.showSignal("LOW REVS","late");}
    else {this.showSignal("SLOW REACTION","late");}
    this.notice(kind==="perfect"?"Perfect grip!":kind==="spin"?"Wheelspin — revs too high.":kind==="bog"?"Low revs — engine bogged.":"Late launch.");
    this.updateShiftButton();
    this.launchMessageUntil=this.elapsed+1.25;
  }
  readyToRace(){
    if(engineBlown(this.playerVehicle)){this.notice(engineFailureMessage(this.playerVehicle));return;}
    if(this.networkWarmupReady?.())return;
    if(this.phase!=='warmup')return;
    this.skidMarks?.breakPaths();
    this.audio.stopBurnout?.();const heat=this.playerVehicle.tyreHeat||0;
    const gripSeed=this.playerVehicle.gripSeed,gripAttempt=this.playerVehicle.gripAttempt;
    const condition={engineBlown:this.playerVehicle.engineBlown,engineFailure:this.playerVehicle.engineFailure,engineHealth:this.playerVehicle.engineHealth,engineHeat:this.playerVehicle.engineHeat,engineLimiterSeconds:this.playerVehicle.engineLimiterSeconds,enginePeakHeat:this.playerVehicle.enginePeakHeat,engineAbuseTime:this.playerVehicle.engineAbuseTime,serviceCooling:this.playerVehicle.serviceCooling,serviceTurbocharged:this.playerVehicle.serviceTurbocharged,serviceClutch:this.playerVehicle.serviceClutch,serviceGearbox:this.playerVehicle.serviceGearbox,serviceTyres:this.playerVehicle.serviceTyres};this.playerVehicle=newVehicle(enginePower(this.profile,this.engineMods),this.profile.drivetrain,this.tuning,this.raceDistance);Object.assign(this.playerVehicle,{...condition,tyreHeat:heat,gripSeed,gripAttempt});
    this.throttle=false;this.throttleValue=0;this.warmingBurnout=false;this.greenShownAt=null;this.ui.throttle.classList.remove('pressed');this.phase='countdown';this.countdown=3.2;this.elapsed=0;this.clock.reset();
  }
  showSignal(message,type) {
    this.ui.signal.textContent=message;this.ui.signal.dataset.signal=type;
    this.ui.signal.style.opacity="1";
  }
  updateShiftButton(){
    if(this.phase==='warmup'){const gear=this.playerVehicle?.gear||1,max=(this.playerVehicle?.tune?.gears?.length||2)-1;this.ui.shift.textContent=!this.warmingBurnout?'LAUNCH':gear<max?'SHIFT ▲':'GEAR '+max;this.ui.shift.disabled=!!this.warmingBurnout&&gear>=max;return;}
    const waiting=!this.playerVehicle?.started,top=!waiting&&this.playerVehicle.gear>=this.playerVehicle.tune.gears.length-1;
    this.ui.shift.textContent=waiting?'LAUNCH':this.manual?(top?'TOP GEAR':'SHIFT ▲'):'AUTO';
    this.ui.shift.disabled=!!this.finishTime||(waiting?this.phase!=="running":!this.manual||top);
  }
  markFramePresented(now=performance.now()){
    if(this.phase==='running'&&!this.playerVehicle?.started&&this.greenShownAt==null)this.greenShownAt=now;
  }
  shiftGear(inputNow=performance.now()){
    if(this.phase==='warmup'){if(!this.warmingBurnout){this.warmingBurnout=true;return;}const from=this.playerVehicle.rpm;if(warmupShift(this.playerVehicle,this.profile.shift))this.audio.gearChange(from,this.playerVehicle.rpm,this.profile.factoryGearbox==='dsg');return;}
    if(this.phase!=="running"||this.finishTime)return;
    if(!this.playerVehicle.started){
      const reaction=this.greenShownAt==null?this.elapsed:Math.max(0,(inputNow-this.greenShownAt)/1000);
      this.launch(launchQuality(this.playerVehicle.rpm,reaction,this.profile));return;
    }
    if(!this.manual)return;
    const q=shift(this.playerVehicle,true,this.profile.shift.min,this.profile.shift.max,this.profile.traction);
    if(q==="busy"){this.queuedShiftUntil=this.elapsed+.12;return;}
    this.queuedShiftUntil=0;
    if(q!=="max")this.audio.gearChange(this.playerVehicle.shiftFromRpm,this.playerVehicle.rpm,this.profile.factoryGearbox==='dsg');
    if(q==="perfect"){
      this.audio.tyreSqueal(this.playerVehicle.lastTyreFeedback);
      this.showSignal("PERFECT SHIFT!","go");this.launchMessageUntil=this.elapsed+.75;
      this.notice("Perfect shift — boost!");
    }else if(q!=="max") {
      this.ui.tachHint.textContent=q==="early"?"EARLY SHIFT":q==="late"?"LATE SHIFT":"SHIFT!";
    }
  }
  updateGauge(rpm) {
    const profile=this.profile||vehicleProfile();
    const launch=!this.playerVehicle?.started&&!(this.phase==='warmup'&&this.warmingBurnout);
    const range=launch?profile.launch:profile.shift;
    this.ui.tach.style.transform="translateX(-50%) rotate("+rpmAngle(rpm,profile.tach.maxRpm).toFixed(2)+"deg)";
    const readout=(rpm/1000).toFixed(1);if(this.ui.tachReadout.textContent!==readout)this.ui.tachReadout.textContent=readout;
    if(this.bandMode!==launch){this.dial?.setBand(range.min,range.max);this.bandMode=launch;}
    const top=!launch&&this.playerVehicle?.gear>=this.playerVehicle?.tune?.gears?.length-1;
    const perfect=!top&&rpm>=range.min&&rpm<=range.max;
    this.ui.tachHint.textContent=launch?(perfect?'HOLD REVS · LAUNCH ON GREEN':rpm>range.max?'EASE THROTTLE':'BUILD LAUNCH REVS'):
      top?'TOP GEAR':perfect?'PERFECT SHIFT':rpm>range.max?'SHIFT NOW':'POWER BAND';
    if(this.phase==='warmup'&&this.warmingBurnout&&this.playerVehicle.stagingFeedbackLeft>0){const quality=this.playerVehicle.shiftQuality;this.ui.tachHint.textContent=quality==='perfect'?'PERFECT SHIFT ✓':quality==='early'?'EARLY SHIFT':'LATE SHIFT';}
    this.ui.shift.classList.toggle("ideal",!launch&&perfect);
    this.ui.shift.classList.toggle("shift-ready",!launch&&!top&&rpm>=range.min);
    document.body.classList.toggle("perfect-shift-window",!launch&&perfect);
    this.ui.tachHint.dataset.zone=perfect?'perfect':rpm>range.max?'late':'normal';
    const legend=document.getElementById('tach-legend');
    if(legend)legend.textContent=launch?'GREEN = LAUNCH REVS':'GREEN = PRECISE SHIFT';
  }
  updateSpeedometer(kmh,gear){
    const needle=document.getElementById('speed-needle'),readout=document.getElementById('speed-readout');
    if(needle)needle.style.transform='translateX(-50%) rotate('+rpmAngle(kmh,this.profile.speedometer?.maxKmh||240).toFixed(2)+'deg)';
    if(readout){const value=String(Math.round(kmh));if(readout.textContent!==value)readout.textContent=value;}
    const display=document.getElementById('cluster-gear');if(display&&display.textContent!=='GEAR '+gear)display.textContent='GEAR '+gear;
  }
  drivenWheels(wheels,profile=this.profile){
    const sorted=[...wheels].sort((a,b)=>a.getWorldPosition(new THREE.Vector3()).z-b.getWorldPosition(new THREE.Vector3()).z);
    const axle=profile.traction?.drivenAxle||'front';
    return new Set(axle==='all'?sorted:axle==='rear'?sorted.slice(-2):sorted.slice(0,2));
  }
  recycleSmoke(p){p.mesh.removeFromParent();if(p.mesh.isSprite){(this.smokePool||=[]).push(p);}else{p.mesh.geometry?.dispose();p.mesh.material.dispose();}}
  recycleAllSmoke(){for(const p of this.smoke||[])this.recycleSmoke(p);this.smoke=[];}
  makeSmoke(amount=1,rival=false,density=0) {
    if(!this.smokeTexture){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const ctx=canvas.getContext('2d');
      const gradient=ctx.createRadialGradient(32,32,2,32,32,31);
      if(gradient){gradient.addColorStop(0,'rgba(225,230,235,.65)');gradient.addColorStop(.45,'rgba(210,218,223,.30)');gradient.addColorStop(1,'rgba(210,218,223,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);}
      this.smokeTexture=new THREE.CanvasTexture(canvas);
    }
    const car=rival?this.aiCar:this.player;const wheels=rival?this.aiDrivenWheels:(this.playerDrivenWheels||this.drivenWheels(this.playerWheels));const vehicle=rival?this.aiVehicle:this.playerVehicle;const driven=[...(wheels||[])].filter(w=>!vehicle?.gripMode||wheelSlip(vehicle,w.userData.gripSide)>.15).map(w=>w.getWorldPosition(new THREE.Vector3()));
    for(let j=0;j<amount;j++){
      const particle=(this.smokePool||=[]).pop()||{mesh:new THREE.Sprite(new THREE.SpriteMaterial({map:this.smokeTexture,color:0xd7dce0,transparent:true,opacity:.22,depthWrite:false}))};
      const mesh=particle.mesh,material=mesh.material;const key=rival?'rivalSmokeWheel':'playerSmokeWheel';this[key]=(this[key]||0)+1;const wheel=driven[(this[key]-1)%driven.length];
      const position=wheel||new THREE.Vector3(car.position.x+(Math.random()-.5)*1.4,.1,car.position.z-1.2);
      mesh.position.copy(this.track.worldToLocal(position.clone()));mesh.position.y=.14;mesh.position.z+=.12;
      const heavy=density>0;
      const lifetime=heavy?1.65+Math.min(1.1,density*.42):1.25;
      const opacity=heavy?Math.min(.56,.27+density*.105):.25;
      mesh.scale.setScalar(heavy?.62+density*.20+Math.random()*.24:.4+Math.random()*.2);material.opacity=opacity;
      this.track.add(mesh);Object.assign(particle,{life:0,lifetime,opacity,heavy,rival});this.smoke.push(particle);
    }
  }
  tick(dt){
    if(this.phase==="garage"||this.phase==="complete")return;
    if(this.phase==="replay"){this.starter?.update(dt,this);if(this.advanceFinishReplay(dt))return;this.phase="running";this.finish();return;}
    this.clock.advance(dt,step=>this.simulate(step));
    if(this.phase!=="replay")this.present(dt);
  }
  simulate(dt){
    if(this.phase==="complete"||this.phase==="replay")return;
    if(this.phase==='warmup'){advanceWarmup(this.playerVehicle,dt,this.throttle?this.throttleValue:0,this.warmingBurnout,this.profile.traction);advanceWarmup(this.aiVehicle,dt,0,false);return;}
    if(this.aiVehicle&&!this.aiVehicle.started)advanceFreeRev(this.aiVehicle,dt,this.aiStageThrottle??.55);
    if(this.phase==="countdown"){
      advanceFreeRev(this.playerVehicle,dt,this.throttle?this.throttleValue:0);
      this.countdown-=dt;
      if(this.countdown<=0){
        this.phase="running";this.showSignal("GO!","go");
        this.updateShiftButton();
      }
      return;
    }
    this.elapsed+=dt;
    const p=this.playerVehicle,a=this.aiVehicle;
    if(this.finishTime)brakeRunout(p,dt);if(this.aiFinishTime)brakeRunout(a,dt);
    advanceSteering(p,dt,this.steerInput||0);
    if(this.queuedShiftUntil){
      if(this.elapsed>this.queuedShiftUntil||!this.manual)this.queuedShiftUntil=0;
      else if(p.shiftBlend<=0)this.shiftGear();
    }
    if(!p.started)advanceFreeRev(p,dt,this.throttle?this.throttleValue:0);
    if(p.started&&!this.finishTime){
      const previousGear=p.gear;advanceVehicle(p,dt,this.throttle?this.throttleValue:0,!this.manual);
      if(p.gear!==previousGear)this.audio.gearChange(this.playerVehicle.shiftFromRpm,this.playerVehicle.rpm,this.profile.factoryGearbox==='dsg');
      if(p.distance>=(this.raceDistance||QUARTER_MILE)){
        this.finishTime=p.stats?.finished&&Number.isFinite(p.stats.raceET)&&p.stats.limit===(this.raceDistance||QUARTER_MILE)?p.stats.raceET:this.elapsed-(p.distance-(this.raceDistance||QUARTER_MILE))/Math.max(1,p.speed);
        this.throttle=false;this.throttleValue=0;this.queuedShiftUntil=0;
      }
    }
    if(this.elapsed>=this.aiDelay&&!a.started){
      const rivalProfile=this.aiProfile||this.profile;beginLaunch(a,launchQuality(a.rpm,this.aiDelay,rivalProfile),rivalProfile.traction,Math.max(0,this.elapsed-dt));
      this.rivalAudio?.tyreSqueal(a.lastTyreFeedback);
    }
    if(a.started&&!this.aiFinishTime){
      const rivalProfile=this.aiProfile||this.profile;if(a.rpm>=(this.aiShiftRpm??(rivalProfile.shift.min+rivalProfile.shift.max)/2)){
        const q=shift(a,true,rivalProfile.shift.min,rivalProfile.shift.max,rivalProfile.traction);
        if(q!=='max'&&q!=='busy'){this.rivalAudio?.gearChange(a.shiftFromRpm,a.rpm,rivalProfile.factoryGearbox==='dsg');this.rivalAudio?.tyreSqueal(a.lastTyreFeedback);}
      }
      advanceVehicle(a,dt,1,false);
      if(a.distance>=(this.raceDistance||QUARTER_MILE)){
        this.aiFinishTime=a.stats?.finished&&Number.isFinite(a.stats.raceET)&&a.stats.limit===(this.raceDistance||QUARTER_MILE)?a.stats.raceET:this.elapsed-(a.distance-(this.raceDistance||QUARTER_MILE))/Math.max(1,a.speed);

      }
    }
    const pDone=(this.finishTime||engineBlown(p))&&p.speed===0,aDone=(this.aiFinishTime||engineBlown(a))&&a.speed===0;
    if(this.elapsed>(this.raceDistance===LONG_RACE?90:60)){this.finish();return;}
    if(pDone&&aDone||pDone&&!this.aiFinishTime&&this.elapsed-this.finishTime>(this.raceDistance===LONG_RACE?25:15)||aDone&&!p.started&&this.elapsed-this.aiFinishTime>3)this.finish();
  }
  present(dt){
    const p=this.playerVehicle,a=this.aiVehicle,sound=this.networkAudioVehicle||p;
    const warmup=document.getElementById?.('warmup-controls');if(warmup)warmup.hidden=this.phase!=='warmup';
    const heatMeter=document.getElementById?.('tyre-heat-meter');if(heatMeter){heatMeter.hidden=this.phase!=='warmup';const heat=Math.round(Math.max(0,Math.min(100,p.tyreHeat||0)));const fill=document.getElementById('tyre-heat-fill');if(fill)fill.style.width=heat+'%';const value=document.getElementById('tyre-heat-value');if(value)value.textContent=heat+'%';heatMeter.setAttribute('aria-valuenow',String(heat));heatMeter.dataset.brake=p.handbrake?'on':'off';}
    this.atmosphere?.update(Date.now(),4-p.distance);this.starter?.update(dt,this);
    updateBodyMotion(this.player,dt,{throttle:this.throttle?this.throttleValue:0,speed:p.speed,started:p.started,shifting:p.shiftBlend>0});
    updateBodyMotion(this.aiCar,dt,{throttle:a.started?1:.55,speed:a.speed,started:a.started,shifting:a.shiftBlend>0});
    this.presentRivalAudio();
    this.audio.updateBurnout?.(sound,this.phase==='warmup'&&!this.networkPaused);
    document.body.classList.toggle('driving',this.phase==='running'&&p.started);
    document.body.classList.toggle('camera-locked',!!this.cameraLocked);
    const lamp=launchLampState(this.countdown,this.phase);
    this.ui.robot.hidden=this.phase==='warmup'||this.phase==='complete'||this.phase==='garage'||p.started&&this.elapsed>1.3;
    const lampChanged=this.ui.robot.dataset.state!==lamp||this.presentedLamp!==lamp;this.presentedLamp=lamp;this.ui.robot.dataset.state=lamp;
    if(lampChanged)this.ui.robot.setAttribute('aria-label',lamp==='green'?'Green: launch':lamp==='ready'?'Both yellows: arms raised':lamp==='yellow1'?'First yellow: right lane ready':'Second yellow: left lane ready');
    const bulbs=launchBulbs(lamp);if(lampChanged)this.treeBulbs.forEach((bulb,i)=>bulb.material.emissive.set(bulbs[i]?(i===2?'#21ff71':'#ffae18'):'#27180d'));
    // Reposition during staging as well, including multiplayer rematches.
    const warming=this.phase==='warmup';
    this.player.position.x=-2.85+(warming?p.stagingLateral||0:(p.worldX||0)+(p.launchLateral||0));this.aiCar.position.x=2.85+(warming?a.stagingLateral||0:(a.worldX||0)+(a.launchLateral||0));
    if(this.player.rotation)this.player.rotation.y=warming?p.stagingYaw||0:-(p.worldYaw||0)*Math.PI/180;
    if(this.aiCar.rotation)this.aiCar.rotation.y=warming?a.stagingYaw||0:-(a.worldYaw||0)*Math.PI/180;
    setFrontSteering(this.player,warming?burnoutCountersteer(p.stagingYaw):p.steerVisual||0);
    setFrontSteering(this.aiCar,burnoutCountersteer(warming?a.stagingYaw:a.launchYaw));
    placeOnStrip(this.player,p.distance+(this.phase==='warmup'?p.stagingOffset||0:0));placeOnStrip(this.aiCar,a.distance+(this.phase==='warmup'?a.stagingOffset||0:0));
    if(!this.networkPaused){const failed=this.engineFailureFX?.[0]?.tick(dt,this.player,p,this.audio,null,this.notice);this.engineFailureFX?.[1]?.tick(dt,this.aiCar,a,this.rivalAudio);if(failed)this.recordWorkshopCondition(false);}
    this.ui.signal.hidden=this.phase==='warmup'||this.phase==='countdown'||!p.started;
    if(!this.networkPaused){this.skidMarks?.update(this.player,this.playerDrivenWheels,p,this.phase);this.skidMarks?.update(this.aiCar,this.aiDrivenWheels,a,this.phase);}else this.skidMarks?.breakPaths();

    if(this.phase==="countdown"){
      const n=Math.ceil(this.countdown);

      const rpm=p.rpm;this.updateGauge(rpm);this.ui.rpm.textContent=String(Math.round(rpm));
      this.audio.tick(sound.rpm,this.throttle?this.throttleValue:0,!this.networkPaused&&!engineBlown(p));
      this.showSignal(n===4?"STAGE":String(Math.max(1,n)),"staging");this.frameCamera(dt);return;
    }

    if(this.ui.signal.style.opacity!=="0"&&this.elapsed>(this.launchMessageUntil||1.1))this.ui.signal.style.opacity="0";

    for(const wheel of this.playerWheels)spinWheel(wheel,p.speed*dt+(this.phase==='warmup'?(p.stagingSpeed||0)*dt:0),p.tyreSpinLeft>0&&this.playerDrivenWheels?.has(wheel)?(p.burnoutSpin||24)*dt*wheelSlip(p,wheel.userData.gripSide):0);
    for(const wheel of this.aiWheels)spinWheel(wheel,a.speed*dt+(this.phase==='warmup'?(a.stagingSpeed||0)*dt:0),a.tyreSpinLeft>0&&this.aiDrivenWheels?.has(wheel)?(a.burnoutSpin||18)*dt*wheelSlip(a,wheel.userData.gripSide):0);
    // The shell pitches independently; the grounded wheel rigs remain fixed.
    if(warming){
      // Fixed emission credits avoid losing smoke at low mobile frame rates.
      // Bound each lane to 36 sprites so even two tuned cars remain affordable.
      for(const [v,rival,key] of [[p,false,'playerSmokeCredit'],[a,true,'rivalSmokeCredit']]){
        const density=Math.max(0,Math.min(3,v.smokeLevel||0));
        if(v.smokeLeft<=0||density===0){this[key]=0;continue;}
        this[key]=(this[key]||0)+dt*(10+22*density);
        const amount=Math.min(5,Math.floor(this[key]));this[key]-=amount;
        const available=Math.max(0,72-this.smoke.length);
        const ownAvailable=Math.max(0,36-this.smoke.filter(s=>s.rival===rival).length);
        const count=Math.min(amount,available,ownAvailable);
        if(count)this.makeSmoke(count,rival,density);
      }
    }else{
      this.playerSmokeCredit=this.rivalSmokeCredit=0;
      if(p.smokeLeft>0&&this.smoke.length<28&&Math.random()<Math.min(1,dt*24*(p.smokeLevel||.5)))this.makeSmoke(1);
    }
    for(let i=this.smoke.length-1;i>=0;i--){
      const particle=this.smoke[i];particle.life+=dt;
      particle.mesh.position.y+=dt*(particle.heavy?.58:.42);if(particle.heavy)particle.mesh.position.z+=dt*.38;
      particle.mesh.scale.multiplyScalar(1+dt*(particle.heavy?1.0:.8));
      const lifetime=particle.lifetime||1.25;
      particle.mesh.material.opacity=(particle.opacity||.25)*Math.max(0,1-particle.life/lifetime);
      if(particle.life>lifetime){this.recycleSmoke(particle);this.smoke.splice(i,1);}
    }
    this.updateShiftButton();this.updateGauge(p.rpm);this.ui.rpm.textContent=String(Math.round(p.rpm));const conditionLabel=document.getElementById('race-engine-condition');if(conditionLabel){const health=Math.round(p.engineHealth??100),heat=Math.round(p.engineHeat??78);conditionLabel.textContent=engineBlown(p)?engineFailureMessage(p):health+'% · '+heat+'°C';conditionLabel.style.color=health<85||heat>108?'#ff925b':'';}
    const displaySpeed=(this.phase==='warmup'?p.stagingSpeed||0:p.speed)*3.6;this.ui.speed.textContent=String(Math.round(displaySpeed));
    this.updateSpeedometer(displaySpeed,p.gear);this.ui.gear.textContent=String(p.gear);
    this.ui.timer.textContent=(this.finishTime||this.elapsed).toFixed(2);
    this.ui.compactTimer.textContent=this.ui.timer.textContent;
    this.ui.distance.textContent=String(Math.floor(Math.min(this.raceDistance||QUARTER_MILE,p.distance)));
    this.ui.player.style.width=(Math.min(1,p.distance/(this.raceDistance||QUARTER_MILE))*100).toFixed(2)+"%";
    this.ui.opponent.style.width=(Math.min(1,a.distance/(this.raceDistance||QUARTER_MILE))*100).toFixed(2)+"%";
    this.audio.tick(sound.rpm,this.throttle?this.throttleValue:0,!engineBlown(p)&&this.phase!=="complete"&&(!this.finishTime||p.speed>0)&&!this.networkPaused,sound.speed);
    if(this.phase==="running"&&!this.networkPaused&&!this.networkReplay)this.finishReplay?.record(dt,p,a);
    this.frameCamera(dt);
  }
  clearReplayPresentation(){
    document.body.classList.remove('finish-replay-active');
    const strip=document.getElementById('finish-replay-label');if(strip)strip.hidden=true;
    const winner=document.getElementById('finish-replay-winner');if(winner)winner.textContent='';
    this.replayWinner=null;this.replayWinnerShown='';
  }
  startReplayPresentation(winner){
    this.clearReplayPresentation();this.replayWinner=winner;
    document.body.classList.add('finish-replay-active');
    this.ui.signal.hidden=true;
    const strip=document.getElementById('finish-replay-label');if(strip)strip.hidden=false;
  }
  advanceFinishReplay(dt){
    const frame=this.finishReplay?.sample(dt);if(!frame){if(this.player&&this.playerVehicle){placeOnStrip(this.player,this.playerVehicle.distance);placeOnStrip(this.aiCar,this.aiVehicle.distance);this.player.position.x=-2.85+(this.playerVehicle.lateral||0);this.aiCar.position.x=2.85+(this.aiVehicle.lateral||0);}return false;}
    for(const [car,pose] of [[this.player,frame.p],[this.aiCar,frame.a]]){placeOnStrip(car,pose.distance);car.position.x=(car===this.player?-2.85:2.85)+pose.lateral;}
    for(const wheel of this.playerWheels||[])spinWheel(wheel,frame.p.speed*dt*FINISH_REPLAY_RATE,0);
    for(const wheel of this.aiWheels||[])spinWheel(wheel,frame.a.speed*dt*FINISH_REPLAY_RATE,0);
    const z=4-(this.raceDistance||QUARTER_MILE);this.camera.position.set(16,3.1,z+1.5);this.camera.lookAt(0,.85,z);this.camera.fov=58;this.camera.clearViewOffset();this.camera.updateProjectionMatrix();
    this.ui.signal.hidden=true;
    const label=replayWinnerLabel(frame,this.raceDistance||QUARTER_MILE,this.replayWinner);
    if(label&&!this.replayWinnerShown){this.replayWinnerShown=label;const winner=document.getElementById('finish-replay-winner');if(winner)winner.textContent=label;}
    return true;
  }
  frameCamera(dt,teleport=false){
    if(!this.player)return;
    const z=this.player.position.z, x=this.player.position.x;
    const speed=this.playerVehicle?.speed||0;
    const y=clamp(this.cameraHeight+this.cameraPitch,.65,6.5);
    const mode=this.cameraMode;
    const distance=this.cameraDistance+clamp(speed/55,0,1)*.6;
    let target=new THREE.Vector3(x,.95,z-2.7);
    let desired;
    if(mode==="side") desired=new THREE.Vector3(x+distance,y,z+2.2);
    else if(mode==="hood"){
      desired=new THREE.Vector3(x,1.45,z-1.3);target=new THREE.Vector3(x,1.3,z-15);
    }
    else if(mode==="cinematic"){
      desired=new THREE.Vector3(x-distance*.85,y+1.4,z+distance*.48);
    }else {
      desired=new THREE.Vector3(x+distance*Math.sin(this.cameraYaw),
        y,z+distance*Math.cos(this.cameraYaw));
    }
    if(this.cameraMode==='drone'||this.cameraMode==='auto'){
      if(!this.cameraLocked&&!this.networkPaused)this.cameraOrbitTime=(this.cameraOrbitTime||0)+Math.max(0,Math.min(.2,dt));
      const pose=dronePose({player:this.player.position,opponent:this.aiCar?.position,time:this.cameraOrbitTime||0,yaw:this.cameraYaw,distance:this.cameraDistance,height:this.cameraHeight});
      desired=new THREE.Vector3(...pose.position);target=new THREE.Vector3(...pose.target);
    }
    // Follow the player's translation in every view. Smooth only the camera's
    // relative offset: chasing a moving world target makes fast cars surge back
    // and forth, and anchoring to the opponent transmits packet corrections.
    const anchor=new THREE.Vector3(x,1,z);
    if(this.cameraAnchor&&!teleport){this.camera.position.x+=anchor.x-this.cameraAnchor.x;this.camera.position.y+=anchor.y-this.cameraAnchor.y;this.camera.position.z+=anchor.z-this.cameraAnchor.z;}
    this.cameraAnchor=anchor;
    // The nearest house fences start outside this corridor. Poles are visual
    // scenery and never push the camera or trigger expensive scene raycasts.
    desired.x=clamp(desired.x,-12,12);
    const smoothing=teleport?1:1-Math.exp(-dt*8);
    this.camera.position.lerp(desired,smoothing);this.camera.position.x=clamp(this.camera.position.x,-12,12);
    this.camera.lookAt(target);
    const fov=this.cameraMode==='drone'?(72)+Math.sin((this.cameraOrbitTime||0)*.17)*3:mode==="hood"?74:clamp(62+speed*.24,62,78);
    this.camera.fov+= (fov-this.camera.fov)*smoothing;
    // Keep the car above the bottom binnacle on portrait phones.
    const width=Math.max(1,Math.round(this.cameraSurface?.width||window.innerWidth)),height=Math.max(1,Math.round(this.cameraSurface?.height||window.innerHeight));
    // Keep the same vertical framing as portrait, with more road at the sides.
    this.camera.setViewOffset(width,height,0,height*.11,width,height);
    this.camera.updateProjectionMatrix();
  }
  finish(){
    if(this.phase==="complete")return;
    if(this.finishReplay?.start()){this.phase="replay";this.throttle=false;this.audio.stop();this.rivalAudio?.stop();this.startReplayPresentation(this.finishTime&&(!this.aiFinishTime||this.finishTime<this.aiFinishTime)?'p':this.aiFinishTime?'a':null);return;}
    this.clearReplayPresentation();
    this.phase="complete";this.recordWorkshopCondition(true);this.throttle=false;this.audio.stop();this.rivalAudio?.stop();
    this.ui.shift.classList.remove("ideal","shift-ready");
    document.body.classList.remove("perfect-shift-window","driving");
    this.ui.throttle.classList.remove("pressed");
    renderTimeSlip(document.getElementById('race-time-slip'),this.playerVehicle?.stats,this.aiVehicle?.stats,[this.profile.name,this.aiName||'AI CHALLENGER']);
    if(this.finishTime)this.saveBest(this.finishTime);
    const won=!!this.finishTime&&(!this.aiFinishTime||this.finishTime<this.aiFinishTime);
    const failure=document.getElementById('race-failure');if(failure){failure.hidden=!engineBlown(this.playerVehicle);failure.textContent=failure.hidden?'':engineFailureMessage(this.playerVehicle);}
    this.ui.result.hidden=false;
    this.ui.result.querySelector("[data-result-title]").textContent=
      !this.finishTime?"RACE ENDED":won?"YOU WIN!":"RACE COMPLETE";
    this.ui.result.querySelector("[data-result-player]").textContent=this.finishTime?this.finishTime.toFixed(3)+"s":"DNF";
    this.ui.result.querySelector("[data-result-ai]").textContent=this.aiFinishTime?this.aiFinishTime.toFixed(3)+"s":"DNF";
  }
}
