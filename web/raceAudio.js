import {RecordedEngine} from './recordedEngineCore.js';
import {engineStartPcm} from './engineStart.js';
import {EngineSoundPreview,limiterIgnition} from './engineSoundVoices.js';
import {driveShift,driveShiftEnvelope} from './driveShift.js';
import {shiftEffectPcm} from './gearClick.js';
import {engineLayerMix,lockedEngineMix,shiftEnvelope} from "./engineMix.js";
import {steadyEngineLoop} from "./engineLoop.js";
import { dryEngineWave } from "./engineWave.js";
// Original combustion audio runs on the audio thread. Legacy recordings are a
// compatibility fallback for browsers without AudioWorklet.
const workletLoads=new WeakMap(),recordedWorkletLoads=new WeakMap(),r8WorkletLoads=new WeakMap();
const isR8=p=>p?.recordedProcessor==='scrapline-r8-recorded'&&p.recordedBank?.length>0;
export class RaceAudio {
  constructor(){this.ctx=null;this.synthNode=null;this.previewFallback=null;this.muted=false;this.osc=null;this.gain=null;this.lastPitch=1100;this.windGain=null;this.sample=null;this.sampleSource=null;this.sampleGain=null;this.profile=null;this.engineLoadVersion=0;this.engineVoices=[];this.engineFilter=null;this.engineBus=null;this.shiftState=null;this.lastThrottle=0;this.launchTone=null;this.shiftUntil=0;this.shiftVoices=new Set();this.shiftClickBuffer=null;this.tyreVoices=new Set();this.tyreBuffer=null;this.tyreLoading=null;this.pageActive=true;this.ownerChannel=null;
    if(typeof window!=='undefined'&&typeof window.BroadcastChannel==='function'){
      this.ownerChannel=new window.BroadcastChannel('scrapline-engine-owner');
      this.ownerChannel.onmessage=e=>{if(e.data?.type==='claim')this.setPageActive(false);};
    }
  }
  setProfile(profile){this.stopEngineStart();this.stopBurnout();
    if(this.profile===profile)return;
    this.clearEngine();this.profile=profile;this.sample=null;this.sampleLoading=null;this.shiftState=null;this.launchTone=null;
    if(this.ctx)this.loadSample();
  }
  clearEngine(){
    this.stopShiftClicks();
    this.engineLoadVersion++;this.recordedLayers=null;
    if(this.previewFallback){this.previewFallback.node.onaudioprocess=null;this.previewFallback.node.disconnect();this.previewFallback=null;}
    if(this.synthNode){this.synthNode.port.postMessage({type:"dispose"});this.synthNode.disconnect();this.synthNode.port.close();this.synthNode=null;}
    for(const voice of this.engineVoices){voice.source.stop();voice.source.disconnect();voice.gain.disconnect();}
    this.engineVoices=[];this.engineFilter?.disconnect();this.engineBus?.disconnect();
    this.engineFilter=null;this.engineBus=null;this.sampleSource=null;this.sampleGain=null;
  }
  loadSample(){
    if(!this.profile||!this.ctx)return Promise.resolve();
    if(this.sampleLoading)return this.sampleLoading;
    const profile=this.profile,version=this.engineLoadVersion,ctx=this.ctx;
    // R8 must keep its real recording when a mobile browser refuses a worklet.
    // Previously a worklet rejection jumped straight to the generic synth.
    if(isR8(profile)){
      const worklet=ctx.audioWorklet&&typeof AudioWorkletNode!=='undefined';
      const loading=worklet?this.loadRecordedProfile(profile).catch(()=>{if(this.profile===profile&&this.ctx===ctx&&version===this.engineLoadVersion)return this.loadEngineProfile(profile);}):this.loadEngineProfile(profile);
      this.sampleLoading=loading.catch(error=>{if(this.profile===profile&&this.ctx===ctx&&version===this.engineLoadVersion){this.sampleLoading=null;console.warn('R8 recording unavailable',error);}});
      return this.sampleLoading;
    }
    this.sampleLoading=this.profile.recordedBank&&(!this.ctx.audioWorklet||typeof AudioWorkletNode==='undefined')?this.loadEngineProfile(profile):this.profile.recordedBank?this.loadRecordedProfile(this.profile).catch(error=>{if(this.profile===profile&&this.ctx===ctx&&version===this.engineLoadVersion)return this.loadSynthProfile(profile);}):this.profile.synthesis&&this.ctx.audioWorklet&&typeof AudioWorkletNode!=='undefined'?this.loadSynthProfile(this.profile):this.loadEngineProfile(this.profile);return this.sampleLoading;
  }
  async loadRecordedProfile(profile){
    const ctx=this.ctx,version=this.engineLoadVersion;
    if(!ctx.audioWorklet||typeof AudioWorkletNode==='undefined')throw new Error('Recorded engine preview requires AudioWorklet');
    const r8=profile.recordedProcessor==='scrapline-r8-recorded',cache=r8?r8WorkletLoads:recordedWorkletLoads;
    let ready=cache.get(ctx);
    if(!ready){ready=ctx.audioWorklet.addModule(new URL(r8?'./r8RecordedEngineWorklet.js':'./recordedEngineWorklet.js',import.meta.url));cache.set(ctx,ready);ready.catch(()=>cache.delete(ctx));}
    const [layers]=await Promise.all([Promise.all(profile.recordedBank.map(async layer=>{
      const response=await fetch(layer.url);if(!response.ok)throw new Error('Recorded engine range unavailable');
      const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
      return {...layer,pcm:new Float32Array(buffer.getChannelData(0)),sampleRate:buffer.sampleRate};
    })),ready]);
    if(this.profile!==profile||this.ctx!==ctx||version!==this.engineLoadVersion)return;
    const node=new AudioWorkletNode(ctx,r8?'scrapline-r8-recorded':'scrapline-recorded-engine',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1],processorOptions:{layers,cylinders:profile.cylinders,limiter:profile.limiter}});
    node.connect(ctx.destination);this.synthNode=node;this.recordedLayers=layers;this.sample={recorded:true,worklet:true};
  }
  async loadSynthProfile(profile){
    const ctx=this.ctx,version=this.engineLoadVersion;
    try{
      let ready=workletLoads.get(ctx);
      if(!ready){ready=ctx.audioWorklet.addModule(new URL('./combustionWorklet.js',import.meta.url));workletLoads.set(ctx,ready);ready.catch(()=>workletLoads.delete(ctx));}
      await ready;
      if(this.profile!==profile||this.ctx!==ctx||version!==this.engineLoadVersion)return;
      const node=new AudioWorkletNode(ctx,'scrapline-combustion',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1],processorOptions:{config:profile.synthesis}});
      node.connect(ctx.destination);this.synthNode=node;this.sample={procedural:true};
    }catch(error){
      console.warn('Combustion worklet unavailable; compatibility sound active',error);
      if(this.profile===profile&&this.ctx===ctx&&version===this.engineLoadVersion)return this.loadEngineProfile(profile);
    }
  }
  loadPreviewFallback(profile){
    if(this.profile!==profile)return;const ctx=this.ctx,node=ctx.createScriptProcessor(1024,0,1),engine=new EngineSoundPreview(ctx.sampleRate,profile.synthesis.previewVoice,profile.limiter);
    const voice={node,engine,rpm:850,throttle:0,level:0,frames:0,shift:null};
    node.onaudioprocess=e=>{const envelope=driveShiftEnvelope(voice.frames/ctx.sampleRate,voice.shift),out=e.outputBuffer.getChannelData(0);engine.render(out,envelope.rpm??voice.rpm,voice.throttle*Math.min(1,envelope.torque),voice.level*envelope.torque);voice.frames+=out.length;};
    node.connect(ctx.destination);this.previewFallback=voice;this.sample={procedural:true,compatibility:true};
  }
  async loadEngineProfile(profile){
    // Use the same RS3-inspired R8 engine when a WebView refuses AudioWorklet.
    if(profile.synthesis?.rs3Roar||profile.synthesis?.previewVoice?.startsWith('swap-'))return this.loadPreviewFallback(profile);
    const version=this.engineLoadVersion,ctx=this.ctx,descriptors=isR8(profile)?profile.recordedBank:profile.steady?[profile.steady]:profile.layers||[{url:profile.url,baseRpm:profile.baseRpm||3000}];
    const decoded=await Promise.all(descriptors.map(async descriptor=>{
      try{
        if(!descriptor.url)throw new Error('No engine recording configured');
        const response=await fetch(descriptor.url);if(!response.ok)throw new Error('Engine recording unavailable');
        const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
        for(let channel=0;channel<buffer.numberOfChannels;channel++){
          const pcm=buffer.getChannelData(channel);if(!profile.steady&&!isR8(profile))pcm.set(steadyEngineLoop(pcm,buffer.sampleRate));
        }
        return {...descriptor,buffer,recorded:true};
      }catch(error){
        if(isR8(profile)){console.warn('R8 recorded range unavailable; retaining other recorded ranges',descriptor.url,error);return null;}
        console.warn('Engine range unavailable; dry cylinder-matched fallback active',descriptor.url,error);
        const wave=dryEngineWave(ctx.sampleRate,{...profile,baseRpm:descriptor.baseRpm}),buffer=ctx.createBuffer(1,wave.length,ctx.sampleRate);buffer.getChannelData(0).set(wave);
        return {...descriptor,buffer,recorded:false};
      }
    }));
    if(this.profile!==profile||this.ctx!==ctx||version!==this.engineLoadVersion)return;
    this.engineFilter=ctx.createBiquadFilter();this.engineFilter.type='lowpass';this.engineFilter.frequency.value=2800;this.engineFilter.Q.value=.4;
    this.engineBus=ctx.createGain();this.engineBus.gain.value=0;
    this.engineFilter.connect(this.engineBus);this.engineBus.connect(ctx.destination);
    const startAt=ctx.currentTime+.025;
    if(isR8(profile)){const layers=decoded.filter(Boolean);if(!layers.length){this.engineFilter.disconnect();this.engineBus.disconnect();this.engineFilter=this.engineBus=null;throw Error('No R8 recorded PCM could be decoded');}this.recordedLayers=layers.map(({buffer,...layer})=>({...layer,pcm:new Float32Array(buffer.getChannelData(0)),sampleRate:buffer.sampleRate}));}
    for(const [i,layer] of decoded.entries()){
      if(!layer)continue;
      const source=ctx.createBufferSource();source.buffer=layer.buffer;source.loop=true;
      const gain=ctx.createGain();gain.gain.value=0;source.connect(gain);gain.connect(this.engineFilter);
      source.start(startAt,0);this.engineVoices.push({...layer,source,gain});
    }
    this.sample=this.engineVoices[0]?.buffer;this.sampleSource=this.engineVoices[0]?.source;this.sampleGain=this.engineVoices[0]?.gain;
  }
  startEngine(idle=900){
    if(!this.ctx||this.muted||!this.pageActive)return;
    if(this.profile?.recordedBank&&!this.recordedLayers&&!this.sample){
      this.stopEngineStart();const generation=this.startGeneration,version=this.engineLoadVersion,profile=this.profile;
      this.loadSample().then(()=>{if(this.startGeneration===generation&&this.engineLoadVersion===version&&this.profile===profile&&this.pageActive&&(!isR8(profile)||this.recordedLayers||this.sample))this.startEngine(idle);});return;
    }
    this.stopEngineStart();const key=JSON.stringify([this.ctx.sampleRate,this.profile?.synthesis,idle,this.profile?.recordedBank||null]);const cache=this.startBuffers||=new Map();let buffer=cache.get(key);
    if(!buffer){const recorded=this.recordedLayers?new RecordedEngine(this.ctx.sampleRate,this.recordedLayers,this.profile.cylinders):null;const pcm=engineStartPcm(this.ctx.sampleRate,this.profile?.synthesis,idle,recorded);if(!pcm)return;buffer=this.ctx.createBuffer(1,pcm.length,this.ctx.sampleRate);buffer.getChannelData(0).set(pcm);if(cache.size>=4)cache.delete(cache.keys().next().value);cache.set(key,buffer);}const source=this.ctx.createBufferSource();source.buffer=buffer;source.connect(this.ctx.destination);this.startSource=source;this.engineStartUntil=this.ctx.currentTime+buffer.duration;source.onended=()=>{source.disconnect();if(this.startSource===source)this.startSource=null;};source.start();
  }
  stopEngineStart(){this.startGeneration=(this.startGeneration||0)+1;if(this.startSource){try{this.startSource.stop();}catch{}this.startSource.disconnect();this.startSource=null;}this.engineStartUntil=0;}
  beginStaging(){this.stopBurnout();this.launchTone=null;this.shiftState=null;this.shiftUntil=0;}
  lockLaunchTone(rpm,throttle){
    if(isR8(this.profile)){this.launchTone=null;return;}
    const layers=this.profile?.steady?[this.profile.steady]:this.profile?.layers||this.engineVoices;
    if(!layers.length)return;
    const mix=this.profile?.steady?[{weight:1,rate:rpm/layers[0].baseRpm}]:engineLayerMix(rpm,throttle,layers);
    const selected=mix.reduce((best,v,i)=>v.weight>mix[best].weight?i:best,0);
    const level=Math.sqrt(mix.reduce((sum,v)=>sum+v.weight*v.weight,0));
    this.launchTone={weights:mix.map((v,i)=>i===selected?level:0),selected,
      throttle,cutoff:900+throttle*4400+Math.min(1600,rpm*.2)};
  }
  gearChange(from=null,to=null,fast=false){
    const now=this.ctx?.currentTime||0,duration=fast?.065:.14;
    const engineShift=driveShift(from,to,fast);
    if(engineShift&&this.synthNode&&this.profile?.synthesis&&!this.profile?.recordedBank&&this.pageActive&&!this.muted)this.synthNode.port.postMessage({type:"shift",...engineShift});
    if(engineShift&&this.previewFallback)this.previewFallback.shift={start:this.previewFallback.frames/this.ctx.sampleRate,...engineShift};
    this.shiftUntil=now+duration;this.shiftState={start:now,end:now+duration,from,to};
    if(this.profile?.gearClick&&Number.isFinite(from)&&Number.isFinite(to)&&to<from)this.playShiftClick(duration);
  }
  playShiftClick(duration){
    const ctx=this.ctx;if(!ctx||this.muted||!this.pageActive||ctx.state!=='running')return;
    const turbo=this.profile?.synthesis?.turbo||0;
    const start=ctx.currentTime;
    // Each engagement follows its actual destination RPM and cylinder count.
    const pcm=shiftEffectPcm(ctx.sampleRate,turbo,{toRpm:this.shiftState?.to,cylinders:this.profile?.synthesis?.cylinders||this.profile?.cylinders||4,duration:duration<.1?.075:.17});
    this.shiftClickBuffer=ctx.createBuffer(1,pcm.length,ctx.sampleRate);
    this.shiftClickBuffer.getChannelData(0).set(pcm);this.shiftClickTurbo=turbo;
    this.stopShiftClicks();
    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=this.shiftClickBuffer;source.loop=false;gain.gain.value=.4;
    source.connect(gain);gain.connect(ctx.destination);const voice={source,gain};this.shiftVoices.add(voice);
    source.onended=()=>{this.shiftVoices.delete(voice);source.disconnect();gain.disconnect();};source.start(start);source.stop(start+this.shiftClickBuffer.duration);
  }
  stopShiftClicks(){
    for(const voice of this.shiftVoices){try{voice.source.stop();}catch{}voice.source.disconnect();voice.gain.disconnect();}
    this.shiftVoices.clear();
  }
  claimOwnership(){this.ownerChannel?.postMessage({type:'claim'});}
  setPageActive(active){
    if(this.pageActive===active)return;
    if(!active){
      this.stop();this.pageActive=false;this.ctx?.suspend?.()?.catch?.(()=>{});
    }else{
      this.pageActive=true;
      if(this.ctx&&!this.muted){this.ctx.resume?.()?.catch?.(()=>{});this.claimOwnership();}
    }
  }
  unlock(){
    if(this.muted||typeof document!=='undefined'&&document.hidden)return;
    this.pageActive=true;this.claimOwnership();
    const Ctor=window.AudioContext||window.webkitAudioContext;
    if(!Ctor)return;
    try {
      if(!this.ctx){
        this.ctx=new Ctor();
        this.osc=this.ctx.createOscillator();this.osc.type="sawtooth";
        const filter=this.ctx.createBiquadFilter();filter.type="lowpass";filter.frequency.value=450;
        this.gain=this.ctx.createGain();this.gain.gain.value=0;
        this.osc.connect(filter);filter.connect(this.gain);this.gain.connect(this.ctx.destination);
        this.osc.start();this.loadSample();this.loadTyres();
        // Quiet airflow grows with road speed, independently of engine RPM.
        const noise=this.ctx.createBuffer(1,this.ctx.sampleRate*2,this.ctx.sampleRate);
        const samples=noise.getChannelData(0);let seed=2291;
        for(let i=0;i<samples.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;samples[i]=seed/2147483648-1;}
        const wind=this.ctx.createBufferSource();wind.buffer=noise;wind.loop=true;
        const air=this.ctx.createBiquadFilter();air.type="lowpass";air.frequency.value=1500;
        this.windGain=this.ctx.createGain();this.windGain.gain.value=0;
        wind.connect(air);air.connect(this.windGain);this.windGain.connect(this.ctx.destination);wind.start();
      }
      this.ctx.resume();
    }catch(error){console.warn("Audio unavailable",error);this.muted=true;}
  }
  tick(rpm,throttle,active,speed=0){
    if(!this.ctx||!this.pageActive)return;
    const now=this.ctx.currentTime,live=active&&!this.muted&&now>=(this.engineStartUntil||0);
    const shift=shiftEnvelope(now,this.shiftState),audibleRpm=shift.rpm??rpm;
    if(this.previewFallback){Object.assign(this.previewFallback,{rpm,throttle:Math.max(0,Math.min(1,throttle)),level:live?.42:0});this.windGain?.gain.setTargetAtTime(live?Math.min(.004,(speed/60)**2*.004):0,now,.15);this.lastPitch=rpm;this.lastThrottle=throttle;return;}
    if(this.synthNode){
      const threaded=!!this.profile?.synthesis&&!this.profile?.recordedBank,torque=threaded?1:shift.torque;
      this.synthNode.parameters.get('rpm').setTargetAtTime(Math.max(0,threaded?rpm:audibleRpm),now,.018);
      this.synthNode.parameters.get('throttle').setTargetAtTime(Math.max(0,Math.min(1,throttle))*torque,now,.012);
      this.synthNode.parameters.get('level').setTargetAtTime(live?.42*torque:0,now,live?.012:.005);
      this.windGain?.gain.setTargetAtTime(live?Math.min(.004,(speed/60)**2*.004):0,now,.15);
      this.lastPitch=rpm;this.lastThrottle=throttle;return;
    }
    // Legacy recording fallback still gets a fuel cut if AudioWorklet is absent.
    if(this.profile?.limiter)shift.torque*=.09+.91*limiterIgnition(now,audibleRpm,throttle,this.profile.limiter);
    if(!this.osc||!this.gain)return;
    if(this.engineVoices.length){
      const mix=this.profile?.steady?lockedEngineMix(audibleRpm,this.engineVoices,{weights:[1]}):this.launchTone?lockedEngineMix(audibleRpm,this.engineVoices,this.launchTone):engineLayerMix(audibleRpm,throttle,this.engineVoices);
      for(let i=0;i<this.engineVoices.length;i++){
        const voice=this.engineVoices[i];voice.source.playbackRate.setTargetAtTime(mix[i].rate,now,.018);
        voice.gain.gain.setTargetAtTime(mix[i].weight,now,this.launchTone&&mix[i].weight===0?.003:.025);
      }
      const body=.13+Math.sqrt(Math.max(0,throttle))*.23;
      this.engineBus.gain.setTargetAtTime(live?body*shift.torque:0,now,live?.012:.02);
      // A closed throttle sounds different from a quiet open throttle. Open up
      // exhaust/intake detail under load; soften it during a real shift cut.
      const load=this.launchTone?Math.min(1,throttle/Math.max(.05,this.launchTone.throttle)):1;
      const tone=this.launchTone?this.launchTone.cutoff*(.5+.5*load):900+throttle*4400+Math.min(1600,audibleRpm*.2);
      const cutoff=tone*(.5+.5*shift.torque);
      this.engineFilter.frequency.setTargetAtTime(cutoff,now,.035);
    }else if(this.sampleSource){
      // Compatibility for an externally supplied single-sample engine.
      this.sampleSource.playbackRate.setTargetAtTime(Math.max(.15,audibleRpm/(this.profile?.baseRpm||3000)),now,.018);
      this.sampleGain.gain.setTargetAtTime(live?(.13+throttle*.17)*shift.torque:0,now,.018);
    }
    this.osc.frequency.setTargetAtTime(Math.max(40,audibleRpm/42),now,.04);
    this.gain.gain.setTargetAtTime(0,now,.02);
    this.windGain?.gain.setTargetAtTime(live?Math.min(.004,(speed/60)**2*.004):0,now,.15);
    this.lastPitch=rpm;this.lastThrottle=throttle;
  }
  async loadTyres(){
    if(!this.ctx||this.tyreLoading)return this.tyreLoading;
    this.tyreLoading=(async()=>{
      try{
        const response=await fetch('/game/assets/audio/tyre-skid.wav');
        if(!response.ok)throw new Error('Tyre recording unavailable');
        this.tyreBuffer=await this.ctx.decodeAudioData(await response.arrayBuffer());
      }catch(error){console.warn('Tyre recording unavailable; dry friction fallback active',error);}
    })();return this.tyreLoading;
  }
  frictionBuffer(){
    // Offline/slow-network fallback: broadband friction, never a whistling oscillator.
    const ctx=this.ctx,buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*1.6),ctx.sampleRate);
    const data=buffer.getChannelData(0);let seed=9211,low=0;
    for(let i=0;i<data.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const white=seed/2147483648-1;low+=.3*(white-low);data[i]=low*.8;
    }
    return buffer;
  }
  // Use the same actual tyre-skid recording heard on a spinning race launch.
  // Trim its attack/release and overlap the ends to avoid periodic restarts.
  burnoutTexture(){
    const source=this.tyreBuffer;if(!source?.getChannelData||!source.sampleRate)return null;
    if(this.burnoutBuffer&&this.burnoutSource===source)return this.burnoutBuffer;
    const sr=source.sampleRate,pcm=source.getChannelData(0);
    const first=Math.floor(pcm.length*.19),last=Math.floor(pcm.length*.86);
    const overlap=Math.min(Math.floor(sr*.14),Math.floor((last-first)*.23));
    const length=last-first-overlap;if(length<32||overlap<2)return null;
    const buffer=this.ctx.createBuffer(1,length,sr),data=buffer.getChannelData(0);
    for(let i=0;i<length;i++){
      const mix=i<overlap?.5-.5*Math.cos(Math.PI*i/(overlap-1)):1;
      data[i]=i<overlap?pcm[last-overlap+i]*(1-mix)+pcm[first+i]*mix:pcm[first+i];
    }
    this.burnoutSource=source;this.burnoutBuffer=buffer;return buffer;
  }
  updateBurnout(vehicle,active){
    const ctx=this.ctx;
    if(!ctx||!this.pageActive||this.muted||!active){this.stopBurnout();return;}
    const spin=Math.max(0,Math.min(1,(vehicle?.burnoutSpin||0)/55)),smoke=Math.max(0,Math.min(1,vehicle?.smokeLevel||0));
    const now=ctx.currentTime,slip=vehicle?.tyreSpinLeft>0?Math.max(0,Math.min(1,spin*.7+smoke*.3)):0;
    if(!this.burnoutVoice&&slip>.01){
      const texture=this.burnoutTexture();if(!texture)return; // Never substitute white-noise hiss.
      const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
      source.buffer=texture;source.loop=true;source.playbackRate.value=1;
      filter.type='lowpass';filter.frequency.value=4200;filter.Q.value=.35;gain.gain.value=0;
      source.connect(filter);filter.connect(gain);gain.connect(ctx.destination);source.start(now);
      const voice={source,filter,gain};this.burnoutVoice=voice;
      source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
    }
    const voice=this.burnoutVoice;if(!voice)return;
    const clutch=shiftEnvelope(now,this.shiftState).torque;
    // Keep the same source running through shifts: smoothly unload tyre pressure,
    // lower the friction pitch with falling wheel speed, and recover on engagement.
    voice.filter.frequency.setTargetAtTime(2500+spin*3800,now,.055);
    voice.source.playbackRate.setTargetAtTime?.(.93+spin*.14,now,.09);
    voice.gain.gain.setTargetAtTime(slip*.42*(.22+.78*clutch),now,slip>.01?.045:.065);
  }
  stopBurnout(){
    const voice=this.burnoutVoice;if(!voice)return;
    this.burnoutVoice=null;const now=this.ctx?.currentTime||0;
    voice.gain.gain.cancelScheduledValues(now);voice.gain.gain.setTargetAtTime(0,now,.025);
    try{voice.source.stop(now+.13);}catch{}
  }
  tyreSqueal(effect){
    if(!effect||!this.ctx||this.muted)return;
    const ctx=this.ctx,start=ctx.currentTime,duration=Math.max(.04,Math.min(1.3,effect.duration));
    const source=ctx.createBufferSource();source.buffer=this.tyreBuffer||this.frictionBuffer();
    source.playbackRate.value=1; // Keep the recording's natural pitch; no bird-like sweep/vibrato.
    const gain=ctx.createGain(),level=Math.min(.38,.3*effect.intensity);
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(level,start+Math.min(.018,duration*.2));
    gain.gain.setValueAtTime(level*.85,start+duration*.65);
    gain.gain.linearRampToValueAtTime(0,start+duration);
    source.connect(gain);gain.connect(ctx.destination);
    const voice={source,gain};this.tyreVoices.add(voice);
    source.onended=()=>{this.tyreVoices.delete(voice);source.disconnect();gain.disconnect();};
    source.start(start,.12);source.stop(start+duration+.01);
  }
  stop(){this.stopEngineStart();this.stopBurnout();
    this.stopShiftClicks();
    this.tick(1100,0,false);const now=this.ctx?.currentTime||0;
    for(const voice of this.tyreVoices){
      voice.gain.gain.cancelScheduledValues(now);voice.gain.gain.setTargetAtTime(0,now,.012);
      voice.source.stop(now+.05);
    }
  }
}
