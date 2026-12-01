import {RaptorPreviewEngine,limiterIgnition} from '../web/raptorPreviewEngine.js';
const check=(ok,message)=>{if(!ok)throw Error(message);};
export function checkRaptorPreview(){
 const results=[];
 for(const sr of [8000,24000,44100,48000]){
  const engine=new RaptorPreviewEngine(sr),pcm=new Float32Array(128);let peak=0,energy=0,n=0;
  for(let k=0;k<Math.ceil(sr*3/128);k++){
   engine.render(pcm,6500,1,.55);
   for(const sample of pcm){check(Number.isFinite(sample),'Nonfinite PCM');peak=Math.max(peak,Math.abs(sample));energy+=sample*sample;n++;}
  }
  check(peak<.71,'Output exceeds safe headroom');check(energy/n>.000001,'Unexpected silent engine');
  results.push({sampleRate:sr,peak,rms:Math.sqrt(energy/n)});
 }
 check(limiterIgnition(.08,6500,1)===0,'Limiter must cut near redline under load');
 check(limiterIgnition(.08,5000,1)===1,'No limiter below redline');
 check(limiterIgnition(.08,6500,.2)===1,'No limiter on closed throttle');
 return results;
}
console.log('RAPTOR_PREVIEW_OK',checkRaptorPreview());
