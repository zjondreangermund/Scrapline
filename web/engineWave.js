// Dry, original inline-four synthesis. No reflected pass-by ambience or reverb.
// Reference RPM sets the four-cylinder four-stroke firing rate (RPM / 30).
export function dryInlineFourWave(sampleRate,baseRpm=3000,roar=.35){
  const cycleSeconds=120/baseRpm,cycles=16;
  const length=Math.round(sampleRate*cycleSeconds*cycles),wave=new Float32Array(length);
  for(let i=0;i<length;i++){
    const crank=i/length*cycles*2*Math.PI,fire=crank*4;
    const combustion=Math.sin(fire)+.34*Math.sin(2*fire+.25)+.17*(1+roar)*Math.sin(3*fire+.6)+.075*(1+roar*2)*Math.sin(5*fire)+.04*roar*Math.sin(7*fire);
    const uneven=1+.035*Math.sin(crank)+.02*Math.sin(crank*2);
    wave[i]=Math.tanh(combustion*uneven*(.8+roar*.25))*.65;
  }
  return wave;
}

// Original dry fallback for a missing recording. Cylinder counts keep firing order
// density distinct; these are synthesized timbres, not claimed vehicle recordings.
export function dryEngineWave(sampleRate,profile={}){
  if(!profile.cylinders||profile.cylinders===4)return dryInlineFourWave(sampleRate,profile.baseRpm||3000,profile.roar??.35);
  const rpm=profile.baseRpm||3000,cycles=16,n=profile.cylinders;
  const length=Math.round(sampleRate*120/rpm*cycles),out=new Float32Array(length);
  for(let i=0;i<length;i++){
    const crank=i/length*cycles*Math.PI*2,fire=crank*n;
    const pulse=Math.sin(fire)+.35*Math.sin(fire*2+.2)+.18*Math.sin(fire*3+.4)+.08*Math.sin(fire*5);
    const character=profile.character==='v8'?.14*Math.sin(crank*2)+.09*Math.sin(fire*.5):profile.character==='flat-six'?.13*Math.sin(fire*2+.9):.1*Math.sin(fire*4+.3);
    out[i]=Math.tanh(pulse*.8+character)*.65;
  }
  return out;
}
