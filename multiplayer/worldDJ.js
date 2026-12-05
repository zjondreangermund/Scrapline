import {randomUUID} from 'node:crypto';
import {validPreviewKey} from './trackPreviewAccess.js';
import {sameOrigin} from './security.js';
const WORLD_HASH=process.env.CRANK_WORLD_PREVIEW_HASH||'3511617db9c695f7814969dafe8f94ff040ffad94b0100e30410fb6282ac6d4d';
const MAX=12*1024*1024,LIMIT=6;
const TYPES={'audio/mpeg':'audio/mpeg','audio/mp4':'audio/mp4','audio/x-m4a':'audio/mp4','audio/wav':'audio/wav','audio/x-wav':'audio/wav','audio/ogg':'audio/ogg','audio/webm':'audio/webm'};
const tracks=[];let epoch=Date.now(),uploading=false;
// Original, generated instrumental festival loop. No external song or recording.
function makeLoop(){
 const rate=16000,seconds=16,n=rate*seconds,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
 let seed=17;const notes=[55,55,65.406,55,73.416,65.406,49,49];
 for(let i=0;i<n;i++){const t=i/rate,beat=t%.5,step=Math.floor(t*2),half=t%.25,f=notes[Math.floor(step/4)%notes.length],kick=Math.sin(2*Math.PI*(47*beat+48*(1-Math.exp(-beat*28))/28))*Math.exp(-beat*16)*.56;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/4294967296*2-1,hat=noise*Math.exp(-half*75)*.09,snare=step%2?noise*Math.exp(-beat*28)*.16:0,bass=Math.sin(2*Math.PI*f*t)*Math.min(1,half*80)*Math.exp(-half*4)*.22,arp=Math.sin(2*Math.PI*f*[4,6,8,6][Math.floor(t*4)%4]*t)*Math.min(1,half*100)*Math.exp(-half*10)*.075;const v=Math.max(-1,Math.min(1,kick+hat+snare+bass+arp));b.writeInt16LE(Math.round(v*30000),44+i*2);}
 return {id:'crank-original',name:'CRANK • Festival Loop',duration:seconds,type:'audio/wav',bytes:b};
}
const original=makeLoop();
export function currentDJ(now=Date.now(),list=tracks.length?tracks:[original],start=epoch){const total=list.reduce((a,t)=>a+t.duration,0);let pos=((now-start)/1000%total+total)%total;for(const t of list){if(pos<t.duration)return {id:t.id,position:pos};pos-=t.duration;}return {id:list[0].id,position:0};}
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});res.end(JSON.stringify(data));}
function metadata(){const list=tracks.length?tracks:[original],now=Date.now();return {now,epoch,tracks:list.map(({id,name,duration})=>({id,name,duration})),...currentDJ(now),capacity:LIMIT,uploaded:tracks.length};}
export async function djRoute(req,res){
 const url=new URL(req.url,'http://localhost'),m=url.pathname.match(/^\/track-test\/([-_A-Za-z0-9]{32})\/dj\/(playlist|upload|audio\/([a-z0-9-]+))$/);
 if(!m||!validPreviewKey(m[1],WORLD_HASH)||!sameOrigin(req)){json(res,404,{error:'Not found'});return;}
 const action=m[2];
 if(action==='playlist'&&req.method==='GET'){json(res,200,metadata());return;}
 if(action==='upload'&&req.method==='POST'){
  const len=Number(req.headers['content-length']),mime=String(req.headers['content-type']||'').split(';')[0],type=Object.hasOwn(TYPES,mime)?TYPES[mime]:null,duration=Number(url.searchParams.get('duration')),name=String(url.searchParams.get('name')||'DJ track').replace(/[\x00-\x1f\x7f]/g,'').slice(0,100);
  if(uploading||tracks.length>=LIMIT){json(res,409,{error:'DJ queue is full or another upload is running (6 tracks max).'});return;}
  if(!Number.isInteger(len)||len<44||len>MAX||!type||!Number.isFinite(duration)||duration<1||duration>900){json(res,400,{error:'Use supported audio, 1–900 seconds, up to 12 MB.'});return;}
  uploading=true;try{const parts=[];let total=0;for await(const part of req){total+=part.length;if(total>MAX||total>len){json(res,413,{error:'Track too large'});return;}parts.push(part);}if(total!==len){json(res,400,{error:'Incomplete track'});return;}
  const bytes=Buffer.concat(parts,total);const now=Date.now();if(!tracks.length)epoch=now;else{const totalSeconds=tracks.reduce((n,t)=>n+t.duration,0);epoch=now-((now-epoch)%(totalSeconds*1000));}tracks.push({id:randomUUID(),name,duration,type,bytes});json(res,201,metadata());}catch{if(!res.headersSent)json(res,400,{error:'Upload interrupted'});}finally{uploading=false;}return;
 }
 if(m[3]&&['GET','HEAD'].includes(req.method)){const t=m[3]===original.id?original:tracks.find(t=>t.id===m[3]);if(!t){json(res,404,{error:'Track not found'});return;}const n=t.bytes.length;let start=0,end=n-1,status=200;const range=req.headers.range;if(range){const r=/^bytes=(\d*)-(\d*)$/.exec(range);if(!r||(!r[1]&&!r[2])){res.writeHead(416,{'Content-Range':'bytes */'+n});res.end();return;}if(!r[1])start=Math.max(0,n-Number(r[2]));else{start=Number(r[1]);if(r[2])end=Math.min(end,Number(r[2]));}if(!Number.isSafeInteger(start)||start<0||start>end||start>=n){res.writeHead(416,{'Content-Range':'bytes */'+n});res.end();return;}status=206;}
 res.writeHead(status,{'Content-Type':t.type,'Content-Length':end-start+1,'Accept-Ranges':'bytes','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',...(status===206?{'Content-Range':'bytes '+start+'-'+end+'/'+n}:{})});res.end(req.method==='HEAD'?undefined:t.bytes.subarray(start,end+1));return;}
 json(res,405,{error:'Unsupported DJ action'});
}
