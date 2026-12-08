import {applyEngineModel} from './garage/engineModels.js';
import {loadEngineReplica} from './garage/engineReplicas.js';
import {engineVisualId} from './garage/stockEngineCatalog.js';
import {applyLivery} from './garage/liveryProjection.js';
import {validateLivery} from '/liverySchema.js';
// Private free-roam transport; positional snapshots use the existing game server.
// Media is relayed transiently only within the private room; no recording or storage.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {catalogVehicle,vehicleProfile} from './world-vehicles.js';
import {privateCarEntry} from './world-private-catalog.js';
import {loadPrivateCar,disposePrivateCar} from './world-private-cars.js';
import {drivingAudioProfile} from '/drivingAudio.js';
import {WorldPeerEngine,createRelayCapture,createRelayOutput} from './world-audio.js';
import {installVehicleLights} from './world-festival.js';
import {terrainHeight,terrainPose} from './world-offroad.js';
import {bikeEntry,bikeProfile,loadBike,spinBike,steerBike,bikeLean,updateBikeRider,disposeBike} from './world-bikes.js';
import {enhanceMaterials} from '/world.js';
import {rigWheels,groundVehicle,prepareFrontSteering,setFrontSteering,spinWheel} from '/carDetails.js';
import {applyRims,tintRims} from './garage/customRims.js';
import {applyGolfParts} from './garage/golfParts.js';
import {applyModular} from './garage/modularGolf.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function proximity(local,remote){
 const distance=Math.hypot(local.x-remote.x,local.z-remote.z);
 const parked=local.speed<1.5&&remote.speed<1.5;
 const voice=parked?clamp((12-distance)/8,0,1):0,radio=clamp((22-distance)/18,0,1);
 return {distance,voice:voice*voice,radio:radio*radio};
}
export function createWorldOnline({scene,getPose,getConfig,onSpawn,shareRadioTrack,status,controls,engineOwner,onAudioWake}){
 const loader=new GLTFLoader(),peers=new Map(),clock=()=>performance.now();
 let room=null,joining=false,other=null,audioCtx=null,mic=null,radioTrack=null,voiceWanted=false,radioWanted=false,listen=true,joinedOnce=false,micPending=false,peerEngine=null,remoteEngineId=null,lastAudioUi=0,relayOutput=null,captureVoice=null,captureRadio=null,relayRange={voice:0,radio:0},lastVoiceAt=-Infinity,lastRadioAt=-Infinity,wantsOnline=false,dropped=false,rejoinTimer=null,attempt=0,connectionGeneration=0,lastPoseAt=-Infinity,lastSnapshotAt=-Infinity;
 const $=id=>document.getElementById(id),join=$('world-join'),voice=$('world-voice'),radio=$('world-share-radio'),hear=$('world-hear'),retry=$('world-audio-retry');
 function tell(s){status.textContent=s;}
 function buttons(){join.textContent=wantsOnline&&(dropped||joining||!room)?'CANCEL RECONNECT':room?'LEAVE ONLINE':'JOIN ONLINE';join.disabled=false;voice.disabled=!room||dropped||micPending;radio.disabled=hear.disabled=!room||dropped;retry.disabled=!room||dropped||!other;voice.textContent=voiceWanted?'MIC ON':'MIC OFF';radio.textContent=radioWanted?'RADIO SHARE ON':'RADIO SHARE OFF';hear.textContent=listen?'HEAR ON':'HEAR OFF';}
 function unlock(){const Ctor=window.AudioContext||window.webkitAudioContext;if(!Ctor)return;if(!audioCtx)audioCtx=new Ctor();audioCtx.resume().catch(()=>{});if(!relayOutput)relayOutput=createRelayOutput(audioCtx);}
 function stopMic(){captureVoice?.();captureVoice=null;mic?.stop();mic=null;voiceWanted=false;buttons();}
 function stopRadio(){captureRadio?.();captureRadio=null;radioTrack?.stop();radioTrack=null;radioWanted=false;buttons();}
 function disposePeer(p){if(p.privateCarRig){disposePrivateCar(p.privateCarRig);p.privateCarRig=null;p.model=null;p.wheels=[];}if(p.bikeRig){disposeBike(p.bikeRig);p.bikeRig=null;}p.lamps?.dispose();p.model?.removeFromParent();p.root.removeFromParent();p.label?.material.map.dispose();p.label?.material.dispose();(p.bikeRig?.assembly||p.model)?.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m?.dispose();}});}
 function createPeer(p){
  const root=new THREE.Group();root.position.set(p.pose.x,.07,p.pose.z);root.rotation.y=p.pose.heading;scene.add(root);
  const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.fillStyle='#111b23dd';x.fillRect(0,0,256,64);x.fillStyle='#e9c27d';x.font='bold 25px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText(p.config.name||'Racer',128,32,240);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const label=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false}));label.position.y=2.7;label.scale.set(3.8,.95,1);root.add(label);
  const q={...p,root,label,wheels:[],at:clock(),model:null};peers.set(p.id,q);const bike=bikeEntry(p.config.car),entry=bike||catalogVehicle(p.config.car);if(!entry)return;if(bike){loadBike(root,bike).then(rig=>{q.bikeRig=rig;if(peers.get(p.id)!==q){disposePeer(q);return;}q.label.position.y=2.2;q.lamps=installVehicleLights(root,rig.model,bike.length,{bike:true});q.lamps.set(q.pose.lightsOn!==false);}).catch(e=>{if(peers.get(p.id)===q)tell('Other motorcycle asset unavailable.');console.warn(e);});return;}
  if(privateCarEntry(p.config.car)){loadPrivateCar(root,entry).then(rig=>{q.model=rig.model;q.wheels=rig.wheels;q.privateCarRig=rig;if(peers.get(p.id)!==q){disposePeer(q);return;}prepareFrontSteering(root,q.wheels);q.lamps=installVehicleLights(root,rig.model,entry.length);q.lamps.set(q.pose.lightsOn!==false);}).catch(e=>{if(peers.get(p.id)===q)tell('Other private car asset unavailable.');console.warn(e);});return;}
  loader.load(entry.path,async g=>{if(peers.get(p.id)!==q)return;try{const model=g.scene,prepared=model.getObjectByName('ScraplinePreparedVehicle')||model.getObjectByName('GolfMk1BlackSnow');if(prepared)Object.assign(model.userData,prepared.userData);model.userData.vehicleId=p.config.car;enhanceMaterials(model);let b=new THREE.Box3().setFromObject(model),s=b.getSize(new THREE.Vector3());model.scale.multiplyScalar(entry.length/Math.max(.01,s.x,s.z));b=new THREE.Box3().setFromObject(model);const center=b.getCenter(new THREE.Vector3());model.position.set(-center.x,-b.min.y,-center.z);rigWheels(model);groundVehicle(model,.006);const paint=p.config.paint;
  model.traverse(o=>{if(o.isMesh){for(const m of Array.isArray(o.material)?o.material:[o.material])if(/bodypaint|body.paint|carpaint/i.test(m.name||''))m.color?.set(paint);}const n=o.name.toLowerCase();if(n.startsWith('headlights2_')||n.startsWith('headlights4_'))o.visible=n.startsWith('headlights4_')?p.config.fourLights:!p.config.fourLights;});
  applyRims(model,p.config.rimStyle,p.config.wheelDark);tintRims(model,p.config.wheelDark);applyGolfParts(model,p.config.bonnetStyle,p.config.interiorStyle,paint);applyModular(model,p.config.modular,paint);await loadEngineReplica(engineVisualId(p.config.car,p.config.engineMods));if(peers.get(p.id)!==q){model.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m?.dispose();}});return;}applyEngineModel(model,p.config.engineMods);if(p.config.liveryId){try{const response=await fetch('/api/liveries/'+p.config.liveryId);if(!response.ok)throw Error('Other car artwork unavailable');await applyLivery(model,validateLivery(await response.json()));if(peers.get(p.id)!==q)return;}catch(e){tell('Other car artwork could not load.');console.warn(e);}}
  const pivot=new THREE.Group();pivot.rotation.y=Math.PI;pivot.add(model);root.add(pivot);q.model=model;root.traverse(o=>{if(o.name.startsWith('WheelSpin_'))q.wheels.push(o);});groundVehicle(root,.07);prepareFrontSteering(root,q.wheels);q.lamps=installVehicleLights(root,model,entry.length);q.lamps.set(q.pose.lightsOn!==false);
  }catch(e){console.warn('Peer car unavailable',e);}},undefined,()=>tell('Other car asset unavailable.'));
 }
 function roster(list){if(!room||dropped||!Array.isArray(list))return;lastSnapshotAt=clock();const own=list.find(p=>p.id===room.sessionId);if(own&&!joinedOnce){joinedOnce=true;onSpawn(own.pose);sendPose(true);}
  const ids=new Set();for(const p of list){if(p.id===room.sessionId)continue;ids.add(p.id);let q=peers.get(p.id);if(q&&JSON.stringify(q.config)!==JSON.stringify(p.config)){disposePeer(q);peers.delete(p.id);q=null;}if(!q){createPeer(p);q=peers.get(p.id);}q.pose=p.pose;q.lamps?.set(p.pose.lightsOn!==false);q.connected=p.connected!==false;q.fresh=p.fresh!==false;if(q.connected&&q.fresh)q.at=clock();}
  for(const [id,p] of peers)if(!ids.has(id)){disposePeer(p);peers.delete(id);}
  const next=ids.values().next().value||null;if(next!==other){peerEngine?.clearEngine();peerEngine=null;remoteEngineId=null;other=next;if(next){tell('Nearby audio connected via game server.');}else{relayOutput?.levels(0,0,0);relayRange={voice:0,radio:0};}buttons();}
 }
 function clearPeers(){peerEngine?.clearEngine();peerEngine=null;remoteEngineId=null;other=null;for(const p of peers.values())disposePeer(p);peers.clear();}
 function cleanup(){wantsOnline=false;connectionGeneration++;clearTimeout(rejoinTimer);rejoinTimer=null;joining=false;dropped=false;attempt=0;silence();relayOutput?.dispose();relayOutput=null;room=null;joinedOnce=false;clearPeers();stopMic();stopRadio();buttons();}
 function send(type,data){
  if(!room||dropped||!wantsOnline)return false;
  try{room.send(type,data);return true;}catch(e){return false;}
 }
 function sendPose(force=false){if(!joinedOnce)return;const now=clock();if(!force&&now-lastPoseAt<100)return;const pose=getPose(),hidden=document.hidden;if(send('pose',{...pose,speed:hidden?0:pose.speed,throttle:hidden?0:pose.throttle,micOn:!hidden&&voiceWanted,radioOn:!hidden&&radioWanted}))lastPoseAt=now;}
 function bind(r,preserve){
  room=r;dropped=false;joining=false;attempt=0;joinedOnce=preserve;lastPoseAt=-Infinity;lastSnapshotAt=clock();
  r.reconnection.minUptime=0;r.reconnection.maxDelay=2000;r.reconnection.maxRetries=30;r.reconnection.maxEnqueuedMessages=0;
  r.onMessage('worldPlayers',list=>{if(room===r)roster(list);});
  r.onMessage('audioFrame',m=>{if(room!==r||dropped||m?.from!==other||!listen||document.hidden||!relayRange[m.kind])return;relayOutput?.receive(m.kind,m.data);if(m.kind==='voice')lastVoiceAt=clock();else if(m.kind==='radio')lastRadioAt=clock();});
  r.onDrop(()=>{if(room!==r||!wantsOnline)return;dropped=true;silence();buttons();tell('Connection interrupted · reconnecting automatically…');controls.textContent='RECONNECTING · your car is kept here';});
  r.onReconnect(()=>{if(room!==r||!wantsOnline)return;dropped=false;lastPoseAt=-Infinity;lastSnapshotAt=clock();sendPose(true);buttons();tell('Reconnected · continue driving');});
  r.onError(()=>{if(room===r&&wantsOnline)tell('Connection error · recovering if disconnected…');});
  r.onLeave(code=>{if(room!==r)return;room=null;dropped=true;silence();clearPeers();if(wantsOnline){tell('Connection closed ('+code+') · rejoining automatically…');scheduleRejoin();}else buttons();});
  buttons();tell(preserve?'Online restored · continue driving':'Online · waiting for friend');
  if(preserve)sendPose(true);
 }
 function scheduleRejoin(){
  if(!wantsOnline||room||joining||rejoinTimer)return;
  const delay=Math.min(10000,1000*2**Math.min(attempt++,4));buttons();controls.textContent='RECONNECTING · no need to rejoin';
  rejoinTimer=setTimeout(()=>{rejoinTimer=null;if(wantsOnline&&!document.hidden)connect(true);},delay);
 }
 async function connect(preserve=false){
  if(!wantsOnline||room||joining)return;const generation=connectionGeneration;joining=true;buttons();
  try{const key=location.pathname.split('/')[2],client=new window.Colyseus.Client(location.origin),r=await client.joinOrCreate('privateWorld',{key,config:await getConfig()});if(!wantsOnline||generation!==connectionGeneration){await r.leave().catch(()=>{});return;}bind(r,preserve);}
  catch(e){if(generation!==connectionGeneration||!wantsOnline)return;joining=false;dropped=true;tell('Connection unavailable · retrying automatically');scheduleRejoin();}
  finally{if(generation===connectionGeneration){joining=false;buttons();}}
 }
 join.onclick=async()=>{if(wantsOnline){const old=room;cleanup();await old?.leave().catch(()=>{});tell('Offline practice');controls.textContent='Offline practice';return;}
  unlock();onAudioWake?.();wantsOnline=true;dropped=false;connectionGeneration++;connect(false);
 };
 voice.onclick=async()=>{if(voiceWanted){stopMic();return;}if(!room||micPending)return;unlock();micPending=true;buttons();const current=room;try{const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});const track=stream.getAudioTracks()[0];if(room!==current||document.hidden){track?.stop();return;}if(!track)throw Error('No microphone track');mic=track;mic.enabled=false;voiceWanted=true;captureVoice=createRelayCapture(audioCtx,mic,'voice',sendRelay);buttons();}catch(e){stopMic();tell('Microphone unavailable or permission denied.');}finally{micPending=false;buttons();}};
 radio.onclick=()=>{if(radioWanted){stopRadio();return;}if(!room)return;if(!confirm('Share your current car radio audio with nearby players? Only share audio you have permission to share.'))return;unlock();try{radioTrack=shareRadioTrack();if(!radioTrack)throw Error();radioTrack.enabled=false;radioWanted=true;captureRadio=createRelayCapture(audioCtx,radioTrack,'radio',sendRelay);buttons();}catch(e){stopRadio();tell('Car radio sharing unavailable in this browser.');}};
 function sendRelay(kind,data){if(room&&!dropped&&other&&!document.hidden&&relayRange[kind]>0){const transport=room.connection?.transport,ws=transport?.ws||transport?.socket; if(Number(ws?.bufferedAmount||0)>8192)return;send('audioFrame',{kind,data});}}
 hear.onclick=()=>{unlock();listen=!listen;buttons();};retry.onclick=()=>{unlock();onAudioWake?.();if(room&&other){peerEngine?.clearEngine();peerEngine=null;remoteEngineId=null;relayOutput?.dispose();relayOutput=createRelayOutput(audioCtx);tell('Audio output restarted · check microphone permissions.');}};
 function frame(now,dt){
  if(!room||dropped)return;const local=getPose();sendPose();if(now-lastSnapshotAt>2500){silence();controls.textContent='WEAK CONNECTION · recovering automatically';}
  for(const p of peers.values()){const elapsed=p.connected&&p.fresh?clamp((now-p.at)/1000,0,.12):0,t=p.pose,alpha=1-Math.exp(-dt*13);p.root.position.x+=(t.x-Math.sin(t.heading)*t.speed*t.direction*elapsed-p.root.position.x)*alpha;p.root.position.z+=(t.z-Math.cos(t.heading)*t.speed*t.direction*elapsed-p.root.position.z)*alpha;const angle=Math.atan2(Math.sin(t.heading-p.root.rotation.y),Math.cos(t.heading-p.root.rotation.y));const yaw=p.root.rotation.y+angle*alpha,ground=terrainPose(p.root.position.x,p.root.position.z,yaw,(bikeEntry(p.config.car)||catalogVehicle(p.config.car))?.length||4.2);p.root.position.y=ground.y;const bike=bikeEntry(p.config.car),lean=bike?bikeLean(bike,t.steer,t.speed,t.direction):0;p.root.rotation.set(ground.pitch,yaw,ground.roll+lean,'YXZ');if(bike){spinBike(p.bikeRig,t.speed*t.direction*dt);steerBike(p.bikeRig,t.steer*.48);updateBikeRider(p.bikeRig,t.speed,dt,terrainHeight);}setFrontSteering(p.root,t.steer*.48);for(const w of p.wheels)spinWheel(w,t.speed*t.direction*dt);}
  const peer=peers.get(other),fresh=peer&&peer.connected&&peer.fresh&&now-peer.at<700&&!document.hidden,range=fresh?proximity(local,peer.pose):{distance:Infinity,voice:0,radio:0};
  const connected=!!room&&!!peer&&fresh&&now-lastSnapshotAt<2500;relayRange=range;
  if(mic)mic.enabled=!!(voiceWanted&&connected&&range.voice>0);if(radioTrack)radioTrack.enabled=!!(radioWanted&&connected&&range.radio>0);
  const side=fresh?(peer.pose.x-local.x)*Math.cos(local.heading)-(peer.pose.z-local.z)*Math.sin(local.heading):0;relayOutput?.levels(listen&&connected?range.voice:0,listen&&connected?range.radio*.65:0,clamp(side/12,-.8,.8));
  if(audioCtx&&fresh){
   if(remoteEngineId!==peer.id){peerEngine?.clearEngine();peerEngine=new WorldPeerEngine(audioCtx,drivingAudioProfile(bikeEntry(peer.config.car)?bikeProfile(bikeEntry(peer.config.car)):vehicleProfile(peer.config.car,peer.config.engineMods)));remoteEngineId=peer.id;}
   const dx=peer.root.position.x-local.x,dz=peer.root.position.z-local.z,side=dx*Math.cos(local.heading)-dz*Math.sin(local.heading),forward=-dx*Math.sin(local.heading)-dz*Math.cos(local.heading);
   peerEngine.tick(peer.pose.rpm||900,peer.pose.throttle||0,listen&&range.distance<75&&peer.pose.engineRunning!==false,range.distance,side);
  }else peerEngine?.stop();
  if(now-lastAudioUi>250){lastAudioUi=now;const state=connected?(audioCtx?.state!=='running'?'TAP RETRY AUDIO':range.voice>0?(voiceWanted?'MIC LIVE':'MIC OFF')+' · FRIEND MIC '+(peer?.pose.micOn?'ON':'OFF')+(now-lastVoiceAt<900?' · VOICE RX':'')+(now-lastRadioAt<900?' · RADIO RX':''):range.radio>0?'RADIO RANGE · STOP CARS FOR VOICE':'OUT OF RANGE'):'AUDIO WAIT';controls.textContent=peer&&!peer.connected?'FRIEND RECONNECTING · holding their place':peer?'2/2 · '+(Number.isFinite(range.distance)?Math.round(range.distance)+' m':'signal lost')+' · '+state:'1/2 · waiting for friend';}
 }
 function silence(){relayRange={voice:0,radio:0};relayOutput?.levels(0,0,0);peerEngine?.stop();if(mic)mic.enabled=false;if(radioTrack)radioTrack.enabled=false;}
 document.addEventListener('visibilitychange',()=>{if(document.hidden){silence();sendPose(true);}else if(wantsOnline&&!room){scheduleRejoin();}else if(room&&!dropped){sendPose(true);audioCtx?.resume().catch(()=>{});}});addEventListener('online',()=>{if(wantsOnline&&!room)scheduleRejoin();});addEventListener('pagehide',e=>{silence();if(e.persisted)return;const old=room;cleanup();old?.leave().catch(()=>{});});
 buttons();return {frame,peers,get wanted(){return wantsOnline;},async leaveForGarage(){const old=room;cleanup();await old?.leave().catch(()=>{});},resumeAtReturn(){if(wantsOnline)return;wantsOnline=true;dropped=false;connectionGeneration++;connect(true);},refreshBuild:async()=>{if(room)return send('build',await getConfig());return false;},close:cleanup};
}
