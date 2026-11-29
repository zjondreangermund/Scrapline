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
  let value=.17*grit*env(t,.0006,.0035);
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
