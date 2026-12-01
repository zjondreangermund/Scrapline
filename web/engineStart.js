import {EngineSoundPreview} from './engineSoundVoices.js';
// One-shot original cranking, ignition catch and idle settle through the car's voice.
export function engineStartPcm(sr,config,idle=900){
 const voice=config?.previewVoice;if(!voice)return null;
 const diesel=/diesel|hilux/.test(voice),duration=diesel?1.25:1.05,engine=new EngineSoundPreview(sr,voice,config.limiter),pcm=new Float32Array(Math.ceil(sr*duration)),block=new Float32Array(128);let seed=7331,air=0;
 for(let at=0;at<pcm.length;at+=block.length){const t=at/sr,catchAt=diesel?.48:.32,rpm=t<catchAt?170+140*t/catchAt:idle+(diesel?240:650)*Math.exp(-(t-catchAt)*6);engine.render(block,rpm,t<catchAt?.08:.16,.38);
  for(let i=0;i<block.length&&at+i<pcm.length;i++){const time=(at+i)/sr;seed=(Math.imul(seed,1664525)+1013904223)>>>0;air+=.2*(seed/2147483648-1-air);const crank=time<catchAt?air*.075*(.55+.45*Math.sin(time*2*Math.PI*23)):0;const fade=Math.min(1,time/.015,Math.max(0,(duration-time)/.09));pcm[at+i]=(block[i]+crank)*fade;}
 }return pcm;
}
