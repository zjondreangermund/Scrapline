export const CHAT_EMOJIS=Object.freeze(['👍','😂','🔥','🏁','😎','👏','🤝','💪','😅','😮','😢','😈','❤️','🚗','💨','🔧']);
export const QUICK_EMOJIS=Object.freeze(CHAT_EMOJIS.slice(0,4));
export function chatText(raw){if(typeof raw!=='string'||raw.length>480)return null;const text=raw.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim();return text&&[...text].length<=120?text:null;}
export function quickEmojis(raw){const counts=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};return [...CHAT_EMOJIS].sort((a,b)=>(Number.isFinite(counts[b])?counts[b]:0)-(Number.isFinite(counts[a])?counts[a]:0)||CHAT_EMOJIS.indexOf(a)-CHAT_EMOJIS.indexOf(b)).slice(0,4);}
