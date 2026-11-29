import {CombustionEngine} from './combustionCore.js';
class CombustionProcessor extends AudioWorkletProcessor{
 static get parameterDescriptors(){return [
  {name:'rpm',defaultValue:850,minValue:0,maxValue:12000,automationRate:'k-rate'},
  {name:'throttle',defaultValue:0,minValue:0,maxValue:1,automationRate:'k-rate'},
  {name:'level',defaultValue:0,minValue:0,maxValue:1,automationRate:'k-rate'}
 ];}
 constructor(options){super();this.engine=new CombustionEngine(sampleRate,options.processorOptions.config);this.disposed=false;this.port.onmessage=e=>{if(e.data?.type==='dispose')this.disposed=true;};}
 process(inputs,outputs,parameters){
  if(this.disposed)return false;
  const channels=outputs[0];if(!channels?.length)return true;
  this.engine.render(channels[0],parameters.rpm[0],parameters.throttle[0],parameters.level[0]);
  for(let i=1;i<channels.length;i++)channels[i].set(channels[0]);
  return true;
 }
}
registerProcessor('scrapline-combustion',CombustionProcessor);
