import {catalogVehicle} from './vehicleCatalog.js';
export const MAX_LAYERS=12,MAX_ASSETS=4,MAX_DESIGN_BYTES=2304*1024,MAX_ASSET_CHARS=524288,MAX_ARTWORK_SIZE=1024;
export const PANELS=Object.freeze([
 {id:'left-door',name:'Left door',center:[-.82,.57,.16],size:[1.35,.49,.38],rotation:[0,-Math.PI/2,0],view:'left'},
 {id:'right-door',name:'Right door',center:[.82,.57,.16],size:[1.35,.49,.38],rotation:[0,Math.PI/2,0],view:'right'},
 {id:'left-side',name:'Left side',center:[-.80,.56,0],size:[3.5,.55,.46],rotation:[0,-Math.PI/2,0],view:'left'},
 {id:'right-side',name:'Right side',center:[.80,.56,0],size:[3.5,.55,.46],rotation:[0,Math.PI/2,0],view:'right'},
 {id:'bonnet',name:'Bonnet',center:[0,.79,1.44],size:[1.23,.94,.26],rotation:[-Math.PI/2,0,0],view:'top-front'},
 {id:'roof',name:'Roof',center:[0,1.30,-.42],size:[1.19,1.38,.24],rotation:[-Math.PI/2,0,0],view:'top'},
 {id:'front-bumper',name:'Front bumper',center:[0,.35,1.96],size:[1.44,.23,.32],rotation:[0,0,0],view:'front'},
 {id:'rear-bumper',name:'Rear bumper',center:[0,.35,-1.89],size:[1.44,.23,.32],rotation:[0,Math.PI,0],view:'rear'},
 {id:'hatch',name:'Rear hatch',center:[0,.89,-1.77],size:[1.28,.88,.52],rotation:[0,Math.PI,0],view:'rear'}
]);
export function emptyLivery(vehicle='golf-mk1'){return {version:1,vehicle,assets:{},layers:[]};}
export function cloneLivery(d){return {...d,assets:{...d.assets},layers:d.layers.map(l=>({...l}))};}
const number=(v,min,max,label)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw Error('Invalid '+label);return v;};
const id=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,40}$/.test(v)&&!['__proto__','prototype','constructor'].includes(v);
export function validateLivery(input){
 if(!input||input.version!==1||!catalogVehicle(input.vehicle)||!Array.isArray(input.layers)||!input.assets||Array.isArray(input.assets)||typeof input.assets!=='object')throw Error('Unsupported vehicle livery.');
 if(input.layers.length>MAX_LAYERS||Object.keys(input.assets).length>MAX_ASSETS)throw Error('Use up to 12 layers and 4 different images.');
 const assets=Object.create(null);
 for(const [key,data] of Object.entries(input.assets)){
  if(!id(key)||typeof data!=='string'||data.length>MAX_ASSET_CHARS||!/^data:image\/(png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(data))throw Error('Invalid or oversized artwork.');
  const bytes=Uint8Array.from(atob(data.slice(data.indexOf(',')+1)),c=>c.charCodeAt(0)),info=rasterInfo(bytes);if(!['image/png','image/webp'].includes(info.type)||info.type!==data.slice(5,data.indexOf(';'))||info.width<1||info.height<1||info.width>MAX_ARTWORK_SIZE||info.height>MAX_ARTWORK_SIZE)throw Error('Saved artwork must be PNG/WebP up to 1024 pixels.');
  assets[key]=data;
 }
 const seen=new Set();const layers=input.layers.map(l=>{
  if(!l||!id(l.id)||seen.has(l.id)||!Object.hasOwn(assets,l.asset)||!PANELS.some(p=>p.id===l.panel))throw Error('Invalid livery layer.');seen.add(l.id);
  if(!['gloss','satin','matte'].includes(l.finish)||!['paint','multiply'].includes(l.blend)||typeof l.mirror!=='boolean')throw Error('Invalid paint finish.');
  return {id:l.id,asset:l.asset,panel:l.panel,name:typeof l.name==='string'?l.name.slice(0,40):'Artwork',x:number(l.x,-.5,.5,'horizontal placement'),y:number(l.y,-.5,.5,'vertical placement'),scale:number(l.scale,.05,2,'scale'),rotation:number(l.rotation,-180,180,'rotation'),mirror:l.mirror,opacity:number(l.opacity,0,1,'opacity'),softness:number(l.softness,0,8,'soft edge'),finish:l.finish,blend:l.blend};
 });
 const d={version:1,vehicle:input.vehicle,assets,layers};if(JSON.stringify(d).length>MAX_DESIGN_BYTES)throw Error('Design is too large. Use fewer images.');return d;
}
export function defaultLayer(asset,panel='left-door',name='Artwork'){return {id:crypto.randomUUID().replaceAll('-','').slice(0,20),asset,panel,name,x:0,y:0,scale:.65,rotation:0,mirror:false,opacity:1,softness:0,finish:'gloss',blend:'paint'};}
export function rasterInfo(b){
 const u32=(i)=>((b[i]*16777216+b[i+1]*65536+b[i+2]*256+b[i+3])>>>0),text=(i,n)=>String.fromCharCode(...b.slice(i,i+n));
 if(b.length>=24&&b[0]===137&&text(1,3)==='PNG'&&text(12,4)==='IHDR')return {type:'image/png',width:u32(16),height:u32(20)};
 if(b.length>=30&&text(0,4)==='RIFF'&&text(8,4)==='WEBP'){
  const kind=text(12,4);if(kind==='VP8X')return {type:'image/webp',width:1+b[24]+b[25]*256+b[26]*65536,height:1+b[27]+b[28]*256+b[29]*65536};
  if(kind==='VP8L'&&b[20]===47)return {type:'image/webp',width:1+b[21]+((b[22]&63)<<8),height:1+(b[22]>>6)+(b[23]<<2)+((b[24]&15)<<10)};
  if(kind==='VP8 '&&b[23]===157&&b[24]===1&&b[25]===42)return {type:'image/webp',width:(b[26]+256*b[27])&16383,height:(b[28]+256*b[29])&16383};
 }
 if(b[0]===255&&b[1]===216){let at=2;while(at+8<b.length){if(b[at]!==255){at++;continue;}const marker=b[at+1],length=b[at+2]*256+b[at+3];if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker))return {type:'image/jpeg',height:b[at+5]*256+b[at+6],width:b[at+7]*256+b[at+8]};if(length<2)break;at+=2+length;}}
 throw Error('Choose a valid JPG, PNG or WebP image.');
}
