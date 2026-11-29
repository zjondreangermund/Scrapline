import { dryInlineFourWave,dryEngineWave } from "./engineWave.js";
// Dry synthesis by default; optional licensed recordings remain supported.
export class RaceAudio {
  constructor(){this.ctx=null;this.muted=false;this.osc=null;this.gain=null;this.lastPitch=1100;this.windGain=null;this.sample=null;this.sampleSource=null;this.sampleGain=null;this.profile=null;this.shiftUntil=0;this.tyreVoices=new Set();this.tyreBuffer=null;this.tyreLoading=null;}
  setProfile(profile){
    if(this.profile&&this.profile.url===profile?.url&&this.profile.mode===profile?.mode)return;
    this.profile=profile;this.sample=null;this.sampleLoading=null;this.sampleSource?.stop();this.sampleSource?.disconnect();this.sampleGain?.disconnect();this.sampleSource=null;
    if(this.ctx)this.loadSample();
  }
  loadSample(){
    if(!this.profile||!this.ctx)return Promise.resolve();
    if(this.sampleLoading)return this.sampleLoading;
    this.sampleLoading=this.loadEngineProfile(this.profile);return this.sampleLoading;
  }
  async loadEngineProfile(profile){
    try{
      let buffer;
      if(profile.mode==='dry-inline-four'){
        const wave=dryEngineWave(this.ctx.sampleRate,profile);
        buffer=this.ctx.createBuffer(1,wave.length,this.ctx.sampleRate);buffer.getChannelData(0).set(wave);
      }else{
        if(!profile.url)return;
        const response=await fetch(profile.url);if(!response.ok)throw new Error('Engine recording unavailable');
        buffer=await this.ctx.decodeAudioData(await response.arrayBuffer());
      }
      if(this.profile!==profile)return;
      this.sample=buffer;const source=this.ctx.createBufferSource();source.buffer=buffer;source.loop=true;
      this.sampleGain=this.ctx.createGain();this.sampleGain.gain.value=0;
      source.connect(this.sampleGain);this.sampleGain.connect(this.ctx.destination);source.start();this.sampleSource=source;
    }catch(error){
      console.warn('Engine recording unavailable; dry cylinder-matched fallback active',error);
      if(this.profile!==profile||!this.ctx)return;
      const wave=dryEngineWave(this.ctx.sampleRate,profile),buffer=this.ctx.createBuffer(1,wave.length,this.ctx.sampleRate);buffer.getChannelData(0).set(wave);
      this.sample=buffer;const source=this.ctx.createBufferSource();source.buffer=buffer;source.loop=true;
      this.sampleGain=this.ctx.createGain();this.sampleGain.gain.value=0;source.connect(this.sampleGain);this.sampleGain.connect(this.ctx.destination);source.start();this.sampleSource=source;
    }
  }
  gearChange(){this.shiftUntil=(this.ctx?.currentTime||0)+.11;}
  unlock(){
    if(this.muted)return;
    const Ctor=window.AudioContext||window.webkitAudioContext;
    if(!Ctor)return;
    try {
      if(!this.ctx){
        this.ctx=new Ctor();
        this.osc=this.ctx.createOscillator();this.osc.type="sawtooth";
        const filter=this.ctx.createBiquadFilter();filter.type="lowpass";filter.frequency.value=450;
        this.gain=this.ctx.createGain();this.gain.gain.value=.0001;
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
    if(!this.ctx||!this.osc||!this.gain)return;
    const now=this.ctx.currentTime;
    const live=active&&!this.muted,cut=now<this.shiftUntil?.18:1;
    const level=live?(.012+Math.min(1,throttle)*.024)*cut:0;
    if(this.sampleSource){
      this.sampleSource.playbackRate.setTargetAtTime(Math.max(.15,rpm/(this.profile?.baseRpm||3000)),now,.025);
      this.sampleGain.gain.setTargetAtTime(live?(.13+throttle*.17)*cut:0,now,.025);
    }
    this.osc.frequency.setTargetAtTime(Math.max(40,rpm/42),now,.07);
    this.gain.gain.setTargetAtTime(this.sampleSource?0:level,now,.025);
    this.windGain?.gain.setTargetAtTime(active&&!this.muted?Math.min(.005,(speed/60)**2*.005):0,now,.15);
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
    source.connect(gain);gain.connect(ctx.destination);
    const voice={source,gain};this.tyreVoices.add(voice);
    source.onended=()=>{this.tyreVoices.delete(voice);source.disconnect();gain.disconnect();};
    source.start(start,.12);source.stop(start+duration+.01);
  }
  stop(){
    this.tick(1100,0,false);const now=this.ctx?.currentTime||0;
    for(const voice of this.tyreVoices){
      voice.gain.gain.cancelScheduledValues(now);voice.gain.gain.setTargetAtTime(0,now,.012);
      voice.source.stop(now+.05);
    }
  }
}
