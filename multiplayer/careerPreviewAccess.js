import {validPreviewKey} from './trackPreviewAccess.js';
export const CAREER_PREVIEW_HASH='2be20db7aaaed5740f70231ab158c103e6601f935e6bf5b2bccfc44a0631050a';
export function careerPreviewAllowed(req,hash=CAREER_PREVIEW_HASH){const key=(req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith('crank_career_preview='))?.slice(21);return validPreviewKey(key,hash);}
export function careerPreviewPage(req,res,html,hash=CAREER_PREVIEW_HASH){
 const path=new URL(req.url,'http://localhost').pathname,match=path.match(/^\/career-test\/([-_A-Za-z0-9]{32})\/$/);
 const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'};
 if(!match||!validPreviewKey(match[1],hash)){res.writeHead(404,headers);res.end('Not found');return;}
 const secure=process.env.NODE_ENV==='production'?'; Secure':'';
 const page=html.replace('<head>','<head><base href="/"><meta name="crank-career-preview" content="1">');
 res.writeHead(200,{...headers,'Content-Type':'text/html; charset=utf-8','Set-Cookie':'crank_career_preview='+match[1]+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400'+secure});
 res.end(page);
}
