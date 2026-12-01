import {EngineSoundPreview,PREVIEW_VOICES,limiterIgnition} from '../web/engineSoundVoices.js';
import {RaptorPreviewEngine} from '../web/raptorPreviewEngine.js';
const check=(ok,message)=>{if(!ok)throw Error(message);};
for(const voice of Object.keys(PREVIEW_VOICES))for(const sr of [24000,44100,48000]){
 const engine=new EngineSoundPreview(sr,voice),old=new RaptorPreviewEngine(sr),pcm=new Float32Array(128),before=new Float32Array(128);let peak=0,energy=0,count=0,difference=0;
 for(let block=0;block<Math.ceil(sr*2/128);block++){
  engine.render(pcm,6500,1,.55);old.render(before,6500,1,.55);
  for(let i=0;i<pcm.length;i++){const x=pcm[i];check(Number.isFinite(x),'Nonfinite PCM');peak=Math.max(peak,Math.abs(x));energy+=x*x;count++;difference=Math.max(difference,Math.abs(x-before[i]));}
 }
 check(peak<.71&&energy/count>.000001,'Signal headroom/silence failed');
 check(voice==='bmw-original'?difference===0:difference>.001,'Original must be exact; new voices must differ');
}
check(limiterIgnition(.08,6500,1)===0,'Limiter cut missing');
check(limiterIgnition(.08,5000,1)===1,'Limiter below redline');
check(limiterIgnition(.08,6500,.2)===1,'Limiter on low load');
console.log('ENGINE_SOUND_PREVIEWS_OK: saved original identical; grumpier E30 and distinct Raptor voices finite at three sample rates');
