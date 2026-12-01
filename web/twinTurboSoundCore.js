import {CombustionEngine} from './combustionCore.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,Number.isFinite(x)?x:a));
class PortBand{
 constructor(sr,hz,q){const w=2*Math.PI*Math.min(hz,sr*.35)/sr,a=Math.sin(w)/(2*q),d=1+a;this.b=a/d;this.a1=-2*Math.cos(w)/d;this.a2=(1-a)/d;this.x1=this.x2=this.y1=this.y2=0;}
 tick(x){const y=this.b*(x-this.x2)-this.a1*this.y1-this.a2*this.y2;this.x2=this.x1;this.x1=x;this.y2=this.y1;this.y1=y;return y;}
}
// Original rotary-inspired port pulses. Two rotor events per shaft revolution;
// no four/six-cylinder preset is repitched to impersonate the rotary.
export class Rotary13BEngine{
 constructor(sr){
  this.sr=sr;this.rpm=850;this.load=this.level=this.phase=this.fires=this.pressure=this.front=this.dcX=this.dcY=this.low=0;this.seed=1302;
  this.bands=[new PortBand(sr,130,.75),new PortBand(sr,480,.95),new PortBand(sr,1480,.8)];this.rpmSmooth=1-Math.exp(-1/(sr*.035));this.smooth=1-Math.exp(-1/(sr*.02));this.levelSmooth=1-Math.exp(-1/(sr*.012));this.decay=Math.exp(-1/(sr*.0015));this.fast=Math.exp(-1/(sr*.00013));
 }
 noise(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/2147483648-1;}
 render(output,rpm,load,level){
  rpm=clamp(rpm,0,10000);load=clamp(load,0,1);level=clamp(level,0,1);
  if(level===0&&this.level<1e-10){output.fill(0);return;}
  for(let i=0;i<output.length;i++){
   this.rpm+=(rpm-this.rpm)*this.rpmSmooth;this.load+=(load-this.load)*this.smooth;this.level+=(level-this.level)*this.levelSmooth;
   this.phase+=this.rpm/(30*this.sr);
   if(this.phase>=1){this.phase-=1;this.fires++;const charge=(.3+.9*this.load)*(this.fires%2?1:.95)*(1+.025*this.noise());this.pressure+=charge;this.front+=charge;}
   this.pressure*=this.decay;this.front*=this.fast;
   const pulse=this.pressure-this.front,edge=pulse*(1+.08*this.load*this.noise());
   const raw=.3*edge+.65*this.bands[0].tick(edge)+1.35*this.bands[1].tick(edge)+(.2+.7*this.load)*this.bands[2].tick(edge);
   const dc=raw-this.dcX+.997*this.dcY;this.dcX=raw;this.dcY=dc;this.low+=(.22+.25*this.load)*(dc-this.low);
   output[i]=this.level*.6*Math.tanh(this.low*(1.6+.8*this.load));
  }
 }
}
// Artistic 2JZ-inspired six-cylinder exhaust body. Resonances are sound design,
// not measurements of an OEM exhaust or claims of an exact factory recording.
const SIX={cylinders:6,banks:[0,0,0,0,0,0],displacement:3,exhaust:[100,330,1020],intake:[210,860],pulse:.0032,rasp:.23,turbo:0};
export class TwinTurboFlow{
 constructor(sr,{stages=2,parallel=false}={}){this.stages=stages;this.parallel=parallel;this.sr=sr;this.primary=this.secondary=this.release=this.level=this.low=this.high=this.phase=0;this.lastThrottle=0;this.seed=23019;this.lo=1-Math.exp(-2*Math.PI*550/sr);this.hi=1-Math.exp(-2*Math.PI*Math.min(3600,sr*.4)/sr);this.up1=1-Math.exp(-1/(sr*.2));this.up2=1-Math.exp(-1/(sr*.32));this.levelSmooth=1-Math.exp(-1/(sr*.012));this.releaseDecay=Math.exp(-1/(sr*.19));}
 noise(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/2147483648-1;}
 render(output,rpm,throttle,level){
  throttle=clamp(throttle,0,1);level=clamp(level,0,1);rpm=clamp(rpm,0,10000);
  // One pressure release per throttle drop, proportional to stored boost.
  if(this.lastThrottle-throttle>.18&&this.primary+this.secondary>.2)this.release=Math.max(this.release,Math.min(1,this.primary*.65+this.secondary*.5));
  this.lastThrottle=throttle;
  const target1=throttle*clamp((rpm-1400)/2600,0,1),target2=this.stages===1?0:this.parallel?target1:throttle*clamp((rpm-3500)/2400,0,1);
  for(let i=0;i<output.length;i++){
   this.primary+=(target1-this.primary)*this.up1;this.secondary+=(target2-this.secondary)*this.up2;this.level+=(level-this.level)*this.levelSmooth;this.release*=this.releaseDecay;
   const noise=this.noise();this.low+=this.lo*(noise-this.low);this.high+=this.hi*(noise-this.high);const air=this.high-this.low;
   const boost=this.primary+this.secondary*.65;this.phase+=(1050+this.primary*700+this.secondary*1100)/this.sr;this.phase-=Math.floor(this.phase);
   const spool=air*.095*boost*(.25+.75*throttle)+Math.sin(this.phase*Math.PI*2)*.003*boost*boost;
   output[i]+=this.level*(spool+air*this.release*.22);
  }
 }
}
export class TwinTurboSoundEngine{
 constructor(sr,kind,{turbo=true}={}){if(!['rotary-13b','six-2jz'].includes(kind))throw Error('Unknown twin turbo engine');this.kind=kind;this.body=kind==='rotary-13b'?new Rotary13BEngine(sr):new CombustionEngine(sr,SIX);this.flow=new TwinTurboFlow(sr);this.turbo=turbo;}
 render(output,rpm,throttle,level){this.body.render(output,rpm,throttle,level);if(this.turbo)this.flow.render(output,rpm,throttle,level);}
}
