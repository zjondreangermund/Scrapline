import {createHash,timingSafeEqual} from 'node:crypto';
const expected='2acfda184269bc5d77e74caab1ece36412ecf0d9fc9fbd684171ad4018c8da81';
export function validPreviewKey(key,hash=expected){if(typeof key!=='string'||!/^[-_A-Za-z0-9]{32}$/.test(key))return false;return timingSafeEqual(createHash('sha256').update(key).digest(),Buffer.from(hash,'hex'));}
export function previewAccess(req,res,hash=expected){const url=new URL(req.url,'http://localhost'),key=url.searchParams.get('key'),cookie=String(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('crank_track_test='))?.slice('crank_track_test='.length);
 const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'};
 if(key&&validPreviewKey(key,hash)){res.writeHead(303,{...headers,Location:'/track-test/','Set-Cookie':'crank_track_test='+key+'; Path=/track-test/; HttpOnly; SameSite=Strict; Max-Age=86400'+(process.env.NODE_ENV==='production'?'; Secure':'')});res.end();return false;}
 if(!validPreviewKey(cookie,hash)){res.writeHead(404,headers);res.end('Not found');return false;}for(const [k,v] of Object.entries(headers))res.setHeader(k,v);return true;
}
