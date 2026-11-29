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
