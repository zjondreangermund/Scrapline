import {recordedSample} from './recordedResampler.js';
import {recordedTone} from './recordedTone.js';
// Playback of actual recorded PCM. One bank remains active at a steady RPM;
// a second bank is audible only during a short, phase-aligned range transition.
export class RecordedEngine{
 constructor(sampleRate,layers,cylinders=4,tone={}){
  this.sr=sampleRate;this.layers=layers;this.cylinders=cylinders;this.positions=new Float64Array(layers.length);this.active=0;this.previous=-1;this.fade=0;this.cooldown=0;this.rpm=850;this.load=0;this.level=0;this.phase=0;this.low=0;this.tone=recordedTone(sampleRate,tone);this.outletHz=tone.outletHz??12000;
  this.rpmAlpha=1-Math.exp(-1/(sampleRate*.025));this.loadAlpha=1-Math.exp(-1/(sampleRate*.025));this.levelAlpha=1-Math.exp(-1/(sampleRate*.009));this.fadeFrames=Math.round(sampleRate*.025);
 }
 choose(rpm){
  let best=this.active,distance=Math.abs(Math.log(Math.max(1,rpm)/this.layers[best].baseRpm));
  for(let i=0;i<this.layers.length;i++){const d=Math.abs(Math.log(Math.max(1,rpm)/this.layers[i].baseRpm));if(d+.10<distance){best=i;distance=d;}}
  return best;
 }
 sample(index,rpm){
  const layer=this.layers[index],pcm=layer.pcm,n=pcm.length;let pos=this.positions[index];
  const step=Math.max(.2,Math.min(4,rpm/layer.baseRpm))*layer.sampleRate/this.sr,value=recordedSample(pcm,pos,step);
  pos+=step;this.positions[index]=pos%n;return value;
 }
 render(output,rpm,load,level){
  rpm=Math.max(0,Math.min(12000,Number.isFinite(rpm)?rpm:0));load=Math.max(0,Math.min(1,Number.isFinite(load)?load:0));level=Math.max(0,Math.min(1,Number.isFinite(level)?level:0));
  if(level===0&&this.level<1e-10){output.fill(0);this.level=0;return;}
  const chosen=this.choose(this.rpm);
  if(chosen!==this.active&&this.cooldown<=0&&this.previous<0){
   this.previous=this.active;this.active=chosen;this.fade=0;this.cooldown=Math.round(this.sr*.09);
   const layer=this.layers[chosen];this.positions[chosen]=(this.phase%1)*layer.sampleRate*120/(layer.baseRpm*this.cylinders)%layer.pcm.length;
  }
  for(let i=0;i<output.length;i++){
   this.rpm+=(rpm-this.rpm)*this.rpmAlpha;this.load+=(load-this.load)*this.loadAlpha;this.level+=(level-this.level)*this.levelAlpha;this.phase=(this.phase+this.rpm*this.cylinders/(120*this.sr))%1;
   let value=this.sample(this.active,this.rpm);
   if(this.previous>=0){const u=Math.min(1,this.fade++/this.fadeFrames),w=u*u*(3-2*u);value=this.sample(this.previous,this.rpm)*(1-w)+value*w;if(u>=1)this.previous=-1;}
   if(this.cooldown>0)this.cooldown--;
   // A closed throttle softens the recording without manufacturing an engine tone.
   const cutoff=Math.min(this.sr*.45,this.outletHz,5000+this.load*7000),alpha=1-Math.exp(-2*Math.PI*cutoff/this.sr);this.low+=alpha*(value-this.low);
   output[i]=this.tone.tick(this.low)*this.level*(.55+.45*Math.sqrt(this.load));
  }
 }
}
