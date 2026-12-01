import {EngineSoundPreview} from './engineSoundVoices.js';
// A geared electric starter under compression, ignition catch and normal idle.
// No broadband air burst, turbo release, or sub-idle exhaust pulses.
export function engineStartPcm(sr,config,idle=900){
 const voice=config?.previewVoice;if(!voice)return null;
 const diesel=/diesel|hilux/.test(voice),duration=diesel?1.34:1.14,catchAt=diesel?.44:.32;
 const engine=new EngineSoundPreview(sr,voice,config.limiter);
 const pcm=new Float32Array(Math.ceil(sr*duration)),block=new Float32Array(128);
 let shaft=0,compression=0,last=0,filtered=0;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 for(let at=0;at<pcm.length;at+=block.length){
  const t=at/sr,age=Math.max(0,t-catchAt),rpm=idle+(diesel?290:690)*Math.exp(-age*6.4);
  engine.render(block,rpm,.14+.12*Math.exp(-age*8),.30);
  for(let i=0;i<block.length&&at+i<pcm.length;i++){
   const time=(at+i)/sr,d=time-catchAt;
   const run=clamp(time/catchAt,0,1),motorHz=105+49*Math.min(1,time/.085);
   compression+=2*Math.PI*(5.2+1.9*run)/sr;
   const load=.80+.20*Math.cos(compression);
   shaft+=2*Math.PI*motorHz*(.94+.06*Math.cos(compression))/sr;
   const env=clamp(time/.018,0,1)*clamp((catchAt+.035-time)/.055,0,1);
   const starter=env*load*(.043*Math.sin(shaft)+.018*Math.sin(shaft*2+.35)+.006*Math.sin(shaft*4));
   const click=.035*Math.sin(2*Math.PI*115*time)*Math.exp(-time*105);
   const catchPulse=d>=0?.055*Math.sin(2*Math.PI*(diesel?63:85)*d)*Math.exp(-d*28):0;
   const motorEnv=clamp(d/.04,0,1),handoff=clamp((duration-time)/.12,0,1);
   const x=block[i];filtered+=.22*(x-filtered);last=.998*(last+filtered-(i?block[i-1]:filtered));
   pcm[at+i]=clamp((starter+click+catchPulse+filtered*motorEnv)*handoff,-.68,.68);
  }
 }return pcm;
}
