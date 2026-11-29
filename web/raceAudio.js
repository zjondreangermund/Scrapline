import { dryInlineFourWave } from "./engineWave.js";
// Dry synthesis by default; optional licensed recordings remain supported.
export class RaceAudio {
  constructor(){this.ctx=null;this.muted=false;this.osc=null;this.gain=null;this.lastPitch=1100;this.windGain=null;this.sample=null;this.sampleSource=null;this.sampleGain=null;this.profile=null;this.shiftUntil=0;}
  setProfile(profile){
    if(this.profile&&this.profile.url===profile?.url&&this.profile.mode===profile?.mode)return;
    this.profile=profile;this.sample=null;this.sampleSource?.stop();this.sampleSource=null;
    if(this.ctx)this.loadSample();
  }
  async loadSample(){
    const profile=this.profile;if(!profile||!this.ctx)return;
    try{
      let buffer;
      if(profile.mode==='dry-inline-four'){
        const wave=dryInlineFourWave(this.ctx.sampleRate,profile.baseRpm||3000);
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
    }catch(error){console.warn('Engine recording unavailable; synthesized fallback active',error);}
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
        this.osc.start();this.loadSample();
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
      this.sampleSource.playbackRate.setTargetAtTime(Math.max(.35,rpm/(this.profile?.baseRpm||3000)),now,.025);
      this.sampleGain.gain.setTargetAtTime(live?(.12+throttle*.14)*cut:0,now,.025);
    }
    this.osc.frequency.setTargetAtTime(Math.max(40,rpm/42),now,.07);
    this.gain.gain.setTargetAtTime(this.sampleSource?0:level,now,.025);
    this.windGain?.gain.setTargetAtTime(active&&!this.muted?Math.min(.005,(speed/60)**2*.005):0,now,.15);
  }
  chirp(perfect){
    if(!this.ctx||this.muted)return;
    const ctx=this.ctx, start=ctx.currentTime;
    // Short white-noise friction burst, like rubber catching traction.
    const buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*(perfect?.19:.9)),ctx.sampleRate);
    const channel=buffer.getChannelData(0);
    let seed=331;
    for(let i=0;i<channel.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;channel[i]=(seed/2147483648-1)*.34;}
    const source=ctx.createBufferSource();source.buffer=buffer;
    const filter=ctx.createBiquadFilter();filter.type="bandpass";filter.frequency.value=perfect?1750:950;filter.Q.value=.9;
    const gain=ctx.createGain();gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(perfect?.14:.18,start+.025);
    gain.gain.exponentialRampToValueAtTime(.0001,start+(perfect?.19:.87));
    source.connect(filter);filter.connect(gain);gain.connect(ctx.destination);source.start(start);
  }
  stop(){this.tick(1100,0,false);}
}
