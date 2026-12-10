import {ENGINE_PARTS,INTERNAL_PART_KEYS,engineSwap} from '../web/engineUpgrades.js';
import {parseTune} from '../web/tunePresets.js';
import {tuneFileName} from '../web/tuneExport.js';
import {catalogVehicle} from '../web/vehicleCatalog.js';
import {gearboxSelection} from '../web/vehicles.js';
// Stateless download: only the explicitly exported tune travels in this URL.
// No profile/cookie lookup or save mutation; the APK's external browser can fetch it.
export function tuneDownloadRoute(req,res){
 if(req.url.startsWith('/downloads/engine-presets/'))return enginePresetDownloadRoute(req,res);
 if(!req.url.startsWith('/downloads/tunes/'))return false;
 const fail=(code,message)=>{res.writeHead(code,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?'':message);return true;};
 if(!['GET','HEAD'].includes(req.method)){req.resume();return fail(405,'Use the tune download link.');}
 if(req.url.length>8192)return fail(414,'Tune download link is too large.');
 try{
  const url=new URL(req.url,'http://local'),match=/^\/downloads\/tunes\/([A-Za-z0-9_-]{1,48}\.crank-tune\.json)$/.exec(url.pathname),raw=url.searchParams.get('tune');
  if(!match||!raw||raw.length>4096||[...url.searchParams.keys()].length!==1)return fail(400,'Invalid tune download link.');
  const input=JSON.parse(raw);if(!catalogVehicle(input?.car)||gearboxSelection(input?.gearbox)!==input?.gearbox)return fail(400,'Unknown car or gearbox.');
  const tune=parseTune(input,input.car,input.gearbox),filename=tuneFileName(tune.name);if(filename!==match[1])return fail(400,'Tune filename does not match.');
  const body=Buffer.from(JSON.stringify(tune,null,2)+'\n');res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Content-Disposition':'attachment; filename="'+filename+'"','Content-Length':body.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});res.end(req.method==='HEAD'?undefined:body);return true;
 }catch{return fail(400,'Invalid CRANK tune file.');}
}

export function enginePresetDownloadRoute(req,res){
 const fail=(code,msg)=>{res.writeHead(code,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:msg);return true;};
 if(!['GET','HEAD'].includes(req.method)){req.resume();return fail(405,'Use the engine preset download link.');}
 if(req.url.length>8192)return fail(414,'Preset download link is too large.');
 try{
  const url=new URL(req.url,'http://local'),match=/^\/downloads\/engine-presets\/([A-Za-z0-9_-]{1,80}\.engine\.json)$/.exec(url.pathname),raw=url.searchParams.get('preset');
  if(!match||!raw||raw.length>4096||[...url.searchParams.keys()].length!==1)return fail(400,'Invalid preset download link.');
  const p=JSON.parse(raw);
  if(p?.version!==1||typeof p.name!=='string'||!p.name.trim()||p.name.length>80||!catalogVehicle(p.car)||!['internals','intake','complete'].includes(p.kind)||(p.engine!=='stock'&&!engineSwap(p.car,{swap:p.engine})))return fail(400,'Invalid engine preset.');
  const keys=p.kind==='intake'?['intake']:p.kind==='internals'?['internals',...INTERNAL_PART_KEYS]:Object.keys(ENGINE_PARTS);
  if(!keys.every(k=>ENGINE_PARTS[k].options.some(o=>o[0]===p.parts?.[k])))return fail(400,'Invalid engine parts.');
  const filename=p.name.replace(/[^a-z0-9_-]/gi,'_')+'.engine.json';
  if(filename!==match[1])return fail(400,'Preset filename does not match.');
  const safe={version:1,car:p.car,engine:p.engine,kind:p.kind,name:p.name,parts:Object.fromEntries(keys.map(k=>[k,p.parts[k]]))};
  const body=Buffer.from(JSON.stringify(safe,null,2)+'\n');
  res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Content-Disposition':'attachment; filename="'+filename+'"','Content-Length':body.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
  res.end(req.method==='HEAD'?undefined:body);return true;
 }catch{return fail(400,'Invalid engine preset file.');}
}
