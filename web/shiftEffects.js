// Original dry racing shift and pressure-release effects. No game audio copied.
export function shiftEffectPcm(sr,kind){
 const turbo=kind==='turbo',seconds=turbo?.28:.085,out=new Float32Array(Math.ceil(sr*seconds));let seed=turbo?92176:1817,low=0,body=0;
 for(let i=0;i<out.length;i++){
  const t=i/sr,u=t/seconds;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const white=seed/2147483648-1;
  low+=(1-Math.exp(-2*Math.PI*(turbo?3200-2200*u:2400)/sr))*(white-low);
  body+=(1-Math.exp(-2*Math.PI*(turbo?350:180)/sr))*(low-body);
  const envelope=turbo?Math.min(1,t/.008)*Math.exp(-t/.065)*(1-u)**2:Math.min(1,t/.0008)*(Math.exp(-t/.008)+(t>.024?.55*Math.exp(-(t-.024)/.007):0));
  out[i]=(turbo?(low-body)*.9:(low-body)*.5+body*.7)*envelope*Math.min(1,(seconds-t)/.008);
 }
 return out;
}
