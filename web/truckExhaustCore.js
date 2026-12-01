// Original truck exhaust sound design. Uneven bank pulses and broad, low
// exhaust resonances replace the sport-engine synthesizer used in earlier demos.
// This is an artistic heavy V8 proposal, not a verified Raptor recording.
class ExhaustBand{
 constructor(sr,hz,q){const w=2*Math.PI*Math.min(hz,sr*.35)/sr,a=Math.sin(w)/(2*q),d=1+a;this.b=a/d;this.a1=-2*Math.cos(w)/d;this.a2=(1-a)/d;this.x1=this.x2=this.y1=this.y2=0;}
 tick(x){const y=this.b*(x-this.x2)-this.a1*this.y1-this.a2*this.y2;this.x2=this.x1;this.x1=x;this.y2=this.y1;this.y1=y;return y;}
}
export class TruckExhaustEngine{
 constructor(sr,{exhaustRush=true}={}){
  this.exhaustRush=exhaustRush;this.rushLow=0;this.rushHigh=0;this.rushGain=0;this.rushLowAlpha=1-Math.exp(-2*Math.PI*350/sr);this.rushHighAlpha=1-Math.exp(-2*Math.PI*Math.min(2400,sr*.4)/sr);this.rushSmooth=1-Math.exp(-1/(sr*.045));
  this.sr=sr;this.rpm=850;this.load=0;this.level=0;this.phase=0;this.firing=0;this.seed=4639;this.pressure=[0,0];this.front=[0,0];this.dcX=this.dcY=this.out=this.air=0;
  this.banks=[0,1,0,1,1,0,1,0];this.strength=[1,.91,1.04,.94,.98,1.07,.89,1.02];
  this.bands=Array.from({length:2},()=>[new ExhaustBand(sr,72,.7),new ExhaustBand(sr,148,.85),new ExhaustBand(sr,330,.65)]);
  this.rpmSmooth=1-Math.exp(-1/(sr*.065));this.loadSmooth=1-Math.exp(-1/(sr*.035));this.levelSmooth=1-Math.exp(-1/(sr*.012));this.tail=Math.exp(-1/(sr*.010));this.attack=Math.exp(-1/(sr*.0003));
 }
 noise(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/2147483648-1;}
 render(output,rpm,throttle,level){
  rpm=Math.max(0,Math.min(7500,Number.isFinite(rpm)?rpm:0));throttle=Math.max(0,Math.min(1,Number.isFinite(throttle)?throttle:0));level=Math.max(0,Math.min(1,Number.isFinite(level)?level:0));
  if(level===0&&this.level<1e-10){output.fill(0);return;}
  for(let i=0;i<output.length;i++){
   this.rpm+=(rpm-this.rpm)*this.rpmSmooth;this.load+=(throttle-this.load)*this.loadSmooth;this.level+=(level-this.level)*this.levelSmooth;
   this.phase+=this.rpm*4/(60*this.sr);
   if(this.phase>=1){this.phase-=1;const bank=this.banks[this.firing],charge=(.5+1.15*this.load)*this.strength[this.firing]*(1+.045*this.noise());this.firing=(this.firing+1)%8;this.pressure[bank]+=charge;this.front[bank]+=charge;}
   let exhaust=0;
   for(let bank=0;bank<2;bank++){
    this.pressure[bank]*=this.tail;this.front[bank]*=this.attack;const pulse=this.pressure[bank]-this.front[bank],bands=this.bands[bank];
    // Hear one exhaust bank more strongly, retaining the long/short pulse gaps
    // that distinguish a cross-plane rumble from a smooth high-pitched buzz.
    const body=.11*pulse+1.65*bands[0].tick(pulse)+.82*bands[1].tick(pulse)+(.12+.12*this.load)*bands[2].tick(pulse);
    exhaust+=body*(bank===0?1:.42);
   }
   const breath=this.noise();this.air+=.07*(breath-this.air);
   // Broadband exhaust flow follows engine load/RPM, independently of road wind.
   this.rushLow+=this.rushLowAlpha*(breath-this.rushLow);this.rushHigh+=this.rushHighAlpha*(breath-this.rushHigh);
   const rushTarget=this.exhaustRush?.13*Math.pow(this.load,1.35)*Math.max(0,Math.min(1,(this.rpm-1100)/4400)):0;
   this.rushGain+=(rushTarget-this.rushGain)*this.rushSmooth;
   const raw=exhaust+this.air*(.006+.016*this.load),dc=raw-this.dcX+.996*this.dcY;this.dcX=raw;this.dcY=dc;
   const cutoff=380+this.load*420,alpha=1-Math.exp(-2*Math.PI*cutoff/this.sr);this.out+=alpha*(dc-this.out);
   output[i]=this.level*(.65*Math.tanh(this.out*(1.5+.7*this.load))+(this.rushHigh-this.rushLow)*this.rushGain);
  }
 }
}
