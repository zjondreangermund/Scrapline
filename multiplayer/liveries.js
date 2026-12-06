import {createHash} from 'node:crypto';
import {validateLivery,rasterInfo,MAX_DESIGN_BYTES,MAX_ARTWORK_SIZE} from '../web/liverySchema.js';
import {sameOrigin} from './security.js';
export class LiveryRegistry{
 constructor({maxBytes=32*1024*1024,maxEntries=128,ttl=20*60*1000}={}){Object.assign(this,{maxBytes,maxEntries,ttl,bytes:0,entries:new Map()});}
 clean(now=Date.now()) {for(const [id,e] of this.entries)if(!e.pins&&now-e.at>this.ttl)this.remove(id);}
 remove(id){const e=this.entries.get(id);if(e&&!e.pins){this.entries.delete(id);this.bytes-=e.bytes;}}
 put(input){const d=validateLivery(input);for(const data of Object.values(d.assets)){const b=Buffer.from(data.split(',')[1],'base64'),info=rasterInfo(b);if(!['image/png','image/webp'].includes(info.type)||info.type!==data.slice(5,data.indexOf(';'))||info.width<1||info.height<1||info.width>MAX_ARTWORK_SIZE||info.height>MAX_ARTWORK_SIZE)throw Error('Artwork must be a normalized PNG/WebP, up to 1024 pixels.');}
  const json=JSON.stringify(d),bytes=Buffer.byteLength(json),id=createHash('sha256').update(json).digest('hex');this.clean();if(this.entries.has(id)){this.entries.get(id).at=Date.now();return id;}
  for(const [old,e] of [...this.entries].sort((a,b)=>a[1].at-b[1].at)){if(this.bytes+bytes<=this.maxBytes&&this.entries.size<this.maxEntries)break;if(!e.pins)this.remove(old);}
  if(this.bytes+bytes>this.maxBytes||this.entries.size>=this.maxEntries)throw Error('Livery sharing is busy. Retry shortly.');this.entries.set(id,{json,bytes,at:Date.now(),pins:0});this.bytes+=bytes;return id;
 }
 get(id){const e=this.entries.get(id);if(!e)return null;e.at=Date.now();return e.json;}
 pin(id){const e=this.entries.get(id);if(e)e.pins++;}
 release(id){const e=this.entries.get(id);if(e)e.pins=Math.max(0,e.pins-1);}
}
export const liveryRegistry=new LiveryRegistry();
const rates=new Map();
export async function liveryRoute(req,res){
 const path=new URL(req.url,'http://local').pathname;if(!path.startsWith('/api/liveries'))return false;
 const reply=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(typeof value==='string'?value:JSON.stringify(value));};
 if(!sameOrigin(req)){reply(403,{error:'Use the game website.'});return true;}
 const match=path.match(/^\/api\/liveries\/([a-f0-9]{64})$/);
 if(req.method==='GET'&&match){const json=liveryRegistry.get(match[1]);reply(json?200:404,json||{error:'Livery expired. Rejoin from the garage to share it again.'});return true;}
 if(req.method!=='POST'||path!=='/api/liveries'){reply(405,{error:'Unsupported livery request.'});return true;}
 const ip=String(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',').at(-1).trim(),now=Date.now();if(rates.size>4096)for(const [k,v] of rates)if(now-v.at>60000)rates.delete(k);if(rates.size>8192){reply(429,{error:'Retry shortly.'});req.resume();return true;}let rate=rates.get(ip);if(!rate||now-rate.at>60000){rate={at:now,n:0};rates.set(ip,rate);}if(++rate.n>20){reply(429,{error:'Too many livery uploads. Retry in a minute.'});req.resume();return true;}
 const size=Number(req.headers['content-length']);if((Number.isFinite(size)&&size>MAX_DESIGN_BYTES)||!String(req.headers['content-type']).startsWith('application/json')){reply(413,{error:'Use a compact livery JSON document.'});req.resume();return true;}
 try{let bytes=0;const chunks=[];for await(const chunk of req){bytes+=chunk.length;if(bytes>MAX_DESIGN_BYTES){reply(413,{error:'Livery is too large.'});return true;}chunks.push(chunk);}const id=liveryRegistry.put(JSON.parse(Buffer.concat(chunks).toString('utf8')));reply(201,{id});}catch(error){if(!res.headersSent)reply(400,{error:error.message||'Invalid livery.'});}return true;
}
