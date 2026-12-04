// All audio bytes remain in this origin's local IndexedDB. Preferences are small
// and synchronous so the last position can also be saved on pagehide.
export const MUSIC_PREFS='crank-phone-music-v1';
export const trackKey=f=>JSON.stringify([f.name,f.size,f.lastModified]);
export function musicPrefs(raw={}){return {track:typeof raw?.track==='string'?raw.track:'',position:Number.isFinite(raw?.position)?Math.max(0,raw.position):0,volume:Number.isFinite(raw?.volume)?Math.max(0,Math.min(1,raw.volume)):.35,shuffle:raw?.shuffle===true,repeat:['all','one','off'].includes(raw?.repeat)?raw.repeat:'all'};}
export function readMusicPrefs(storage){try{return musicPrefs(JSON.parse((storage??globalThis.localStorage).getItem(MUSIC_PREFS)));}catch{return musicPrefs();}}
export function saveMusicPrefs(prefs,storage){try{(storage??globalThis.localStorage).setItem(MUSIC_PREFS,JSON.stringify(musicPrefs(prefs)));return true;}catch{return false;}}
export function nextMusicIndex(index,count,{shuffle=false,repeat='all',ended=false,random=Math.random}={}){
 if(!count)return -1;if(ended&&repeat==='one')return index;
 if(shuffle&&count>1){const offset=1+Math.min(count-2,Math.floor(random()*(count-1)));return (index+offset)%count;}
 if(ended&&repeat==='off'&&index>=count-1)return -1;
 return (index+1)%count;
}
export function createMusicStore(factory=globalThis.indexedDB){
 let dbPromise;
 function open(){if(!factory)return Promise.reject(Error('Device storage unavailable'));if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const r=factory.open('crank-phone-music',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('playlist'))r.result.createObjectStore('playlist');};r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>{db.close();dbPromise=null;};resolve(db);};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Playlist storage is blocked'));}).catch(e=>{dbPromise=null;throw e;});return dbPromise;}
 async function transact(mode,operation){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('playlist',mode),r=operation(tx.objectStore('playlist'));tx.oncomplete=()=>resolve(r.result);tx.onabort=tx.onerror=()=>reject(tx.error||r.error||Error('Playlist storage failed'));});}
 return {async load(){const records=await transact('readonly',s=>s.get('tracks'));return (Array.isArray(records)?records:[]).filter(r=>r?.blob instanceof Blob&&typeof r.name==='string').map(r=>new File([r.blob],r.name,{type:r.type||r.blob.type,lastModified:r.lastModified}));},async save(files){const records=files.map(f=>({name:f.name,type:f.type,lastModified:f.lastModified,blob:f.slice(0,f.size,f.type)}));await transact('readwrite',s=>s.put(records,'tracks'));},async clear(){await transact('readwrite',s=>s.delete('tracks'));},async close(){if(dbPromise){try{(await dbPromise).close();}finally{dbPromise=null;}}}};
}
