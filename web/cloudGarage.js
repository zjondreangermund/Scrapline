import {resolveGarageSetup} from './garageOnboarding.js';
import {readSavedModel} from './garageTransfer.js';
import {cloudSaveKey,cloudChanges,recoveryToken} from './cloudSaveSchema.js';
import {validateLivery} from './liverySchema.js';
export class CloudGarageClient{
 constructor({profile,recoveryCode,request,status=()=>{}}){this.profile=profile;this.recoveryCode=recoveryCode;this.request=request;this.status=status;this.values=new Map(Object.entries(profile.saves));this.pending=new Map();this.art=new Map();this.delay=1000;this.firstDirty=0;}
 get length(){return this.values.size;}
 key(i){return [...this.values.keys()][i]??null;}
 getItem(k){return this.values.get(String(k))??null;}
 setItem(k,v){k=String(k);v=String(v);if(this.values.get(k)===v)return;if(cloudSaveKey(k))cloudChanges({[k]:v});this.values.set(k,v);if(cloudSaveKey(k)){if(!this.inflight&&this.profile.saves[k]===v)this.pending.delete(k);else this.pending.set(k,v);this.schedule();}}
 removeItem(k){k=String(k);if(!this.values.has(k))return;this.values.delete(k);if(cloudSaveKey(k)){if(!this.inflight&&!(k in this.profile.saves))this.pending.delete(k);else this.pending.set(k,null);this.schedule();}}
 clear(){for(const k of [...this.values.keys()])this.removeItem(k);}
 schedule(){clearTimeout(this.timer);if(!this.pending.size&&!this.art.size){this.firstDirty=0;this.status('Saved online');return;}const now=Date.now();this.firstDirty||=now;this.status('Autosave pending…');this.timer=setTimeout(()=>this.flush().catch(()=>{}),Math.min(2000,Math.max(0,10000-(now-this.firstDirty))));}
 merge(profile){this.profile=profile;this.values=new Map(Object.entries(profile.saves));for(const [k,v] of this.pending){if(v===null)this.values.delete(k);else this.values.set(k,v);}}
 async flush(){clearTimeout(this.timer);if(this.inflight)return this.inflight;
  this.inflight=(async()=>{let conflicts=0;while(this.pending.size||this.art.size){const changes=Object.fromEntries(this.pending),liveries=Object.fromEntries(this.art);this.status('Saving online…');try{const result=await this.request('/api/garage',{method:'PATCH',body:{revision:this.profile.revision,changes,liveries}});if(result.conflict){this.merge(result.profile);if(++conflicts>5)throw Error('Garage is active on another device. Retry shortly.');continue;}for(const [k,v] of Object.entries(changes))if(this.pending.get(k)===v)this.pending.delete(k);for(const [k,v] of Object.entries(liveries))if(this.art.get(k)===v)this.art.delete(k);this.merge(result.profile);this.delay=1000;}catch(e){this.status('Not saved yet — '+e.message,true);clearTimeout(this.timer);this.timer=setTimeout(()=>this.flush().catch(()=>{}),this.delay);this.delay=Math.min(30000,this.delay*2);throw e;}}
   this.firstDirty=0;this.status('Saved online');return this.profile;
  })();try{return await this.inflight;}finally{this.inflight=null;}
 }
 async loadLivery(vehicle){const value=this.art.has(vehicle)?this.art.get(vehicle):this.profile.liveries[vehicle];return value?validateLivery(value):null;}
 async saveLivery(value){const design=validateLivery(value),current=this.art.has(design.vehicle)?this.art.get(design.vehicle):this.profile.liveries[design.vehicle];if(JSON.stringify(current)===JSON.stringify(design))return design;this.art.set(design.vehicle,design);this.status('Saving artwork online…');await this.flush();return design;}
 pagehide(){if(!this.pending.size||this.inflight)return;const body={revision:this.profile.revision,changes:Object.fromEntries(this.pending)};if(JSON.stringify(body).length<50000)this.request('/api/garage',{method:'PATCH',body,keepalive:true}).catch(()=>{});}
}
export async function garageRequest(path,{method='GET',body,keepalive=false,allowMissing=false}={}){const response=await fetch(path,{method,credentials:'same-origin',cache:'no-store',keepalive,signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(20000):undefined,headers:body?{'Content-Type':'application/json','X-CRANK-Garage':'1'}:{},body:body?JSON.stringify(body):undefined});let result;try{result=await response.json();}catch{throw Error('Server did not respond. Retry shortly.');}if(allowMissing&&response.status===401)return null;if(response.status===409)return {...result,conflict:true};if(!response.ok)throw Error(result.error||'Online garage is unavailable.');return result;}
async function oldLivery(idb){if(!idb)return null;return new Promise((resolve,reject)=>{const q=idb.open('scrapline-liveries',1);q.onupgradeneeded=()=>q.result.createObjectStore('designs');q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,r=db.transaction('designs').objectStore('designs').get('golf-mk1');r.onsuccess=()=>{db.close();try{resolve(r.result?validateLivery(r.result):null);}catch(e){reject(e);}};r.onerror=()=>{db.close();reject(r.error);};};});}
async function removeLegacyFile(win,name){
 const dbName=name==='volkswagen.glb'?'scrapline-car':'scrapline-workshop-assets';
 await new Promise((resolve,reject)=>{const q=win.indexedDB.open(dbName,1);q.onupgradeneeded=()=>q.result.createObjectStore('files');q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,t=db.transaction('files','readwrite');t.objectStore('files').delete(name);t.oncomplete=()=>{db.close();resolve();};t.onerror=()=>{db.close();reject(t.error);};};});
}
async function removeLegacyLivery(win){await new Promise((resolve,reject)=>{const q=win.indexedDB.open('scrapline-liveries',1);q.onupgradeneeded=()=>q.result.createObjectStore('designs');q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,t=db.transaction('designs','readwrite');t.objectStore('designs').delete('golf-mk1');t.oncomplete=()=>{db.close();resolve();};t.onerror=()=>{db.close();reject(t.error);};};});}
async function migrateLegacyFiles(win,status,snapshot){
 const archived=await garageRequest('/api/garage/files');
 const hashBytes=async bytes=>[...new Uint8Array(await win.crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');
 if(Object.keys(snapshot.saves).length||snapshot.livery){const blob=new Blob([JSON.stringify(snapshot)],{type:'application/json'}),hash=await hashBytes(await blob.arrayBuffer()),name='save-'+hash+'.json';if(!archived.files[name]){status('Preparing your garage…');const response=await fetch('/api/garage/files/'+name,{method:'PUT',credentials:'same-origin',headers:{'Content-Type':'application/octet-stream','X-CRANK-Garage':'1'},body:blob});const result=await response.json();if(!response.ok)throw Error(result.error||'Could not archive the original save.');Object.assign(archived.files,result.files);}}

 for(const name of ['volkswagen.glb','racer_bikecar.glb','engine-tfsi.glb','engine-2jz.glb','engine-reference.glb','mural-1.jpg','mural-2.jpg','mural-3.jpg']){
  const blob=await readSavedModel(name,win.indexedDB);if(!blob)continue;
  const bytes=await blob.arrayBuffer(),hash=await hashBytes(bytes);
  if(archived.files[name]?.sha256!==hash){status('Preparing your garage…');const response=await fetch('/api/garage/files/'+name,{method:'PUT',credentials:'same-origin',headers:{'Content-Type':'application/octet-stream','X-CRANK-Garage':'1'},body:blob});const result=await response.json();if(!response.ok)throw Error(result.error||'Could not archive '+name);Object.assign(archived.files,result.files);}
  await removeLegacyFile(win,name);
 }
 return archived.files;
}
export async function initializeCloudGarage(win=window,doc=document,{resolveSession=resolveGarageSetup}={}){
 const legacy=win.localStorage,statusNode=doc.getElementById('cloud-garage-status');
 const status=(text,error=false)=>{statusNode.textContent=text;statusNode.hidden=!error;statusNode.classList.toggle('cloud-error',error);const detail=doc.getElementById('cloud-garage-detail-status');if(detail)detail.textContent=text;if(!doc.getElementById('cloud-startup').hidden)doc.getElementById('cloud-startup-message').textContent=text;};
 const session=await resolveSession({win,doc,request:garageRequest});
 const client=new CloudGarageClient({...session,request:garageRequest,status});
 // Migrate old settings once, merging only entries that are not already online.
 const originalSaves={};for(let i=0;i<legacy.length;i++){const k=legacy.key(i);if(cloudSaveKey(k))originalSaves[k]=legacy.getItem(k);}
 const originalArt=await oldLivery(win.indexedDB);
 const migrated=[];for(let i=0;i<legacy.length;i++){const k=legacy.key(i);if(!cloudSaveKey(k)||k==='scrapline-model-choice')continue;const value=legacy.getItem(k);if(!(k in session.profile.saves))client.setItem(k,value);migrated.push(k);}
 if(!session.profile.liveries['golf-mk1']&&originalArt)client.art.set('golf-mk1',originalArt);
 await client.flush();
 await migrateLegacyFiles(win,status,{version:1,saves:originalSaves,livery:originalArt});
 if(client.profile.liveries['golf-mk1'])await removeLegacyLivery(win);
 legacy.removeItem('scrapline-model-choice');legacy.removeItem('crank-native-restore-offered-v1');
 // Remove redundant old preferences only after the server confirms the save.
 for(const k of migrated)legacy.removeItem(k);
 // Device-only preferences must survive cloud profile replacement without syncing to other phones.
 Object.defineProperty(win,'crankDeviceStorage',{configurable:true,value:legacy});
 Object.defineProperty(win,'localStorage',{configurable:true,value:client});win.crankCloudGarage=client;
 win.addEventListener('pagehide',()=>client.pagehide());
 win.addEventListener('beforeunload',e=>{if(client.pending.size||client.art.size){e.preventDefault();e.returnValue='';}});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)client.flush().catch(()=>{});});
 bindCloudGarage(client,doc,status);
 return client;
}
export function bindCloudGarage(client,doc,status){
 const panel=doc.getElementById('cloud-garage-panel'),button=doc.getElementById('cloud-garage-open');
 button.hidden=true;
 const show=()=>{panel.hidden=false;doc.getElementById('cloud-garage-code').textContent=client.recoveryCode;};
 button.addEventListener('click',show);for(const id of ['app-cloud-garage','settings-cloud-garage'])doc.getElementById(id)?.addEventListener('click',show);
 doc.getElementById('cloud-garage-close').addEventListener('click',()=>{panel.hidden=true;});
 doc.getElementById('cloud-garage-save').addEventListener('click',()=>client.flush().catch(()=>{}));
 doc.getElementById('cloud-garage-copy').addEventListener('click',async()=>{try{await doc.defaultView.navigator.clipboard.writeText(client.recoveryCode);doc.getElementById('cloud-garage-message').textContent='Code copied. Keep it private; it opens your garage.';}catch{doc.getElementById('cloud-garage-message').textContent='Select and copy the code above.';}});
 doc.getElementById('cloud-garage-connect').addEventListener('click',async()=>{const action=doc.getElementById('cloud-garage-connect'),message=doc.getElementById('cloud-garage-message');action.disabled=true;try{const code=doc.getElementById('cloud-garage-restore').value;recoveryToken(code);await client.flush();await garageRequest('/api/garage/session',{method:'POST',body:{code}});await garageRequest('/api/garage/setup',{method:'POST',body:{}});doc.defaultView.location.reload();}catch(e){message.textContent=e.message;action.disabled=false;}});
 status('Saved online');
}
