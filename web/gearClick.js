// A short, dry gear-lever/detent double click, independent of engine pitch.
// Deterministic mechanical transient; no oscillator, loop, delay or reverb.
export function gearClickPcm(sampleRate){
 const pcm=new Float32Array(Math.ceil(sampleRate*.065));let seed=7421,low=0;
 for(let i=0;i<pcm.length;i++){
  const t=i/sampleRate;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const white=seed/2147483648-1;low+=.28*(white-low);
  const pulse=(t<.022?Math.exp(-t/.0038):0)+(t>=.025&&t<.055?.65*Math.exp(-(t-.025)/.005):0);
  const attack=Math.min(1,t/.0006,t<.025?1:(t-.025)/.0006);
  pcm[i]=(white-low)*pulse*Math.max(0,attack)*.44;
 }
 return pcm;
}
