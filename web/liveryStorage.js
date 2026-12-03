import {validateLivery} from './liverySchema.js';
export class LiveryStorage{
 constructor(indexedDB=globalThis.indexedDB){this.idb=indexedDB;}
 async open(){if(!this.idb)throw Error('Device storage is unavailable. Export your design as a backup.');return new Promise((resolve,reject)=>{const r=this.idb.open('scrapline-liveries',1);r.onupgradeneeded=()=>r.result.createObjectStore('designs');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
 async load(vehicle){if(globalThis.crankCloudGarage)return globalThis.crankCloudGarage.loadLivery(vehicle);const db=await this.open();try{return await new Promise((resolve,reject)=>{const r=db.transaction('designs').objectStore('designs').get(vehicle);r.onsuccess=()=>{try{resolve(r.result?validateLivery(r.result):null);}catch(e){reject(e);}};r.onerror=()=>reject(r.error);});}finally{db.close();}}
 async save(doc){if(globalThis.crankCloudGarage)return globalThis.crankCloudGarage.saveLivery(doc);const design=validateLivery(doc),db=await this.open();try{await new Promise((resolve,reject)=>{const t=db.transaction('designs','readwrite');t.objectStore('designs').put(design,design.vehicle);t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||Error('Save was interrupted.'));});}finally{db.close();}return design;}
}
