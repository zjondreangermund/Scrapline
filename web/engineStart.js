import {EngineSoundPreview} from './engineSoundVoices.js';
// Mechanical starter whirr, ignition flare, then hand off to the existing idle voice.
// Never feed cranking RPM into the exhaust synthesizer: isolated low-rate pulses
// are heard as a flatulent buzz instead of a starter motor.
export function engineStartPcm(sr,config,idle=900){
 const voice=config?.previewVoice;if(!voice)return null;
 const diesel=/diesel|hilux/.test(voice),duration=diesel?1.34:1.14,catchAt=diesel?.43:.30;
 const engine=new EngineSoundPreview(sr,voice,config.limiter);
 const pcm=new Float32Array(Math.ceil(sr*duration)),block=new Float32Array(128);
 let seed=7331,noise=0,slow=0,phase=0,hp=0,last=0;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 for(let at=0;at<pcm.length;at+=block.length){
  const t=at/sr,age=Math.max(0,t-catchAt),rpm=idle+(diesel?240:540)*Math.exp(-age*7);
  engine.render(block,rpm,.12+.12*Math.exp(-age*8),.28);
  for(let i=0;i<block.length&&at+i<pcm.length;i++){
   const time=(at+i)/sr,d=time-catchAt;
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const random=seed/2147483648-1;noise+=.25*(random-noise);slow+=.025*(noise-slow);
   phase+=2*Math.PI*(175+100*clamp(time/catchAt,0,1))/sr;
   const crankEnv=clamp(time/.025,0,1)*clamp((catchAt+.045-time)/.075,0,1);
   const starter=(.028*Math.sin(phase)+.009*Math.sin(phase*2)+.033*(noise-slow))*crankEnv;
   const click=.035*(noise-slow)*Math.exp(-time*120);
   const motorEnv=clamp(d/.065,0,1);
   const handoff=clamp((duration-time)/.16,0,1);
   const x=block[i];hp=.997*(hp+x-last);last=x;
   pcm[at+i]=clamp((starter+click+(.78*x+.22*hp)*motorEnv)*handoff,-.68,.68);
  }
 }return pcm;
}
