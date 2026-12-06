import {CloudGarageClient,garageRequest as request} from '/cloudGarage.js';
export {CloudGarageClient};
export function previewBase(){const m=location.pathname.match(/^\/track-test\/[-_A-Za-z0-9]{32}\//);if(!m)throw Error('Open your private preview link.');return m[0];}
export function garageRequest(path,options){if(!/^\/api\/garage(?:\/(?:session|setup))?$/.test(path))throw Error('This action is unavailable in the private garage.');return request(previewBase()+'garage-api'+path.slice('/api/garage'.length),options);}
export async function initializeCloudGarage(win=window,doc=document){
 let result=await garageRequest('/api/garage',{allowMissing:true});if(!result)result=await garageRequest('/api/garage/session',{method:'POST',body:{}});
 const status=text=>{const el=doc.getElementById('cloud-garage-status');if(el)el.textContent='PRIVATE PREVIEW · '+text;};
 const client=new CloudGarageClient({profile:result.profile,recoveryCode:result.recoveryCode,request:garageRequest,status});
 // No migration from public local storage, artwork, or a public cloud profile.
 Object.defineProperty(win,'localStorage',{configurable:true,value:client});win.crankCloudGarage=client;
 win.addEventListener('pagehide',()=>client.pagehide());doc.addEventListener('visibilitychange',()=>{if(doc.hidden)client.flush().catch(()=>{});});
 status('Separate development garage');return client;
}
