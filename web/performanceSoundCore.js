import {TwinTurboFlow} from './twinTurboSoundCore.js';
// Dry, pressure-driven exhaust voices. Split manifolds expose lower firing orders
// rather than amplifying a thin full-cylinder buzz. Original game sound design.
class ExhaustBand{
 constructor(sr,hz,q){const w=2*Math.PI*Math.min(hz,sr*.35)/sr,a=Math.sin(w)/(2*q),d=1+a;this.b=a/d;this.a1=-2*Math.cos(w)/d;this.a2=(1-a)/d;this.x1=this.x2=this.y1=this.y2=0;}
 tick(x){const y=this.b*(x-this.x2)-this.a1*this.y1-this.a2*this.y2;this.x2=this.x1;this.x1=x;this.y2=this.y1;this.y1=y;return y;}
}
export class PerformanceExhaustBody{
 constructor(sr,config){
  this.sr=sr;this.config=config;this.rpm=850;this.load=0;this.level=0;this.phase=0;this.firing=0;this.seed=4639;this.pressure=[0,0];this.front=[0,0];this.dcX=this.dcY=this.out=this.air=0;
  this.banks=config.manifolds||config.banks;this.strength=config.pulseStrengths||[1,.90,1.06,.94,.98,1.08,.89,1.03];
  this.bands=Array.from({length:2},()=>config.exhaust.map((hz,i)=>new ExhaustBand(sr,hz,[.65,.72,.6][i])));
  this.rpmSmooth=1-Math.exp(-1/(sr*.055));this.loadSmooth=1-Math.exp(-1/(sr*.035));this.levelSmooth=1-Math.exp(-1/(sr*.012));this.tail=Math.exp(-1/(sr*config.tail));this.attack=Math.exp(-1/(sr*.00035));this.cam=0;this.camOn=false;this.camSmooth=1-Math.exp(-1/(sr*(config.swapVtec?.018:.032)));this.camPulse=0;this.camFilter=config.swapVtec?new ExhaustBand(sr,config.camIntakeHz||1150,1.15):null;
 }
 noise(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/2147483648-1;}
 render(output,rpm,throttle,level){
  rpm=Math.max(0,Math.min(12000,Number.isFinite(rpm)?rpm:0));throttle=Math.max(0,Math.min(1,Number.isFinite(throttle)?throttle:0));level=Math.max(0,Math.min(1,Number.isFinite(level)?level:0));
  if(level===0&&this.level<1e-10){output.fill(0);return;}
  const c=this.config;
  for(let i=0;i<output.length;i++){
   this.rpm+=(rpm-this.rpm)*this.rpmSmooth;this.load+=(throttle-this.load)*this.loadSmooth;this.level+=(level-this.level)*this.levelSmooth;
   this.phase+=this.rpm*c.cylinders/(120*this.sr);
   const interval=c.firingIntervals?.[this.firing]||1;
   if(this.phase>=interval){this.phase-=interval;const bank=this.banks[this.firing],charge=(.5+1.15*this.load)*this.strength[this.firing%this.strength.length]*(1+.035*this.noise());this.firing=(this.firing+1)%this.banks.length;this.pressure[bank]+=charge;this.front[bank]+=charge;}
   if(c.camRpm){if(this.rpm>=c.camRpm&&this.load>.36)this.camOn=true;else if(this.rpm<c.camRpm-180||this.load<.22)this.camOn=false;this.cam+=((this.camOn?c.camStrength:0)-this.cam)*this.camSmooth;}
   let exhaust=0;
   for(let bank=0;bank<2;bank++){
    this.pressure[bank]*=this.tail;this.front[bank]*=this.attack;const pulse=this.pressure[bank]-this.front[bank],b=this.bands[bank];
    const body=.09*pulse+c.body*(1-.12*this.cam)*b[0].tick(pulse)+c.bark*(1+.26*this.cam)*b[1].tick(pulse)+(c.edge*(.35+.65*this.load)+.65*this.cam)*b[2].tick(pulse);
    exhaust+=body*(bank===0?1:c.balance);
   }
   // A separate high-lift intake resonance follows actual cylinder firing pulses, not a looping tone.
   let induction=0;if(this.camFilter){const pulse=this.phase<.23?Math.sin(Math.PI*this.phase/.23):0;this.camPulse+=.38*(pulse-this.camPulse);const resonance=this.camFilter.tick(this.camPulse);induction=this.cam*(.34*this.camPulse+2.2*resonance)*(.25+.75*this.load);}
   this.air+=.065*(this.noise()-this.air);
   const raw=exhaust+induction+this.air*(.004+.012*this.load),dc=raw-this.dcX+.996*this.dcY;this.dcX=raw;this.dcY=dc;
   const cutoff=c.cutoff[0]+c.cutoff[1]*this.load+1350*this.cam,alpha=1-Math.exp(-2*Math.PI*Math.min(cutoff,this.sr*.4)/this.sr);this.out+=alpha*(dc-this.out);
   output[i]=this.level*.65*Math.tanh(this.out*(1.5+.7*this.load+.45*this.cam)+(this.camFilter?induction*1.55:0));
  }
 }
}
export class PerformanceSoundEngine{
 constructor(sr,config,boost){this.body=new PerformanceExhaustBody(sr,config);this.flow=boost?new TwinTurboFlow(sr,{stages:boost==='single'?1:2,parallel:true}):null;}
 render(output,rpm,throttle,level){this.body.render(output,rpm,throttle,level);this.flow?.render(output,rpm,throttle,level);}
}
