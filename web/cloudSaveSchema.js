import {allowedSaveKey} from './garageTransfer.js';
export const MAX_CLOUD_BYTES=4*1024*1024;
export function cloudSaveKey(k){return allowedSaveKey(k)||k==='scrapline-chat-emoji-use'||k==='crank-menu-music-v1'||/^crank-(?:vibration|notifications)$/.test(k);}
export function cloudChanges(value){if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid garage changes.');const entries=Object.entries(value);if(entries.length>4000)throw Error('Too many garage entries.');for(const [k,v] of entries)if(!cloudSaveKey(k)||(v!==null&&(typeof v!=='string'||v.length>256*1024)))throw Error('Invalid garage save entry.');return Object.fromEntries(entries);}
export function recoveryToken(code){const token=String(code||'').replace(/^CRANK-/i,'').replace(/[-\s]/g,'').toLowerCase();if(!/^[a-f0-9]{40}$/.test(token))throw Error('Enter your private CRANK garage code.');return token;}
export function recoveryLabel(token){return 'CRANK-'+recoveryToken(token).match(/.{8}/g).join('-').toUpperCase();}
