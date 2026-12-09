import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {allowedPreviewKey} from './trackPreviewAccess.js';
import {createGarageRoute} from './garageSaves.js';
const root=resolve(fileURLToPath(new URL('../',import.meta.url)));
const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'};
export function createPrivateCustoms({directory,alternateHash}={}){
 const garage=createGarageRoute({directory:directory?resolve(directory,'private-customs'):null,cookieNames:['crank_private_garage','crank_private_garage_ready'],cookiePath:'/track-test/'});
 return async(req,res)=>{
  let url;try{url=new URL(req.url,'http://local');}catch{return false;}const match=url.pathname.match(/^\/track-test\/([^/]+)\/(garage(?:\/.*)?|garage-api(?:\/.*)?)$/);if(!match)return false;
  for(const [k,v] of Object.entries(headers))res.setHeader(k,v);
  const deny=()=>{res.writeHead(404,headers);res.end('Not found');return true;};
  if(!allowedPreviewKey(match[1],undefined,alternateHash))return deny();
  const prefix='/track-test/'+match[1]+'/',path=match[2];
  if(path.startsWith('garage-api')){
   if(!/^garage-api(?:\/(?:session|setup))?$/.test(path))return deny();
   const original=req.url;req.url='/api/garage'+path.slice('garage-api'.length)+url.search;
   try{await garage(req,res);}finally{req.url=original;}return true;
  }
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,headers);res.end();return true;}
  if(path==='garage'){res.writeHead(303,{...headers,Location:prefix+'garage/'+url.search});res.end();return true;}
  const file=path.slice('garage/'.length);
  if(!file||file==='index.html'){
   const html=readFileSync(resolve(root,'web/index.html'),'utf8').replace(/<link rel="manifest"[^>]*>/,'').replace('<head>','<head><base href="'+prefix+'garage/"><meta name="crank-private-customs" content="1"><link rel="stylesheet" href="'+prefix+'garage/workshopLayout.css">').replace('<body>','<body class="private-workshop-layout">');
   res.writeHead(200,{...headers,'Content-Type':'text/html; charset=utf-8'});res.end(req.method==='HEAD'?undefined:html);return true;
  }
  if(/^engine-assets\/(?:bmw-s54|bmw-s65|honda-b16a2|honda-b16b|honda-b18c|honda-k20|honda-k20c1|honda-f20c|vw-20t|vw-32vr6|toyota-2jz|nissan-rb26|nissan-vr38|audi-25t|mazda-13b|chevrolet-v8)\.glb$/.test(file)){
   const target=resolve(root,'web/track-test/customs',file+'.gz');if(!existsSync(target))return deny();
   const bytes=readFileSync(target);res.writeHead(200,{...headers,'Content-Type':'model/gltf-binary','Content-Encoding':'gzip','Content-Length':bytes.length,...(url.searchParams.has('download')?{'Content-Disposition':'attachment; filename="'+file.split('/').at(-1)+'"'}:{})});res.end(req.method==='HEAD'?undefined:bytes);return true;
  }
  if(['engine-models.html','swap-sound-check.html'].includes(file)){
   res.writeHead(200,{...headers,'Content-Type':'text/html; charset=utf-8'});res.end(req.method==='HEAD'?undefined:readFileSync(resolve(root,'web/track-test/customs',file)));return true;
  }
  // Only same-directory code/styles are aliases. No directory traversal or
  // arbitrary filesystem fallback, and the override tree has no public route.
  if(!/^[A-Za-z0-9_-]+\.(?:js|css|webmanifest)$/.test(file))return deny();
  const privateFile=resolve(root,'web/track-test/customs',file),publicFile=resolve(root,'web',file),target=existsSync(privateFile)?privateFile:publicFile;
  if(!existsSync(target))return deny();
  const type=file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'application/manifest+json';
  res.writeHead(200,{...headers,'Content-Type':type});res.end(req.method==='HEAD'?undefined:readFileSync(target));return true;
 };
}
