import {EngineSoundPreview} from './engineSoundVoices.js';
// A geared electric starter under compression, ignition catch and normal idle.
// No broadband air burst, turbo release, or sub-idle exhaust pulses.
export function engineStartPcm(sr,config,idle=900,recordedEngine=null){
 const voice=config?.previewVoice;if(!voice)return null;
 const diesel=/diesel|hilux/.test(voice),duration=diesel?1.48:1.32,catchAt=diesel?.56:.42;
 const engine=recordedEngine||new EngineSoundPreview(sr,voice,config.limiter);
 const pcm=new Float32Array(Math.ceil(sr*duration)),block=new Float32Array(128);
 let shaft=0,compression=0,filtered=0,seed=85261,brush=0;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 for(let at=0;at<pcm.length;at+=block.length){
  const t=at/sr,age=Math.max(0,t-catchAt),rpm=idle+(diesel?250:520)*Math.exp(-age*6.4);
  engine.render(block,rpm,.14+.12*Math.exp(-age*8),.30);
  for(let i=0;i<block.length&&at+i<pcm.length;i++){
   const time=(at+i)/sr,d=time-catchAt;
   const run=clamp(time/catchAt,0,1),motorHz=105+49*Math.min(1,time/.085);
   compression+=2*Math.PI*(5.2+1.9*run)/sr;
   const load=.70+.30*Math.cos(compression);
   shaft+=2*Math.PI*motorHz*(.94+.06*Math.cos(compression))/sr;
   const env=clamp(time/.018,0,1)*clamp((catchAt+.035-time)/.055,0,1);
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/2147483648-1;brush+=.12*(noise-brush);
   const starter=env*load*(.029*Math.sin(shaft)+.010*Math.sin(shaft*2+.35)+.006*Math.sin(shaft*4)+.028*brush)+env*.032*Math.sin(compression)*Math.sin(shaft*.49);
   const click=.035*Math.sin(2*Math.PI*115*time)*Math.exp(-time*105);
   const catchPulse=d>=0?.055*Math.sin(2*Math.PI*(diesel?63:85)*d)*Math.exp(-d*28):0;
   const motorEnv=clamp(d/.09,0,1),handoff=clamp((duration-time)/.07,0,1);
   const x=block[i];filtered+=.22*(x-filtered);
   pcm[at+i]=clamp((starter+click+catchPulse+filtered*motorEnv)*handoff,-.68,.68);
  }
 }return pcm;
}
