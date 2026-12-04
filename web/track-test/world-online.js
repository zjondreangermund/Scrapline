// Private free-roam transport; positional snapshots use the existing game server.
// Media is peer-to-peer, never stored or sent through the game server.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {catalogVehicle} from '/vehicleCatalog.js';
import {vehicleProfile} from '/vehicles.js';
import {drivingAudioProfile} from '/drivingAudio.js';
import {WorldPeerEngine,createRelayCapture,createRelayOutput} from './world-audio.js';
import {enhanceMaterials} from '/world.js';
import {rigWheels,groundVehicle,prepareFrontSteering,setFrontSteering,spinWheel} from '/carDetails.js';
import {applyRims,tintRims} from '/customRims.js';
import {applyGolfParts} from '/golfParts.js';
import {applyModular} from '/modularGolf.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function proximity(local,remote){
 const distance=Math.hypot(local.x-remote.x,local.z-remote.z);
 const parked=local.speed<1.5&&remote.speed<1.5;
 const voice=parked?clamp((12-distance)/8,0,1):0,radio=clamp((22-distance)/18,0,1);
 return {distance,voice:voice*voice,radio:radio*radio};
}
export function createWorldOnline({scene,getPose,getConfig,onSpawn,shareRadioTrack,status,controls,engineOwner,onAudioWake}){
 const loader=new GLTFLoader(),peers=new Map(),chunks=new Map(),clock=()=>performance.now();
 let room=null,joining=false,lastSend=0,other=null,pc=null,senders=[],remoteAudio=[],audioCtx=null,mic=null,radioTrack=null,voiceWanted=false,radioWanted=false,listen=true,signalChain=Promise.resolve(),iceQueue=[],generation=0,joinedOnce=false,signalCounter=0,earlySignals=[],micPending=false,audioEpoch=0,offerTimer=null,peerEngine=null,remoteEngineId=null,lastAudioUi=0,relayOutput=null,captureVoice=null,captureRadio=null,relayRange={voice:0,radio:0},lastVoiceAt=0,lastRadioAt=0;
 const $=id=>document.getElementById(id),join=$('world-join'),voice=$('world-voice'),radio=$('world-share-radio'),hear=$('world-hear'),retry=$('world-audio-retry');
 function tell(s){status.textContent=s;}
 function buttons(){join.textContent=joining?'CONNECTING…':room?'LEAVE ONLINE':'JOIN ONLINE';join.disabled=joining;voice.disabled=!room||micPending;radio.disabled=hear.disabled=!room;retry.disabled=!room||!other;voice.textContent=voiceWanted?'MIC ON':'MIC OFF';radio.textContent=radioWanted?'RADIO SHARE ON':'RADIO SHARE OFF';hear.textContent=listen?'HEAR ON':'HEAR OFF';}
 function unlock(){const Ctor=window.AudioContext||window.webkitAudioContext;if(!Ctor)return;if(!audioCtx)audioCtx=new Ctor();audioCtx.resume().catch(()=>{});if(!relayOutput)relayOutput=createRelayOutput(audioCtx);}
 function stopMic(){captureVoice?.();captureVoice=null;mic?.stop();mic=null;voiceWanted=false;syncTracks();buttons();}
 function stopRadio(){captureRadio?.();captureRadio=null;radioTrack?.stop();radioTrack=null;radioWanted=false;syncTracks();buttons();}
 function disconnectMedia(){
  generation++;clearTimeout(offerTimer);if(pc){pc.ontrack=null;pc.onicecandidate=null;pc.onconnectionstatechange=null;pc.close();}pc=null;senders=[];iceQueue=[];chunks.clear();signalChain=Promise.resolve();
  for(const a of remoteAudio){a?.source.disconnect();a?.gain.disconnect();a?.filter?.disconnect();a?.pan?.disconnect();if(a?.element){a.element.pause();a.element.srcObject=null;a.element.remove();}}remoteAudio=[];
  if(mic)mic.enabled=false;if(radioTrack)radioTrack.enabled=false;
 }
 function syncTracks(){
  const tracks=[voiceWanted?mic:null,radioWanted?radioTrack:null];for(let i=0;i<senders.length;i++)if(senders[i]&&senders[i].track!==tracks[i])senders[i].replaceTrack(tracks[i]).catch(()=>tell('Audio track unavailable. Rejoin to retry.'));
 }
 function sendSignal(payload){if(!room||!other)return;const body=JSON.stringify({...payload,epoch:audioEpoch}),id=(++signalCounter).toString(36),n=Math.ceil(body.length/650);if(n>32)return tell('Voice connection could not negotiate.');for(let i=0;i<n;i++)room.send('signal',{to:other,id,i,n,data:body.slice(i*650,(i+1)*650)});}
 function receiveSignal(m){
  if(room&&m&&!other){if(earlySignals.length<64)earlySignals.push(m);return;}
  if(!room||!m||m.from!==other||!Number.isInteger(m.n)||m.n<1||m.n>32||!Number.isInteger(m.i)||m.i<0||m.i>=m.n||typeof m.data!=='string'||m.data.length>700)return;
  const key=m.from+':'+m.id;let part=chunks.get(key);if(!part){if(chunks.size>=32)return;part={items:new Array(m.n).fill(null),at:clock()};chunks.set(key,part);}if(part.items.length!==m.n)return;part.items[m.i]=m.data;if(part.items.some(x=>x===null))return;chunks.delete(key);
  let data;try{data=JSON.parse(part.items.join(''));}catch{return;}const g=generation;signalChain=signalChain.then(()=>handleSignal(data,g)).catch(e=>{console.warn('World voice signaling',e);tell('Voice connection failed; driving is still online.');});
 }
 async function handleSignal(data,g){
  if(g!==generation||!pc||data.epoch!==audioEpoch)return;const connection=pc;
  if(data.description){const d=data.description;if(!['offer','answer'].includes(d.type)||typeof d.sdp!=='string')return;await connection.setRemoteDescription(d);if(g!==generation)return;
   if(d.type==='offer'){senders=connection.getTransceivers().slice(0,2).map(t=>{t.direction='sendrecv';return t.sender;});syncTracks();await connection.setLocalDescription(await connection.createAnswer());if(g!==generation)return;sendSignal({description:connection.localDescription.toJSON()});}
   for(const c of iceQueue.splice(0))await connection.addIceCandidate(c).catch(()=>{});
  }else if(data.candidate){if(connection.remoteDescription)await connection.addIceCandidate(data.candidate).catch(()=>{});else if(iceQueue.length<64)iceQueue.push(data.candidate);}
 }
 function makeMedia(id){
  disconnectMedia();if(!window.RTCPeerConnection){tell('Driving connected · WebRTC unsupported');return;}
  const g=generation;pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});const connection=pc;
  connection.onicecandidate=e=>{if(g===generation&&e.candidate)sendSignal({candidate:e.candidate.toJSON()});};
  connection.onconnectionstatechange=()=>{if(g!==generation)return;if(connection.connectionState==='failed')tell('Audio failed · tap RETRY AUDIO. Try Wi-Fi if direct connection is blocked.');else if(connection.connectionState==='connected'){tell('Audio connected · park close and enable MIC on both phones.');audioCtx?.resume().catch(()=>{});}};
  connection.ontrack=e=>{
   if(g!==generation||!audioCtx)return;const index=connection.getTransceivers().indexOf(e.transceiver);if(index<0||index>1)return;
   const stream=new MediaStream([e.track]),element=document.createElement('audio');element.muted=true;element.autoplay=true;element.playsInline=true;element.hidden=true;element.srcObject=stream;document.body.append(element);element.play().catch(()=>{});const source=audioCtx.createMediaStreamSource(stream),gain=audioCtx.createGain(),filter=audioCtx.createBiquadFilter();gain.gain.value=0;filter.type='lowpass';filter.frequency.value=index?2200:6500;
   source.connect(filter);filter.connect(gain);let pan=null;if(audioCtx.createStereoPanner){pan=audioCtx.createStereoPanner();gain.connect(pan);pan.connect(audioCtx.destination);}else gain.connect(audioCtx.destination);
   const old=remoteAudio[index];old?.source.disconnect();old?.filter.disconnect();old?.gain.disconnect();old?.pan?.disconnect();if(old?.element){old.element.pause();old.element.srcObject=null;old.element.remove();}remoteAudio[index]={source,gain,filter,pan,stream,element,track:e.track};
  };
  if(room.sessionId<id){senders=[connection.addTransceiver('audio',{direction:'sendrecv'}).sender,connection.addTransceiver('audio',{direction:'sendrecv'}).sender];syncTracks();offerTimer=setTimeout(()=>{if(g!==generation)return;connection.createOffer().then(o=>connection.setLocalDescription(o)).then(()=>{if(g===generation)sendSignal({description:connection.localDescription.toJSON()});}).catch(()=>{if(g===generation)tell('Could not start peer audio. Tap RETRY AUDIO.');});},250);}
 }
 function disposePeer(p){p.model?.removeFromParent();p.root.removeFromParent();p.label?.material.map.dispose();p.label?.material.dispose();p.model?.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m?.dispose();}});}
 function createPeer(p){
  const root=new THREE.Group();root.position.set(p.pose.x,.07,p.pose.z);root.rotation.y=p.pose.heading;scene.add(root);
  const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.fillStyle='#111b23dd';x.fillRect(0,0,256,64);x.fillStyle='#e9c27d';x.font='bold 25px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText(p.config.name||'Racer',128,32,240);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const label=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false}));label.position.y=2.7;label.scale.set(3.8,.95,1);root.add(label);
  const q={...p,root,label,wheels:[],at:clock(),model:null};peers.set(p.id,q);const entry=catalogVehicle(p.config.car);if(!entry)return;
  loader.load(entry.path,g=>{if(peers.get(p.id)!==q)return;try{const model=g.scene,prepared=model.getObjectByName('ScraplinePreparedVehicle')||model.getObjectByName('GolfMk1BlackSnow');if(prepared)Object.assign(model.userData,prepared.userData);model.userData.vehicleId=p.config.car;enhanceMaterials(model);let b=new THREE.Box3().setFromObject(model),s=b.getSize(new THREE.Vector3());model.scale.multiplyScalar(entry.length/Math.max(.01,s.x,s.z));b=new THREE.Box3().setFromObject(model);const center=b.getCenter(new THREE.Vector3());model.position.set(-center.x,-b.min.y,-center.z);rigWheels(model);groundVehicle(model,.006);const paint=p.config.paint;
  model.traverse(o=>{if(o.isMesh){for(const m of Array.isArray(o.material)?o.material:[o.material])if(/bodypaint|body.paint|carpaint/i.test(m.name||''))m.color?.set(paint);}const n=o.name.toLowerCase();if(n.startsWith('headlights2_')||n.startsWith('headlights4_'))o.visible=n.startsWith('headlights4_')?p.config.fourLights:!p.config.fourLights;});
  applyRims(model,p.config.rimStyle,p.config.wheelDark);tintRims(model,p.config.wheelDark);applyGolfParts(model,p.config.bonnetStyle,p.config.interiorStyle,paint);applyModular(model,p.config.modular,paint);
  const pivot=new THREE.Group();pivot.rotation.y=Math.PI;pivot.add(model);root.add(pivot);q.model=model;root.traverse(o=>{if(o.name.startsWith('WheelSpin_'))q.wheels.push(o);});groundVehicle(root,.07);prepareFrontSteering(root,q.wheels);
  }catch(e){console.warn('Peer car unavailable',e);}},undefined,()=>tell('Other car asset unavailable.'));
 }
 function roster(list){if(!room||!Array.isArray(list))return;const own=list.find(p=>p.id===room.sessionId);if(own&&!joinedOnce){joinedOnce=true;onSpawn(own.pose);}
  const ids=new Set();for(const p of list){if(p.id===room.sessionId)continue;ids.add(p.id);let q=peers.get(p.id);if(!q){createPeer(p);q=peers.get(p.id);}q.pose=p.pose;q.at=clock();}
  for(const [id,p] of peers)if(!ids.has(id)){disposePeer(p);peers.delete(id);}
  const next=ids.values().next().value||null;if(next!==other){peerEngine?.clearEngine();peerEngine=null;remoteEngineId=null;other=next;if(next){audioEpoch=own?.audioEpoch||0;tell('Nearby audio connected via game server.');}else{relayOutput?.levels(0,0,0);relayRange={voice:0,radio:0};}buttons();}
 }
 function cleanup(){relayRange={voice:0,radio:0};relayOutput?.dispose();relayOutput=null;peerEngine?.clearEngine();peerEngine=null;remoteEngineId=null;audioEpoch=0;room=null;other=null;earlySignals=[];joinedOnce=false;disconnectMedia();stopMic();stopRadio();for(const p of peers.values())disposePeer(p);peers.clear();buttons();}
 join.onclick=async()=>{if(joining)return;if(room){const old=room;cleanup();await old.leave().catch(()=>{});tell('Offline practice');return;}
  unlock();onAudioWake?.();joining=true;buttons();try{const key=location.pathname.split('/')[2],client=new window.Colyseus.Client(location.origin),r=await client.joinOrCreate('privateWorld',{key,config:getConfig()});room=r;joinedOnce=false;r.onMessage('worldPlayers',roster);r.onMessage('audioFrame',m=>{if(m?.from!==other||!listen||document.hidden||!relayRange[m.kind])return;relayOutput?.receive(m.kind,m.data);if(m.kind==='voice')lastVoiceAt=clock();else if(m.kind==='radio')lastRadioAt=clock();});r.onLeave(()=>{if(room===r){cleanup();tell('Disconnected · tap Join Online');}});tell('Online · waiting for friend');}catch(e){tell('Could not join private world: '+e.message);}finally{joining=false;buttons();}};
 voice.onclick=async()=>{if(voiceWanted){stopMic();return;}if(!room||micPending)return;unlock();micPending=true;buttons();const current=room;try{const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});const track=stream.getAudioTracks()[0];if(room!==current||document.hidden){track?.stop();return;}if(!track)throw Error('No microphone track');mic=track;mic.enabled=false;voiceWanted=true;captureVoice=createRelayCapture(audioCtx,mic,'voice',sendRelay);buttons();}catch(e){stopMic();tell('Microphone unavailable or permission denied.');}finally{micPending=false;buttons();}};
 radio.onclick=()=>{if(radioWanted){stopRadio();return;}if(!room)return;if(!confirm('Share your current car radio audio with nearby players? Only share audio you have permission to share.'))return;unlock();try{radioTrack=shareRadioTrack();if(!radioTrack)throw Error();radioTrack.enabled=false;radioWanted=true;captureRadio=createRelayCapture(audioCtx,radioTrack,'radio',sendRelay);buttons();}catch(e){stopRadio();tell('Car radio sharing unavailable in this browser.');}};
 function sendRelay(kind,data){if(room&&other&&!document.hidden&&relayRange[kind]>0)room.send('audioFrame',{kind,data});}
 hear.onclick=()=>{unlock();listen=!listen;buttons();};retry.onclick=()=>{unlock();onAudioWake?.();if(room&&other){peerEngine?.clearEngine();peerEngine=null;remoteEngineId=null;relayOutput?.dispose();relayOutput=createRelayOutput(audioCtx);tell('Audio output restarted · check microphone permissions.');}};
 function frame(now,dt){
  if(!room)return;const local=getPose();if(now-lastSend>=65){lastSend=now;room.send('pose',{...local,micOn:voiceWanted,radioOn:radioWanted});}
  for(const [k,v] of chunks)if(now-v.at>12000)chunks.delete(k);
  for(const p of peers.values()){const elapsed=clamp((now-p.at)/1000,0,.12),t=p.pose,alpha=1-Math.exp(-dt*13);p.root.position.x+=(t.x-Math.sin(t.heading)*t.speed*t.direction*elapsed-p.root.position.x)*alpha;p.root.position.z+=(t.z-Math.cos(t.heading)*t.speed*t.direction*elapsed-p.root.position.z)*alpha;const angle=Math.atan2(Math.sin(t.heading-p.root.rotation.y),Math.cos(t.heading-p.root.rotation.y));p.root.rotation.y+=angle*alpha;setFrontSteering(p.root,t.steer*.48);for(const w of p.wheels)spinWheel(w,t.speed*t.direction*dt);}
  const peer=peers.get(other),fresh=peer&&now-peer.at<700&&!document.hidden,range=fresh?proximity(local,peer.pose):{distance:Infinity,voice:0,radio:0};
  const connected=!!room&&!!peer&&fresh;relayRange=range;
  if(mic)mic.enabled=!!(voiceWanted&&connected&&range.voice>0);if(radioTrack)radioTrack.enabled=!!(radioWanted&&connected&&range.radio>0);
  const side=fresh?(peer.pose.x-local.x)*Math.cos(local.heading)-(peer.pose.z-local.z)*Math.sin(local.heading):0;relayOutput?.levels(listen&&connected?range.voice:0,listen&&connected?range.radio*.65:0,clamp(side/12,-.8,.8));
  if(audioCtx&&fresh){
   if(remoteEngineId!==peer.id){peerEngine?.clearEngine();peerEngine=new WorldPeerEngine(audioCtx,drivingAudioProfile(vehicleProfile(peer.config.car,peer.config.engineMods)));remoteEngineId=peer.id;}
   const dx=peer.root.position.x-local.x,dz=peer.root.position.z-local.z,side=dx*Math.cos(local.heading)-dz*Math.sin(local.heading),forward=-dx*Math.sin(local.heading)-dz*Math.cos(local.heading);
   peerEngine.tick(peer.pose.rpm||900,peer.pose.throttle||0,listen&&range.distance<75&&peer.pose.engineRunning!==false,range.distance,side);
  }else peerEngine?.stop();
  if(now-lastAudioUi>250){lastAudioUi=now;const state=connected?(audioCtx?.state!=='running'?'TAP RETRY AUDIO':range.voice>0?(voiceWanted?'MIC LIVE':'MIC OFF')+' · FRIEND MIC '+(peer?.pose.micOn?'ON':'OFF')+(now-lastVoiceAt<900?' · VOICE RX':''):range.radio>0?'RADIO RANGE · STOP CARS FOR VOICE':'OUT OF RANGE'):'AUDIO WAIT';controls.textContent=peer?'2/2 · '+(Number.isFinite(range.distance)?Math.round(range.distance)+' m':'signal lost')+' · '+state:'1/2 · waiting for friend';}
 }
 function silence(){relayRange={voice:0,radio:0};relayOutput?.levels(0,0,0);peerEngine?.stop();if(mic)mic.enabled=false;if(radioTrack)radioTrack.enabled=false;for(const a of remoteAudio)if(a)a.gain.gain.value=0;}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)silence();});addEventListener('pagehide',()=>{silence();const old=room;cleanup();old?.leave().catch(()=>{});});
 buttons();return {frame,peers,close:cleanup};
}
