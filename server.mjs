import {tuneDownloadRoute} from './multiplayer/tuneDownloads.js';
import {createPrivateCustoms} from './multiplayer/privateCustomsAccess.js';
import {careerRoomClass} from './multiplayer/CareerRoom.js';
import {CAREER_PREVIEW_HASH,careerPreviewAllowed,careerPreviewPage} from './multiplayer/careerPreviewAccess.js';
import {djRoute} from './multiplayer/worldDJ.js';
import {previewAccess} from './multiplayer/trackPreviewAccess.js';
import {RankingService} from './multiplayer/rankings.js';
import {rankingRoomClasses} from './multiplayer/RankedRooms.js';
import {createGarageRoute} from './multiplayer/garageSaves.js';
import {SpectatorRoom} from './multiplayer/SpectatorRoom.js';
import {liveryRoute} from './multiplayer/liveries.js';
import {Server} from '@colyseus/core';
import {WebSocketTransport} from '@colyseus/ws-transport';
import {onlineRoomClass} from './multiplayer/OnlineRoom.js';
import {PrivateWorldRoom} from './multiplayer/PrivateWorldRoom.js';
import {FriendRoom} from './multiplayer/FriendRoom.js';
import {requestGuard,sameOrigin} from './multiplayer/security.js';
import { createReadStream, existsSync, statSync, readFileSync } from "node:fs";
import { extname, resolve, sep } from "node:path";
import {gzipSync} from "node:zlib";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));
const sdkGzip=gzipSync(readFileSync(resolve(root,"node_modules/@colyseus/sdk/dist/colyseus.js")));
const port = Number(process.env.PORT || 3000);
const types = { ".wasm":"application/wasm", ".wav":"audio/wav", ".mp3":"audio/mpeg", ".html":"text/html; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".css":"text/css; charset=utf-8", ".json":"application/json; charset=utf-8", ".glb":"model/gltf-binary", ".webmanifest":"application/manifest+json; charset=utf-8", ".svg":"image/svg+xml", ".png":"image/png", ".webp":"image/webp", ".jpg":"image/jpeg", ".ico":"image/x-icon", ".apk":"application/vnd.android.package-archive" };
async function serve(req,res,garageRoute,rankings,careerPreviewHash,privateCustoms) {
  if(tuneDownloadRoute(req,res))return;
  if(await privateCustoms(req,res))return;
  if(/^\/track-test\/[^/]+\/dj\//.test(req.url)){await djRoute(req,res);return;}
  if(req.url.startsWith('/career-test/')){if(req.method!=='GET'){res.writeHead(405);res.end();return;}careerPreviewPage(req,res,readFileSync(resolve(root,'web/index.html'),'utf8'),careerPreviewHash);return;}
  if(req.url.startsWith("/api/rankings")&&await rankings.route(req,res))return;
  if(req.url.startsWith("/api/garage")&&await garageRoute(req,res))return;
  if(req.url.startsWith("/api/liveries")&&await liveryRoute(req,res))return;
  if(req.method!=="GET"&&req.method!=="HEAD"){res.writeHead(405);res.end();return;}
  if(req.url==="/health"){res.writeHead(200,{"Content-Type":"application/json"});res.end(JSON.stringify({ok:true,multiplayer:true}));return;}
  let pathname;try{pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);}catch{res.writeHead(400);res.end();return;}
  let relative = pathname === "/" ? "web/index.html" : pathname.startsWith("/game/assets/") ? pathname.slice(1) : "web" + pathname;
  if(pathname==='/track-test'||pathname.startsWith('/track-test/')){relative=previewAccess(req,res,undefined,careerPreviewHash??CAREER_PREVIEW_HASH);if(!relative)return;}
  if(/^\/vendor\/three\/(?:build\/three\.module\.js|examples\/jsm\/[A-Za-z0-9_/-]+\.(?:js|wasm))$/.test(pathname))relative='node_modules/three/'+pathname.slice('/vendor/three/'.length);
  if(pathname==="/vendor/colyseus.js")relative="node_modules/@colyseus/sdk/dist/colyseus.js";
  let file = resolve(root, relative);
  if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403); res.end("Forbidden"); return; }
  if(file.startsWith(resolve(root,'web/track-test')+sep)&&!pathname.startsWith('/track-test/')){res.writeHead(404);res.end('Not found');return;}
  if(pathname==='/vendor/colyseus.js'&&/gzip/.test(req.headers['accept-encoding']||'')){res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Content-Encoding':'gzip','Vary':'Accept-Encoding','Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'});if(req.method==='HEAD')res.end();else res.end(sdkGzip);return;}
  const compressed=file.endsWith('.glb')&&!existsSync(file)&&existsSync(file+'.gz');
  if(compressed)file+='.gz';
  if (!existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end("Not found"); return; }
  res.writeHead(200, { ...(compressed?{"Content-Encoding":"gzip","Vary":"Accept-Encoding"}:{}), ...(pathname.endsWith(".apk")?{"Content-Disposition":"attachment; filename=CRANK.apk"}:{}), "Content-Type":compressed?"model/gltf-binary":types[extname(file).toLowerCase()] || "application/octet-stream", "Cache-Control":file.startsWith(resolve(root,"web/track-test")+sep)?"no-store":pathname.endsWith(".glb") ? "public, max-age=3600" : "no-cache", "X-Content-Type-Options":"nosniff" });
  if(req.method==='HEAD')res.end();else createReadStream(file).pipe(res);
}
export async function startServer({listenPort=port,hostname='0.0.0.0',signals=true,careerEnabled=false,careerPreviewHash,garageDirectory=process.env.CRANK_GARAGE_DIR|| (process.env.RAILWAY_VOLUME_MOUNT_PATH?resolve(process.env.RAILWAY_VOLUME_MOUNT_PATH,'garages'):(process.env.NODE_ENV==='production'?null:resolve(root,'builds/garages')))}={}){
 const rankings=new RankingService(garageDirectory);
 const {RankingFriendRoom,RankedQuickRoom}=rankingRoomClasses(rankings);
 const careerRooms=new Map(),allowed=req=>careerEnabled||careerPreviewAllowed(req,careerPreviewHash);
 const garageRoute=createGarageRoute({directory:garageDirectory,careerEnabled:allowed,careerRooms});
 const CareerRoom=careerRoomClass({store:garageRoute.store,allowed,rooms:careerRooms});
 const privateCustoms=createPrivateCustoms({directory:garageDirectory,alternateHash:careerPreviewHash??CAREER_PREVIEW_HASH});
 const route=(req,res)=>serve(req,res,garageRoute,rankings,careerPreviewHash,privateCustoms);
 const transport=new WebSocketTransport({maxPayload:2048,pingInterval:3000,pingMaxRetries:3,verifyClient:info=>sameOrigin(info.req)});
 const gameServer=new Server({transport,greet:false,gracefullyShutdown:signals,express:app=>{app.get('/',route);app.use(route);}});
 gameServer.define('privateWorld',PrivateWorldRoom);gameServer.define('career',CareerRoom);gameServer.define('friend',RankingFriendRoom);gameServer.define('ranked',RankedQuickRoom);gameServer.define('online',onlineRoomClass(rankings));gameServer.define('spectator',SpectatorRoom).filterBy(['watchId']);await gameServer.listen(listenPort,hostname);
 const http=transport.server,handlers=http.listeners('request'),guard=requestGuard();http.removeAllListeners('request');
 http.on('request',(req,res)=>{if(guard(req,res))for(const h of handlers)h(req,res);});
 return {gameServer,http,rankings,port:http.address().port};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){const server=await startServer();console.log('Scrapline + Colyseus listening on '+server.port);}
