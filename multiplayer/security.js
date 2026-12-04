export function sameOrigin(req){const origin=req.headers.origin;if(!origin)return true;try{return new URL(origin).host===req.headers.host;}catch{return false;}}
export function requestGuard(){const buckets=new Map();return (req,res)=>{
 if(!req.url.startsWith('/matchmake/'))return true;
 const reject=(status,text)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify({error:text,code:status}));return false;};
 if(!sameOrigin(req))return reject(403,'Use the game website.');
 if(req.method!=='POST'&&req.method!=='OPTIONS')return reject(405,'Private rooms are not listed.');
 if(req.method==='OPTIONS')return true;
 const size=Number(req.headers['content-length']);if(!Number.isFinite(size)||size>2048)return reject(413,'Request too large.');
 // Exact-code racer rooms, the online lobby and read-only spectator matchmaking.
 if(!/^\/matchmake\/(create\/(?:friend|ranked|career)|joinOrCreate\/(online|spectator|privateWorld)|joinById\/\d{6}|reconnect\/\d{6})(\?|$)/.test(req.url))return reject(404,'Use a six-digit friend code.');
 const ip=String(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',').at(-1).trim(),now=Date.now(),kind=req.url.includes('/create/')?'create':'join',key=ip+kind;
 if(buckets.size>4096)for(const [k,v] of buckets)if(now-v.at>60000)buckets.delete(k);
 if(buckets.size>8192)return reject(429,'Try again shortly.');
 let b=buckets.get(key);if(!b||now-b.at>60000){b={at:now,n:0};buckets.set(key,b);}if(++b.n>(kind==='create'?12:60))return reject(429,'Too many attempts. Try again in a minute.');return true;
};}
