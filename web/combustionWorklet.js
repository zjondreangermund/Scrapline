import {EngineSoundPreview} from './engineSoundVoices.js';
import {driveShiftEnvelope} from './driveShift.js';
import {CombustionEngine} from './combustionCore.js';
class CombustionProcessor extends AudioWorkletProcessor{
 static get parameterDescriptors(){return [
  {name:'rpm',defaultValue:850,minValue:0,maxValue:12000,automationRate:'k-rate'},
  {name:'throttle',defaultValue:0,minValue:0,maxValue:1,automationRate:'k-rate'},
  {name:'level',defaultValue:0,minValue:0,maxValue:1,automationRate:'k-rate'}
 ];}
 constructor(options){super();const config=options.processorOptions.config;this.engine=config.previewVoice?new EngineSoundPreview(sampleRate,config.previewVoice,config.limiter):new CombustionEngine(sampleRate,config);this.disposed=false;this.frames=0;this.shift=null;this.port.onmessage=e=>{
   const m=e.data;if(m?.type==='dispose')this.disposed=true;
   if(m?.type==='shift'&&Number.isFinite(m.from)&&Number.isFinite(m.to)&&m.to>0&&m.from>m.to&&Number.isFinite(m.duration))this.shift={start:this.frames/sampleRate,from:m.from,to:m.to,duration:Math.max(.04,Math.min(.25,m.duration))};
  };}
 process(inputs,outputs,parameters){
  if(this.disposed)return false;
  const channels=outputs[0];if(!channels?.length)return true;
  const envelope=driveShiftEnvelope(this.frames/sampleRate,this.shift);
  this.engine.render(channels[0],envelope.rpm??parameters.rpm[0],parameters.throttle[0]*Math.min(1,envelope.torque),parameters.level[0]*envelope.torque);
  this.frames+=channels[0].length;
  for(let i=1;i<channels.length;i++)channels[i].set(channels[0]);
  return true;
 }
}
registerProcessor('scrapline-combustion',CombustionProcessor);
