import {initialCareer} from '../web/careerCatalog.js';
import {careerAction} from './careerEconomy.js';
import {GarageFileStore,legacyFileName} from './garageFiles.js';
import {randomBytes,createHash} from 'node:crypto';
import {mkdir,readFile,open,rename,unlink} from 'node:fs/promises';
import {join} from 'node:path';
import {sameOrigin} from './security.js';
import {cloudChanges,recoveryToken,recoveryLabel,MAX_CLOUD_BYTES} from '../web/cloudSaveSchema.js';
import {validateLivery} from '../web/liverySchema.js';
import {catalogVehicle} from '../web/vehicleCatalog.js';
const cookieName='crank_garage',readyCookie='crank_garage_ready';
const cookieValue=(req,name)=>(req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(name+'='))?.slice(name.length+1);
const digest=token=>createHash('sha256').update(token).digest('hex');
export const cookieToken=req=>{try{return recoveryToken((req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(cookieName+'='))?.slice(cookieName.length+1));}catch{return null;}};
export class GarageStore{
 constructor(directory){this.directory=directory;this.locks=new Map();}
 async load(token){if(!this.directory)throw Error('Online garage storage is unavailable.');try{return JSON.parse(await readFile(join(this.directory,digest(token)+'.json'),'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}}
 async write(token,profile){await mkdir(this.directory,{recursive:true});const path=join(this.directory,digest(token)+'.json'),temp=path+'.'+randomBytes(8).toString('hex')+'.tmp';let f;try{f=await open(temp,'wx',0o600);await f.writeFile(JSON.stringify(profile));await f.sync();await f.close();f=null;await rename(temp,path);}finally{if(f)await f.close();await unlink(temp).catch(()=>{});}}
 async create(){const token=randomBytes(20).toString('hex'),profile={version:1,revision:0,saves:{},liveries:{},updatedAt:new Date().toISOString()};await this.write(token,profile);return {token,profile};}
 async mutateCareer(token,apply){const key=digest(token),previous=this.locks.get(key)||Promise.resolve();const next=previous.catch(()=>{}).then(async()=>{const profile=await this.load(token);if(!profile)return {status:401};const career=profile.career||initialCareer(),result=await apply(career);if(result.status===200&&result.career!==career)await this.write(token,{...profile,career:result.career});return result;});this.locks.set(key,next);try{return await next;}finally{if(this.locks.get(key)===next)this.locks.delete(key);}}
 async career(token,action,input={}){return this.mutateCareer(token,career=>{if(action==='read')return {status:200,career};if(!Number.isSafeInteger(input.revision)||input.revision!==career.revision)return {status:409,career};return {status:200,career:careerAction(career,action,input)};});}
 async patch(token,input){const key=digest(token),previous=this.locks.get(key)||Promise.resolve();const next=previous.catch(()=>{}).then(async()=>{const profile=await this.load(token);if(!profile)return {status:401};if(!Number.isSafeInteger(input.revision)||input.revision!==profile.revision)return {status:409,profile};const changes=cloudChanges(input.changes||{}),liveries=input.liveries||{};if(!liveries||Array.isArray(liveries)||typeof liveries!=='object'||Object.keys(liveries).some(k=>!catalogVehicle(k)))throw Error('Unsupported garage livery.');const saves={...profile.saves},art={...profile.liveries};for(const [k,v] of Object.entries(changes)){if(v===null)delete saves[k];else saves[k]=v;}for(const [k,v] of Object.entries(liveries)){if(v===null)delete art[k];else {const design=validateLivery(v);if(design.vehicle!==k)throw Error('Livery vehicle does not match its garage slot.');art[k]=design;}}if(JSON.stringify(saves)===JSON.stringify(profile.saves)&&JSON.stringify(art)===JSON.stringify(profile.liveries))return {status:200,profile};const updated={...profile,version:1,revision:profile.revision+1,saves,liveries:art,updatedAt:new Date().toISOString()};if(Buffer.byteLength(JSON.stringify(updated))>MAX_CLOUD_BYTES)throw Error('Garage save is too large.');await this.write(token,updated);return {status:200,profile:updated};});this.locks.set(key,next);try{return await next;}finally{if(this.locks.get(key)===next)this.locks.delete(key);}}
}
export function createGarageRoute({directory,secure=process.env.NODE_ENV==='production',careerEnabled=false,store=new GarageStore(directory),careerRooms=new Map(),cookieNames=[cookieName,readyCookie],cookiePath='/'}={}){
 const files=new GarageFileStore(directory),rates=new Map(),[sessionCookie,setupCookie]=cookieNames;
 if(!cookieNames.every(n=>/^[a-zA-Z_]+$/.test(n))||!/^\/[a-zA-Z0-9_/-]*$/.test(cookiePath))throw Error('Invalid garage cookie scope');
 const route=async(req,res)=>{
  const path=new URL(req.url,'http://local').pathname;if(!path.startsWith('/api/garage'))return false;
  const reply=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value));};
  const session=(token,profile,complete=false)=>{const setupComplete=complete||cookieValue(req,setupCookie)===digest(token),suffix='; HttpOnly; SameSite=Strict; Path='+cookiePath+'; Max-Age=31536000'+(secure?'; Secure':'');const cookies=[sessionCookie+'='+token+suffix];if(setupComplete)cookies.push(setupCookie+'='+digest(token)+suffix);res.setHeader('Set-Cookie',cookies);reply(200,{profile,recoveryCode:recoveryLabel(token),setupComplete});};
  if(!directory){reply(503,{error:'Online garage storage is unavailable. Please retry shortly.'});return true;}
  if(!sameOrigin(req)||req.headers['sec-fetch-site']==='cross-site'){reply(403,{error:'Use the CRANK app or website.'});return true;}
  const ip=String(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',').at(-1).trim(),now=Date.now();if(rates.size>4096)for(const [k,v] of rates)if(now-v.at>3600000)rates.delete(k);if(rates.size>8192){reply(429,{error:'Retry shortly.'});return true;}
  let rate=rates.get(ip);if(!rate||now-rate.at>3600000){rate={at:now,created:0,requests:0,minute:now};rates.set(ip,rate);}if(now-rate.minute>60000){rate.minute=now;rate.requests=0;}if(++rate.requests>240){reply(429,{error:'Garage requests are too frequent. Retry shortly.'});req.resume();return true;}
  try{
   let token;try{token=recoveryToken(cookieValue(req,sessionCookie));}catch{token=null;}
   if(path==='/api/garage/files'||path.startsWith('/api/garage/files/')){
    if(!token||!await store.load(token)){reply(401,{error:'Connect your online garage.'});return true;}
    if(req.method==='GET'&&path==='/api/garage/files'){reply(200,{files:await files.list(token)});return true;}
    const name=path.slice('/api/garage/files/'.length);if(!legacyFileName(name)){reply(404,{error:'Unknown garage file.'});return true;}
    if(req.method==='GET'){const b=await files.get(token,name);if(!b){reply(404,{error:'File is not archived.'});return true;}res.writeHead(200,{'Content-Type':name.endsWith('.glb')?'model/gltf-binary':name.endsWith('.json')?'application/json':'image/jpeg','Cache-Control':'no-store','Content-Disposition':'attachment; filename='+name,'X-Content-Type-Options':'nosniff'});res.end(b);return true;}
    if(req.method!=='PUT'||req.headers['x-crank-garage']!=='1'){reply(405,{error:'Use the garage archive.'});req.resume();return true;}
    if(files.busy>=2){reply(503,{error:'Garage archive is busy. Retry shortly.'});req.resume();return true;}
    files.busy++;try{let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>64*1024*1024){reply(413,{error:'Garage model exceeds 64 MB.'});return true;}chunks.push(chunk);}reply(200,{files:await files.put(token,name,Buffer.concat(chunks))});}finally{files.busy--;}return true;
   }
   if(path==='/api/garage/career'||path.startsWith('/api/garage/career/')){
    if(!(typeof careerEnabled==='function'?careerEnabled(req):careerEnabled)){reply(403,{error:'Career is coming soon.'});req.resume();return true;}
    if(!token){reply(401,{error:'Connect your online garage.'});return true;}
    if(req.method==='GET'&&path==='/api/garage/career'){const result=await store.career(token,'read');reply(result.status,result.career?{career:result.career,serverTime:Date.now()}:{error:'Garage session expired.'});return true;}
    const action=path.slice('/api/garage/career/'.length);if(req.method!=='POST'||!['starter','buy-car','part','swap','gearbox','tune','repair','start','cancel','story','claim-challenge'].includes(action)||req.headers['x-crank-garage']!=='1'||!String(req.headers['content-type']).startsWith('application/json')){reply(405,{error:'Use the career starter form.'});req.resume();return true;}
    let n=0;const data=[];for await(const chunk of req){n+=chunk.length;if(n>(action==='settle'?96*1024:4096)){reply(413,{error:'Career request too large.'});return true;}data.push(chunk);}const input=JSON.parse(Buffer.concat(data).toString('utf8'));const result=action==='cancel'?await store.mutateCareer(token,c=>{if(!Number.isSafeInteger(input.revision)||input.revision!==c.revision)return {status:409,career:c};const current=c.active?.room&&!careerRooms.has(c.active.room)?{...c,active:{...c.active,room:null}}:c;return {status:200,career:careerAction(current,action,input)};}):await store.career(token,action,input);reply(result.status,result.career?{career:result.career,serverTime:Date.now()}:{error:'Garage session expired.'});return true;
   }
   if(req.method==='GET'&&path==='/api/garage'){const profile=token?await store.load(token):null;if(!profile){reply(401,{error:'Connect your online garage.'});return true;}session(token,profile);return true;}
   if(!['POST','PATCH'].includes(req.method)||!['/api/garage','/api/garage/session','/api/garage/setup'].includes(path)){reply(405,{error:'Unsupported garage request.'});return true;}
   if(!String(req.headers['content-type']).startsWith('application/json')||req.headers['x-crank-garage']!=='1'){reply(400,{error:'Use the garage save form.'});req.resume();return true;}
   let bytes=0;const chunks=[];for await(const chunk of req){bytes+=chunk.length;if(bytes>MAX_CLOUD_BYTES){reply(413,{error:'Garage save is too large.'});return true;}chunks.push(chunk);}const input=JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}');
   if(req.method==='POST'&&path==='/api/garage/setup'){const profile=token?await store.load(token):null;if(!profile){reply(401,{error:'Choose your garage first.'});return true;}session(token,profile,true);return true;}
   if(req.method==='POST'&&path==='/api/garage/session'){
    if(input.code){const other=recoveryToken(input.code),profile=await store.load(other);if(!profile){reply(404,{error:'Garage code was not found. Check it and try again.'});return true;}session(other,profile);return true;}
    const existing=token?await store.load(token):null;if(existing){session(token,existing);return true;}
    if(++rate.created>12){reply(429,{error:'Too many new garages. Use an existing garage code.'});return true;}
    const created=await store.create();session(created.token,created.profile);return true;
   }
   if(req.method==='PATCH'&&path==='/api/garage'&&token){const result=await store.patch(token,input);reply(result.status,result.profile?{profile:result.profile}:{error:'Garage session expired.'});return true;}
   reply(401,{error:'Connect your online garage.'});return true;
  }catch(e){reply(e.code==='ENOSPC'?507:400,{error:e.code==='ENOSPC'?'Online storage is full. Your changes have not been saved.':e.message||'Could not save garage.'});return true;}
 };
 route.store=store;return route;
}
