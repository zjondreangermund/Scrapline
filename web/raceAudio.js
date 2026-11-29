import {shiftEffectPcm} from './shiftEffects.js';
import {gearClickPcm} from './gearClick.js';
import {engineLayerMix,lockedEngineMix,shiftEnvelope} from "./engineMix.js";
import {steadyEngineLoop} from "./engineLoop.js";
import { dryEngineWave } from "./engineWave.js";
// Original combustion audio runs on the audio thread. Legacy recordings are a
// compatibility fallback for browsers without AudioWorklet.
const workletLoads=new WeakMap(),recordedWorkletLoads=new WeakMap();
export class RaceAudio {
  constructor({ownership=true}={}){this.outputBus=null;this.fxBuffers=new Map();this.fxVoices=new Set();this.turboCharge=0;this.fxTime=null;this.releaseUntil=0;this.ctx=null;this.synthNode=null;this.muted=false;this.osc=null;this.gain=null;this.lastPitch=1100;this.windGain=null;this.sample=null;this.sampleSource=null;this.sampleGain=null;this.profile=null;this.engineLoadVersion=0;this.engineVoices=[];this.engineFilter=null;this.engineBus=null;this.shiftState=null;this.lastThrottle=0;this.launchTone=null;this.shiftUntil=0;this.shiftVoices=new Set();this.shiftClickBuffer=null;this.tyreVoices=new Set();this.tyreBuffer=null;this.tyreLoading=null;this.pageActive=true;this.ownerChannel=null;
    if(ownership&&typeof window!=='undefined'&&typeof window.BroadcastChannel==='function'){
      this.ownerChannel=new window.BroadcastChannel('scrapline-engine-owner');
      this.ownerChannel.onmessage=e=>{if(e.data?.type==='claim')this.setPageActive(false);};
    }
  }
  setProfile(profile){
    if(this.profile===profile)return;
    this.clearEngine();this.profile=profile;this.sample=null;this.sampleLoading=null;this.shiftState=null;this.launchTone=null;
    if(this.ctx)this.loadSample();
  }
  clearEngine(){
    this.stopEffects();this.stopShiftClicks();
    this.engineLoadVersion++;
    if(this.synthNode){this.synthNode.port.postMessage({type:"dispose"});this.synthNode.disconnect();this.synthNode.port.close();this.synthNode=null;}
    for(const voice of this.engineVoices){voice.source.stop();voice.source.disconnect();voice.gain.disconnect();}
    this.engineVoices=[];this.engineFilter?.disconnect();this.engineBus?.disconnect();
    this.engineFilter=null;this.engineBus=null;this.sampleSource=null;this.sampleGain=null;
  }
  loadSample(){
    if(!this.profile||!this.ctx)return Promise.resolve();
    if(this.profile.effectsOnly){this.sample={effectsOnly:true};return Promise.resolve();}
    if(this.sampleLoading)return this.sampleLoading;
    this.sampleLoading=this.profile.recordedBank?this.loadRecordedProfile(this.profile):this.profile.synthesis&&this.ctx.audioWorklet&&typeof AudioWorkletNode!=='undefined'?this.loadSynthProfile(this.profile):this.loadEngineProfile(this.profile);return this.sampleLoading;
  }
  async loadRecordedProfile(profile){
    const ctx=this.ctx,version=this.engineLoadVersion;
    if(!ctx.audioWorklet||typeof AudioWorkletNode==='undefined')throw new Error('Recorded engine preview requires AudioWorklet');
    let ready=recordedWorkletLoads.get(ctx);
    if(!ready){ready=ctx.audioWorklet.addModule(new URL('./recordedEngineWorklet.js',import.meta.url));recordedWorkletLoads.set(ctx,ready);ready.catch(()=>recordedWorkletLoads.delete(ctx));}
    const [layers]=await Promise.all([Promise.all(profile.recordedBank.map(async layer=>{
      const response=await fetch(layer.url);if(!response.ok)throw new Error('Recorded engine range unavailable');
      const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
      return {...layer,pcm:new Float32Array(buffer.getChannelData(0)),sampleRate:buffer.sampleRate};
    })),ready]);
    if(this.profile!==profile||this.ctx!==ctx||version!==this.engineLoadVersion)return;
    const node=new AudioWorkletNode(ctx,'scrapline-recorded-engine',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1],processorOptions:{layers,cylinders:profile.cylinders,tone:profile.recordedTone}});
    node.connect(this.destination());this.synthNode=node;this.sample={recorded:true,worklet:true};
  }
  async loadSynthProfile(profile){
    const ctx=this.ctx,version=this.engineLoadVersion;
    try{
      let ready=workletLoads.get(ctx);
      if(!ready){ready=ctx.audioWorklet.addModule(new URL('./combustionWorklet.js',import.meta.url));workletLoads.set(ctx,ready);ready.catch(()=>workletLoads.delete(ctx));}
      await ready;
      if(this.profile!==profile||this.ctx!==ctx||version!==this.engineLoadVersion)return;
      const node=new AudioWorkletNode(ctx,'scrapline-combustion',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1],processorOptions:{config:profile.synthesis}});
      node.connect(this.destination());this.synthNode=node;this.sample={procedural:true};
    }catch(error){
      console.warn('Combustion worklet unavailable; compatibility sound active',error);
      if(this.profile===profile&&this.ctx===ctx&&version===this.engineLoadVersion)return this.loadEngineProfile(profile);
    }
  }
  async loadEngineProfile(profile){
    const version=this.engineLoadVersion,ctx=this.ctx,descriptors=profile.steady?[profile.steady]:profile.layers||[{url:profile.url,baseRpm:profile.baseRpm||3000}];
    const decoded=await Promise.all(descriptors.map(async descriptor=>{
      try{
        if(!descriptor.url)throw new Error('No engine recording configured');
        const response=await fetch(descriptor.url);if(!response.ok)throw new Error('Engine recording unavailable');
        const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
        for(let channel=0;channel<buffer.numberOfChannels;channel++){
          const pcm=buffer.getChannelData(channel);if(!profile.steady)pcm.set(steadyEngineLoop(pcm,buffer.sampleRate));
        }
        return {...descriptor,buffer,recorded:true};
      }catch(error){
        console.warn('Engine range unavailable; dry cylinder-matched fallback active',descriptor.url,error);
        const wave=dryEngineWave(ctx.sampleRate,{...profile,baseRpm:descriptor.baseRpm}),buffer=ctx.createBuffer(1,wave.length,ctx.sampleRate);buffer.getChannelData(0).set(wave);
        return {...descriptor,buffer,recorded:false};
      }
    }));
    if(this.profile!==profile||this.ctx!==ctx||version!==this.engineLoadVersion)return;
    this.engineFilter=ctx.createBiquadFilter();this.engineFilter.type='lowpass';this.engineFilter.frequency.value=2800;this.engineFilter.Q.value=.4;
    this.engineBus=ctx.createGain();this.engineBus.gain.value=0;
    this.engineFilter.connect(this.engineBus);this.engineBus.connect(this.destination());
    const startAt=ctx.currentTime+.025;
    for(const [i,layer] of decoded.entries()){
      const source=ctx.createBufferSource();source.buffer=layer.buffer;source.loop=true;
      const gain=ctx.createGain();gain.gain.value=0;source.connect(gain);gain.connect(this.engineFilter);
      source.start(startAt,0);this.engineVoices.push({...layer,source,gain});
    }
    this.sample=this.engineVoices[0]?.buffer;this.sampleSource=this.engineVoices[0]?.source;this.sampleGain=this.engineVoices[0]?.gain;
  }
  destination(){return this.outputBus||this.ctx.destination;}
  setMix(level=1,pan=0){
    if(!this.ctx)return;
    if(!this.outputBus){this.outputBus=this.ctx.createGain();const panner=this.ctx.createStereoPanner?.();if(panner){panner.pan.value=pan;this.outputBus.connect(panner);panner.connect(this.ctx.destination);}else this.outputBus.connect(this.ctx.destination);}
    this.outputBus.gain.value=level;
  }
  playEffect(kind,level,delay=0){
    const ctx=this.ctx;if(!ctx||this.muted||!this.pageActive||ctx.state!=='running')return;
    // Replace an unfinished effect of the same type; never stack pressure hisses.
    for(const v of this.fxVoices)if(v.kind===kind){try{v.source.stop();}catch{}v.source.disconnect();v.gain.disconnect();this.fxVoices.delete(v);}
    if(!this.fxBuffers.has(kind)){const pcm=shiftEffectPcm(ctx.sampleRate,kind),buffer=ctx.createBuffer(1,pcm.length,ctx.sampleRate);buffer.getChannelData(0).set(pcm);this.fxBuffers.set(kind,buffer);}
    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=this.fxBuffers.get(kind);source.loop=false;gain.gain.value=level;source.connect(gain);gain.connect(this.destination());
    const voice={source,gain,kind};this.fxVoices.add(voice);source.onended=()=>{this.fxVoices.delete(voice);source.disconnect();gain.disconnect();};const start=ctx.currentTime+delay;source.start(start);source.stop(start+source.buffer.duration);
  }
  stopEffects(){for(const v of this.fxVoices){try{v.source.stop();}catch{}v.source.disconnect();v.gain.disconnect();}this.fxVoices.clear();this.turboCharge=0;this.fxTime=null;this.releaseUntil=0;}
  releaseTurbo(rpm){
    const now=this.ctx?.currentTime||0;if(!this.profile?.turboRelease||rpm<2800||this.turboCharge<.18||now<this.releaseUntil)return;
    this.playEffect('turbo',.28*this.turboCharge);this.turboCharge*=.2;this.releaseUntil=now+.24;
  }
  beginStaging(){this.launchTone=null;this.shiftState=null;this.shiftUntil=0;}
  lockLaunchTone(rpm,throttle){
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
    this.shiftUntil=now+duration;this.shiftState={start:now,end:now+duration,from,to};
    if(this.profile?.shiftStyle==='race'&&Number.isFinite(from)&&Number.isFinite(to)&&to<from){this.playEffect('shift',.38,duration*.55);this.releaseTurbo(from);}
    else if(this.profile?.gearClick&&Number.isFinite(from)&&Number.isFinite(to)&&to<from)this.playShiftClick(duration);
  }
  playShiftClick(duration){
    const ctx=this.ctx;if(!ctx||this.muted||!this.pageActive||ctx.state!=='running')return;
    // The click belongs to gear engagement, just before torque returns.
    const start=ctx.currentTime+duration*.6;
    if(!this.shiftClickBuffer){const pcm=gearClickPcm(ctx.sampleRate);this.shiftClickBuffer=ctx.createBuffer(1,pcm.length,ctx.sampleRate);this.shiftClickBuffer.getChannelData(0).set(pcm);}
    this.stopShiftClicks();
    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=this.shiftClickBuffer;source.loop=false;gain.gain.value=.32;
    source.connect(gain);gain.connect(this.destination());const voice={source,gain};this.shiftVoices.add(voice);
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
    const now=this.ctx.currentTime,live=active&&!this.muted;
    const dt=this.fxTime==null?0:Math.max(0,Math.min(.1,now-this.fxTime));this.fxTime=now;
    if(live&&this.lastThrottle>.6&&throttle<.25)this.releaseTurbo(rpm);
    const charge=live&&this.profile?.turboRelease?Math.max(0,Math.min(1,(rpm-1800)/3000))*throttle:0;
    this.turboCharge+=(charge-this.turboCharge)*(1-Math.exp(-dt/(charge>this.turboCharge?.3:.12)));
    if(this.profile?.effectsOnly){this.lastPitch=rpm;this.lastThrottle=throttle;return;}
    const shift=shiftEnvelope(now,this.shiftState),audibleRpm=shift.rpm??rpm;
    if(this.synthNode){
      this.synthNode.parameters.get('rpm').setTargetAtTime(Math.max(0,audibleRpm),now,.018);
      this.synthNode.parameters.get('throttle').setTargetAtTime(Math.max(0,Math.min(1,throttle))*shift.torque,now,.012);
      this.synthNode.parameters.get('level').setTargetAtTime(live?.42*shift.torque:0,now,live?.012:.005);
      this.windGain?.gain.setTargetAtTime(live?Math.min(.004,(speed/60)**2*.004):0,now,.15);
      this.lastPitch=rpm;this.lastThrottle=throttle;return;
    }
    if(!this.osc&&!this.engineVoices.length&&!this.sampleSource)return;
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
    this.osc?.frequency.setTargetAtTime(Math.max(40,audibleRpm/42),now,.04);
    this.gain?.gain.setTargetAtTime(0,now,.02);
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
    source.connect(gain);gain.connect(this.destination());
    const voice={source,gain};this.tyreVoices.add(voice);
    source.onended=()=>{this.tyreVoices.delete(voice);source.disconnect();gain.disconnect();};
    source.start(start,.12);source.stop(start+duration+.01);
  }
  stop(){
    this.stopEffects();this.stopShiftClicks();
    this.tick(1100,0,false);const now=this.ctx?.currentTime||0;
    for(const voice of this.tyreVoices){
      voice.gain.gain.cancelScheduledValues(now);voice.gain.gain.setTargetAtTime(0,now,.012);
      voice.source.stop(now+.05);
    }
  }
}
