import {RaptorPreviewEngine} from './raptorPreviewEngine.js';
class RaptorPreviewProcessor extends AudioWorkletProcessor{
 static get parameterDescriptors(){return [
  {name:'rpm',defaultValue:850,minValue:0,maxValue:6500,automationRate:'k-rate'},
  {name:'throttle',defaultValue:0,minValue:0,maxValue:1,automationRate:'k-rate'},
  {name:'level',defaultValue:0,minValue:0,maxValue:1,automationRate:'k-rate'}
 ];}
 constructor(){super();this.engine=new RaptorPreviewEngine(sampleRate);this.disposed=false;this.port.onmessage=e=>{if(e.data?.type==='dispose')this.disposed=true;};}
 process(inputs,outputs,p){
  if(this.disposed)return false;
  const channels=outputs[0];if(!channels?.length)return true;
  this.engine.render(channels[0],p.rpm[0],p.throttle[0],p.level[0]);
  for(let i=1;i<channels.length;i++)channels[i].set(channels[0]);return true;
 }
}
registerProcessor('scrapline-raptor-preview',RaptorPreviewProcessor);
