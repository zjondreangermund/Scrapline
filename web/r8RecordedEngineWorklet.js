import {limiterIgnition} from './engineSoundVoices.js';
import {RecordedEngine} from './recordedEngineCore.js';
class RecordedEngineProcessor extends AudioWorkletProcessor{
 static get parameterDescriptors(){return [
  {name:'rpm',defaultValue:850,minValue:0,maxValue:12000,automationRate:'k-rate'},
  {name:'throttle',defaultValue:0,minValue:0,maxValue:1,automationRate:'k-rate'},
  {name:'level',defaultValue:0,minValue:0,maxValue:1,automationRate:'k-rate'}
 ];}
 constructor(options){super();const {layers,cylinders}=options.processorOptions;this.engine=new RecordedEngine(sampleRate,layers,cylinders);this.disposed=false;this.limiter=options.processorOptions.limiter||0;this.elapsed=0;this.gate=1;this.port.onmessage=e=>{if(e.data?.type==='dispose')this.disposed=true;};}
 process(inputs,outputs,p){if(this.disposed)return false;const channels=outputs[0];if(!channels?.length)return true;this.engine.render(channels[0],p.rpm[0],p.throttle[0],p.level[0]);if(this.limiter)for(let n=0;n<channels[0].length;n++){const target=.09+.91*limiterIgnition(this.elapsed,p.rpm[0],p.throttle[0],this.limiter);this.gate+=(target-this.gate)*(1-Math.exp(-1/(sampleRate*.0014)));channels[0][n]*=this.gate;this.elapsed+=1/sampleRate;}for(let i=1;i<channels.length;i++)channels[i].set(channels[0]);return true;}
}
registerProcessor('scrapline-r8-recorded',RecordedEngineProcessor);
