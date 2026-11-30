// Original lightweight combustion-pulse synthesizer. No audio files, oscillators,
// output delay/reverb, or looping single-cycle waves. Usable offline and in worklets.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,Number.isFinite(x)?x:a));
class Resonator{
 constructor(sr,hz,q){const w=2*Math.PI*Math.min(hz,sr*.4)/sr,alpha=Math.sin(w)/(2*q),a=1+alpha;this.b0=alpha/a;this.b2=-this.b0;this.a1=-2*Math.cos(w)/a;this.a2=(1-alpha)/a;this.x1=0;this.x2=0;this.y1=0;this.y2=0;}
 tick(x){const y=this.b0*x+this.b2*this.x2-this.a1*this.y1-this.a2*this.y2;this.x2=this.x1;this.x1=x;this.y2=this.y1;this.y1=y;return y;}
}
export class CombustionEngine{
 constructor(sampleRate,config){
  this.sr=sampleRate;this.config=config;this.rpm=850;this.throttle=0;this.level=0;this.spool=0;this.phase=0;this.firing=0;this.fires=0;this.seed=18731;this.dcX=0;this.dcY=0;this.low=0;this.air=0;
  this.bankCount=Math.max(...config.banks)+1;
  this.pressure=new Float64Array(this.bankCount);this.front=new Float64Array(this.bankCount);this.charge=new Float64Array(this.bankCount);
  this.exhaust=Array.from({length:this.bankCount},()=>config.exhaust.map((f,i)=>new Resonator(sampleRate,f,[.85,1.15,.7][i])));
  this.intake=config.intake.map(f=>new Resonator(sampleRate,f,.65));
  this.rpmSmooth=1-Math.exp(-1/(sampleRate*.035));this.loadSmooth=1-Math.exp(-1/(sampleRate*.025));this.levelSmooth=1-Math.exp(-1/(sampleRate*.012));this.spoolSmooth=1-Math.exp(-1/(sampleRate*.16));this.fastDecay=Math.exp(-1/(sampleRate*.00023));this.chargeDecay=Math.exp(-1/(sampleRate*.006));
 }
 noise(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/2147483648-1;}
 render(output,rpm,throttle,level){
  const c=this.config,sr=this.sr;rpm=clamp(rpm,0,12000);throttle=clamp(throttle,0,1);level=clamp(level,0,1);
  if(level===0&&this.level<1e-10){this.level=0;output.fill(0);return;}
  const decay=Math.exp(-1/(sr*c.pulse/(1+this.rpm/18000)));
  const warmth=.26+Math.sqrt(c.displacement/c.cylinders)*.55;
  for(let i=0;i<output.length;i++){
   this.rpm+=(rpm-this.rpm)*this.rpmSmooth;this.throttle+=(throttle-this.throttle)*this.loadSmooth;this.level+=(level-this.level)*this.levelSmooth;
   this.spool+=(this.throttle*Math.min(1,this.rpm/4800)-this.spool)*this.spoolSmooth;
   this.phase+=this.rpm*c.cylinders/(120*sr);
   if(this.phase>=1){
    this.phase-=1;const bank=c.banks[this.firing];this.firing=(this.firing+1)%c.banks.length;this.fires++;
    // Pressure varies with cylinder charge, not with a periodic volume LFO.
    const pressure=(.24+.76*this.throttle)*(1+this.noise()*.006);
    this.pressure[bank]+=pressure;this.front[bank]+=pressure;this.charge[bank]+=pressure;
   }
   let exhaust=0,charge=0;
   for(let bank=0;bank<this.bankCount;bank++){
    this.pressure[bank]*=decay;this.front[bank]*=this.fastDecay;this.charge[bank]*=this.chargeDecay;
    const pulse=this.pressure[bank]-this.front[bank];
    const rough=pulse*(1+this.noise()*c.rasp*(c.gt3Exhaust?.05+.10*this.throttle:.08+.2*this.throttle));
    const bands=this.exhaust[bank];
    exhaust+=(rough*.32+bands[0].tick(rough)*(c.gt3Exhaust?2.25:1.8)+bands[1].tick(rough)*(c.gt3Exhaust?1.55:1.1)+bands[2].tick(rough)*(c.gt3Exhaust?.68:c.rasp))*(bank===0?1:c.gt3Exhaust?.98:.91);
    charge+=this.charge[bank];
   }
   const white=this.noise();this.air+=.12*(white-this.air);
   const intakePulse=charge*(.035+.08*this.throttle)+this.air*(.025+this.spool*c.turbo*.16);
   const intake=this.intake[0].tick(intakePulse)*.4+this.intake[1].tick(intakePulse)*(.15+.45*this.throttle+(c.gt3Exhaust?.55*this.throttle*clamp((this.rpm-3800)/5200,0,1):0));
   let raw=exhaust*warmth*(1-c.turbo*.16)+intake;
   if(c.gt3Exhaust){
    // Reference has a dominant moving firing order, not a fixed resonant buzz.
    // Continuous original harmonics track crank speed; a little pressure-pulse
    // texture supplies the exhaust edge under load. No source samples used.
    const a=this.phase*2*Math.PI,load=this.throttle,high=clamp((this.rpm-3500)/5500,0,1);
    const odd=(this.firing%2===0?1:-1)*Math.sin(a*.5);
    const tone=.78*Math.sin(a)+(.09+.055*load)*Math.sin(2*a+.35)+(.028+.045*high)*Math.sin(3*a+.8)+(.026+.045*high)*Math.sin(6*a+.3)+(.025+.025*high)*Math.sin(7*a+.9)+.045*odd;
    raw=tone*(.23+.67*load)+raw*(.12+.08*high);
   }
   // DC removal and a dry load-dependent outlet low-pass. No reflected signal.
   const dc=raw-this.dcX+.997*this.dcY;this.dcX=raw;this.dcY=dc;
   const openness=.14+.28*this.throttle+c.rasp*.12+(c.gt3Exhaust?.14*this.throttle*clamp((this.rpm-3000)/6000,0,1):0);this.low+=openness*(dc-this.low);
   const driven=this.low*(1.5+this.throttle*.9);
   output[i]=this.level*.7*driven/(1+Math.abs(driven));
  }
 }
}
