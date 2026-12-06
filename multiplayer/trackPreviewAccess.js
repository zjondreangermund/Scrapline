import {createHash,timingSafeEqual} from 'node:crypto';
const expected='2acfda184269bc5d77e74caab1ece36412ecf0d9fc9fbd684171ad4018c8da81';
export function validPreviewKey(key,hash=expected){if(typeof hash!=='string'||!/^[a-f0-9]{64}$/i.test(hash)||typeof key!=='string'||!/^[-_A-Za-z0-9]{32}$/.test(key))return false;return timingSafeEqual(createHash('sha256').update(key).digest(),Buffer.from(hash,'hex'));}
export const allowedPreviewKey=(key,hash=expected,alternateHash)=>!!process.env.CRANK_WORLD_PREVIEW_HASH&&validPreviewKey(key,process.env.CRANK_WORLD_PREVIEW_HASH)||validPreviewKey(key,hash)||!!alternateHash&&validPreviewKey(key,alternateHash)||validPreviewKey(key,'3511617db9c695f7814969dafe8f94ff040ffad94b0100e30410fb6282ac6d4d');
// The capability is carried in the URL path, not a cookie. Works in in-app browsers
// that discard cookies on the initial cross-site navigation.
export function previewAccess(req,res,hash=expected,alternateHash){const url=new URL(req.url,'http://localhost'),key=url.searchParams.get('key'),headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'};
 const allowed=key=>allowedPreviewKey(key,hash,alternateHash);
 const deny=()=>{res.writeHead(404,headers);res.end('Not found');return null;};
 if(/^\/track-test\/?$/.test(url.pathname)&&allowed(key)){res.writeHead(303,{...headers,Location:'/track-test/'+key+'/'});res.end();return null;}
 const match=url.pathname.match(/^\/track-test\/([-_A-Za-z0-9]{32})\/(index\.html|preview\.js|scene\.js|world\.html|world-online\.js|world-camera\.js|world-scenery\.js|world-preparation\.js|world-customize\.js|world-smoke\.js|world-bike-mix\.js|world-audio\.js|world-festival\.js|world-landscape\.js|world-offroad\.js|world-bikes\.js|world-bike-catalog\.js|world-bike-engine\.js|world-vehicles\.js|world-private-catalog\.js|world-private-cars\.js|motorshow\.html|motorshow\.js|motorshowCatalog\.js|motorcycles\/(?:2015_yamaha_yzf-r6|suzuki_gsxr_750|suzuki_hayabusa|yamaha_banshee_350|yamaha_yzf-r1_race|yamaha_yzf-r6_race|bmw_i8|bmw_s1000_rr|kawasaki_ninja_zx-6r|2008_kawasaki_ninja_zx-10r-em|kawasaki_ninja_h2_free)\.glb|motorcycles\/(?:r6-idle|r6-start|hayabusa-idle|hayabusa-start|banshee-two-stroke-preview|gsxr-layout-preview|r1-crossplane-preview|s1000rr-layout-preview|zx10r-layout-preview|h2-supercharged-preview|i8-layout-preview|zx6r-idle|zx6r-start|zx6r-mid|zx6r-load|hayabusa-mid|hayabusa-load|r6-low|r6-mid|r6-load|s1000-idle|s1000-mid|s1000-load|(?:gsxr|r1|banshee|zx10r|h2)-range-(?:idle|low|mid|load))\.wav|motorcycles\/(?:hayabusa-recording|yamaha-r6-recording)\.mp3)?$/);
 if(!match||!allowed(match[1]))return deny();
 for(const [k,v] of Object.entries(headers))res.setHeader(k,v);
 return 'web/track-test/'+(match[2]||'index.html');
}
