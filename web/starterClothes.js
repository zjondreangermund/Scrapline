import * as T from 'three';
// The same workwear treatment used by Meadow Market's female farmer.
const cache=new Map();
function canvasMap(key,painter){
 if(cache.has(key))return cache.get(key);
 if(typeof document==='undefined'||typeof document.createElement!=='function')return null;
 let c,ctx;try{c=document.createElement('canvas');c.width=c.height=512;ctx=c.getContext?.('2d');}catch{return null;}
 if(!ctx||!['fillRect','beginPath','moveTo','lineTo','fill','stroke'].every(n=>typeof ctx[n]==='function'))return null;
 painter(ctx,512);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;map.needsUpdate=true;cache.set(key,map);return map;
}
function workFabric(base,style){
 return canvasMap('work:'+base+':'+style,(ctx,n)=>{
  ctx.fillStyle=base;ctx.fillRect(0,0,n,n);
  let z=1234;const rnd=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296);
  // Dispersed thread flecks look like cloth rather than smooth untextured clay.
  for(let i=0;i<16000;i++){const x=rnd()*n,y=rnd()*n;ctx.fillStyle=rnd()>.5?'rgba(255,255,255,.07)':'rgba(12,17,20,.09)';ctx.fillRect(x,y,style==='denim'?2:1,1+rnd()*3);}
  ctx.lineWidth=2;ctx.strokeStyle='rgba(244,226,181,.16)';
  for(let x=35;x<n;x+=230){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,n);ctx.stroke();}
  ctx.lineWidth=.7;ctx.strokeStyle='rgba(18,20,25,.11)';
  for(let y=0;y<n;y+=11){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(n,y);ctx.stroke();}
 });
}
export function dressFarmer(model,variant='man'){
 const woman=variant==='lady';
 const shirt=workFabric(woman?'#926456':'#5c797c','canvas');
 const denim=workFabric(woman?'#5a6260':'#394f61','denim');
 model.traverse(o=>{
  if(!o.isMesh)return;
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   const mesh=(o.name||'').toLowerCase(),mat=(m.name||'').toLowerCase();
   if(/skin|face|hand/.test(mat)||/eyes?|hair/.test(mesh)){m.roughness=.78;m.metalness=0;continue;}
   let tex=null;
   if(/pants|leg|trouser|overall/.test(mesh))tex=denim;
   else if(/body|torso|shirt|jacket/.test(mesh))tex=shirt;
   else if(/feet|boot|shoe/.test(mesh)){m.color.set('#473b30');m.roughness=.88;m.metalness=0;}
   if(tex&&o.geometry?.attributes?.uv){m.map=tex;m.color.set('#ffffff');m.roughness=.84;m.metalness=0;}
   else if(tex){m.color.set(tex===denim?'#415566':'#627c76');m.roughness=.84;}
   m.needsUpdate=true;
  }
 });
}
