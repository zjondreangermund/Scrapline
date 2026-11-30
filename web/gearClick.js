// Cabin-like manual gear engagement: selector release, short textured linkage
// travel, then a firm steel dog/detent impact with a short housing resonance.
// Original procedural Foley, not a recording. No tonal beep, loop, or engine layer.
export function gearClickPcm(sampleRate){
 const pcm=new Float32Array(Math.ceil(sampleRate*.11));let seed=7421,peak=0,low=0,previous=0;
 const env=(x,attack,decay)=>x<0?0:Math.min(1,x/attack)*Math.exp(-x/decay);
 for(let i=0;i<pcm.length;i++){
  const t=i/sampleRate;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const white=seed/2147483648-1;
  low+=(white-low)*(1-Math.exp(-2*Math.PI*1150/sampleRate));
  const grit=white-low,edge=grit-previous;previous=grit;
  // A small mechanical release and friction of the selector moving in its gate.
  let value=(.27*grit+.32*Math.sin(2*Math.PI*260*t))*env(t,.0006,.0055);
  const slide=t-.006;
  if(slide>0&&slide<.019)value+=.14*(.7*grit+.3*low)*Math.sin(Math.PI*slide/.019)**2;
  // The distinct heavy engagement impact; irregular modes die quickly like
  // steel mounted inside a lubricated gearbox, rather than a struck bell.
  for(const [start,weight] of [[.027,1],[.039,.25]]){
   const x=t-start;if(x<0)continue;
   value+=weight*(.47*grit*env(x,.00035,.0027)+.12*edge*env(x,.00025,.0016)
    +.53*Math.sin(2*Math.PI*185*x)*env(x,.001,.008)
    +.28*Math.sin(2*Math.PI*417*x)*env(x,.0005,.013)
    +.18*Math.sin(2*Math.PI*923*x)*env(x,.0005,.010)
    +.11*Math.sin(2*Math.PI*1777*x)*env(x,.00035,.006));
  }
  pcm[i]=value*Math.max(0,Math.min(1,(.09-t)/.012));peak=Math.max(peak,Math.abs(pcm[i]));
 }
 for(let i=0;i<pcm.length;i++)pcm[i]*=.84/Math.max(1e-9,peak);
 return pcm;
}

// A shift is mostly the engine catching under load, with a quiet linkage
// thunk beneath it. Generate original, short exhaust pulses at the next gear's
// firing rate. This is a one-shot; the driving engine never changes voices.
export function shiftEffectPcm(sampleRate,turbo=0,{toRpm=4400,cylinders=4,duration=.17}={}){
 const pcm=new Float32Array(Math.ceil(sampleRate*.28)),metal=gearClickPcm(sampleRate);
 const rpm=Math.max(900,Math.min(10000,Number.isFinite(toRpm)?toRpm:4400));
 const hz=rpm*Math.max(2,Math.min(12,cylinders))/120;
 let seed=91831,phase=.9,pressure=0,front=0,low=0,dcX=0,dcY=0,airLow=0,airHigh=0,peak=0;
 const catchAt=duration*.44,decay=Math.exp(-1/(sampleRate*.0028)),fast=Math.exp(-1/(sampleRate*.00025));
 for(let i=0;i<pcm.length;i++){
  const t=i/sampleRate;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const white=seed/2147483648-1;
  let value=(metal[i]||0)*.24;
  const x=t-catchAt;
  if(x>=0&&x<.15){
   phase+=hz/sampleRate;if(phase>=1){phase-=1;pressure+=1;front+=1;}
   pressure*=decay;front*=fast;
   const envelope=Math.min(1,x/.006)*Math.exp(-x/.040)*Math.max(0,Math.min(1,(.15-x)/.025));
   const pulse=(pressure-front)*(1+white*.18);
   const dc=pulse-dcX+.985*dcY;dcX=pulse;dcY=dc;
   low+=(dc-low)*.42;
   value+=(low*1.6+Math.sin(phase*Math.PI*2)*.09)*envelope;
  }
  // Brief lift-off pressure release on turbo cars. No NOS/boost bed, whistle,
  // repeating flutter or long hiss is mixed into the driving engine.
  const air=t-.018;
  if(turbo>0&&air>0&&air<.18){
   airHigh+=(white-airHigh)*(1-Math.exp(-2*Math.PI*3300/sampleRate));
   airLow+=(white-airLow)*(1-Math.exp(-2*Math.PI*700/sampleRate));
   const envelope=Math.min(1,air/.009)*Math.exp(-air/.041)*Math.max(0,Math.min(1,(.18-air)/.03));
   value+=(airHigh-airLow)*envelope*(.23+.15*Math.min(1,turbo));
  }
  value*=Math.max(0,Math.min(1,(.25-t)/.02));
  pcm[i]=.78*value/(.78+Math.abs(value));
 }
 return pcm;
}
