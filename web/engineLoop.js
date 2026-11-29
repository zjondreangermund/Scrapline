// Flatten slow, repeating recording-level swells without removing combustion
// pulses. Circular windows preserve the existing loop seam; this runs once at
// decode time, never in the rendering/audio update loop.
export function steadyEngineLoop(input,sampleRate){
  const n=input.length;if(!n)return new Float32Array();
  const radius=Math.min(Math.floor((n-1)/2),Math.max(1,Math.round(sampleRate*.025)));
  const width=radius*2+1,power=new Float64Array(n);let sum=0;
  for(let j=-radius;j<=radius;j++){const v=input[(j+n)%n];sum+=v*v;}
  let mean=0;
  for(let i=0;i<n;i++){
    power[i]=Math.max(1e-9,sum/width);mean+=input[i]*input[i];
    const old=input[(i-radius+n)%n],next=input[(i+radius+1)%n];sum+=next*next-old*old;
  }
  const target=Math.sqrt(mean/n),out=new Float32Array(n);let peak=0;
  for(let i=0;i<n;i++){
    // Bounded correction keeps quiet texture natural and never amplifies silence.
    const gain=Math.max(.5,Math.min(2,target/Math.sqrt(power[i])));
    out[i]=input[i]*gain;peak=Math.max(peak,Math.abs(out[i]));
  }
  if(peak>.9)for(let i=0;i<n;i++)out[i]*=.9/peak;
  return out;
}
