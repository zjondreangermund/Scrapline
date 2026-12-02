
import {chatText} from './opponentChatProtocol.js';
export const COMMUNITY_LIMIT=40;
export function handleBase(raw){return typeof raw==='string'?raw.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,'_').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,24).toLowerCase():'';}
export function assignHandle(name,registered,people,id){const base=registered?handleBase(name):'';if(!base)return null;const used=new Set([...people].filter(p=>p.id!==id).map(p=>p.handle));if(!used.has(base))return base;for(let i=2;i<=128;i++){const suffix='_'+i,candidate=base.slice(0,24-suffix.length)+suffix;if(!used.has(candidate))return candidate;}return null;}
export function communityText(raw){return chatText(raw);}
export function mentionHandles(text){return [...new Set([...String(text).matchAll(/(?:^|[^\w@])@([a-zA-Z0-9_-]{1,24})(?![\w-])/g)].map(m=>m[1].toLowerCase()))].slice(0,8);}
