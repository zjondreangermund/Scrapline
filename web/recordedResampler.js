// Windowed-sinc playback: band-limit before downsampling so high revs do not
// fold high-frequency recording noise back into the engine as harsh distortion.
const TAPS=32,PHASES=256,RATES=[1,1.25,1.5,1.75,2,2.5,3,3.5,4];
const tables=RATES.map(rate=>{
 const cutoff=.94/rate,table=new Float32Array((PHASES+1)*TAPS),half=TAPS/2;
 for(let phase=0;phase<=PHASES;phase++){
  const fraction=phase/PHASES;let sum=0;
  for(let tap=0;tap<TAPS;tap++){
   const d=tap-half+1-fraction,window=Math.abs(d)>=half?0:.42+.5*Math.cos(Math.PI*d/half)+.08*Math.cos(2*Math.PI*d/half);
   const value=(Math.abs(d)<1e-10?cutoff:Math.sin(Math.PI*cutoff*d)/(Math.PI*d))*window;table[phase*TAPS+tap]=value;sum+=value;
  }
  for(let tap=0;tap<TAPS;tap++)table[phase*TAPS+tap]/=sum;
 }
 return table;
});
export function recordedSample(pcm,position,step){
 let bank=0;while(bank<RATES.length-1&&step>RATES[bank])bank++;
 const table=tables[bank],base=Math.floor(position),phase=(position-base)*PHASES,index=Math.floor(phase),blend=phase-index;
 const at=index*TAPS,next=at+TAPS,n=pcm.length;let value=0;
 for(let tap=0;tap<TAPS;tap++){let source=base-TAPS/2+1+tap;if(source<0)source+=n;else if(source>=n)source-=n;const weight=table[at+tap]+blend*(table[next+tap]-table[at+tap]);value+=pcm[source]*weight;}
 return value;
}
