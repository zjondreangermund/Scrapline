import {MAX_ARTWORK_SIZE} from './liverySchema.js';
// Local, deterministic edge-connected background removal. Enclosed white
// details are preserved; existing transparent artwork is not cut out again.
export function processAirbrush(input,width,height,{remove=true,tolerance=48,feather=3,style=true}={}){
 const n=width*height;if(input.length!==n*4||width>MAX_ARTWORK_SIZE||height>MAX_ARTWORK_SIZE)throw Error('Invalid artwork pixels');
 const out=new Uint8ClampedArray(input),mask=new Uint8Array(n),queue=new Int32Array(n);let transparent=0;
 for(let i=3;i<input.length;i+=4)if(input[i]<20)transparent++;
 const palette=[];const add=i=>{const c=[input[i*4],input[i*4+1],input[i*4+2]];let best=palette.find(p=>Math.hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2])<24);if(best){const k=++best[3];for(let j=0;j<3;j++)best[j]+=(c[j]-best[j])/k;}else palette.push([...c,1]);};
 for(let x=0;x<width;x+=Math.max(1,Math.floor(width/128))){add(x);add((height-1)*width+x);}for(let y=0;y<height;y+=Math.max(1,Math.floor(height/128))){add(y*width);add(y*width+width-1);}palette.sort((a,b)=>b[3]-a[3]);palette.splice(5);
 const limit=Math.max(8,Math.min(110,tolerance))**2;
 const background=i=>{if(input[i*4+3]<20)return true;return palette.some(p=>(input[i*4]-p[0])**2+(input[i*4+1]-p[1])**2+(input[i*4+2]-p[2])**2<limit);};
 let head=0,tail=0;const seed=i=>{if(!mask[i]&&background(i)){mask[i]=1;queue[tail++]=i;}};
 if(remove&&transparent<n*.01){
  for(let x=0;x<width;x++){seed(x);seed((height-1)*width+x);}for(let y=0;y<height;y++){seed(y*width);seed(y*width+width-1);}
  while(head<tail){const i=queue[head++],x=i%width,y=Math.floor(i/width);if(x)seed(i-1);if(x<width-1)seed(i+1);if(y)seed(i-width);if(y<height-1)seed(i+width);}
 }
 const dist=new Float32Array(n);for(let i=0;i<n;i++)dist[i]=mask[i]||input[i*4+3]<20?0:1000;
 for(let i=0;i<n;i++){const x=i%width;if(x)dist[i]=Math.min(dist[i],dist[i-1]+1);if(i>=width)dist[i]=Math.min(dist[i],dist[i-width]+1);}
 for(let i=n-1;i>=0;i--){const x=i%width;if(x<width-1)dist[i]=Math.min(dist[i],dist[i+1]+1);if(i+width<n)dist[i]=Math.min(dist[i],dist[i+width]+1);}
 for(let i=0;i<n;i++){
  const at=i*4,edge=feather>0?Math.min(1,dist[i]/feather):mask[i]?0:1;out[at+3]=mask[i]?0:Math.round(input[at+3]*edge);
  if(style&&out[at+3]){const x=i%width,y=Math.floor(i/width);for(let c=0;c<3;c++){let sum=input[at+c]*3,weight=3;for(const j of [x?i-1:i,x<width-1?i+1:i,y?i-width:i,y<height-1?i+width:i]){if(Math.abs(input[j*4+c]-input[at+c])<35){sum+=input[j*4+c];weight++;}}out[at+c]=Math.max(0,Math.min(255,Math.round((sum/weight-128)*1.04+128)));}}
 }
 return out;
}
