import {parseTune} from '../web/tunePresets.js';
import {tuneFileName} from '../web/tuneExport.js';
import {catalogVehicle} from '../web/vehicleCatalog.js';
import {gearboxSelection} from '../web/vehicles.js';
// Stateless download: only the explicitly exported tune travels in this URL.
// No profile/cookie lookup or save mutation; the APK's external browser can fetch it.
export function tuneDownloadRoute(req,res){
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
