// Short steel selector/detent impacts with a damped metallic ring. One-shot only;
// entirely separate from engine synthesis, pitch and continuous playback.
export function gearClickPcm(sampleRate){
 const pcm=new Float32Array(Math.ceil(sampleRate*.11));let seed=7421,peak=0;
 for(let i=0;i<pcm.length;i++){
  const t=i/sampleRate;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/2147483648-1;
  let value=0;
  for(const [start,level] of [[0,1],[.021,.48]]){const x=t-start;if(x<0)continue;
   const attack=Math.min(1,x/.0005);
   value+=level*attack*(noise*.42*Math.exp(-x/.0022)+.22*Math.sin(2*Math.PI*735*x)*Math.exp(-x/.02)+.25*Math.sin(2*Math.PI*1693*x)*Math.exp(-x/.026)+.17*Math.sin(2*Math.PI*2861*x)*Math.exp(-x/.015));
  }
  pcm[i]=value*Math.max(0,Math.min(1,(.10-t)/.01));peak=Math.max(peak,Math.abs(pcm[i]));
 }
 for(let i=0;i<pcm.length;i++)pcm[i]*=.55/Math.max(1e-9,peak);
 return pcm;
}
