import {ServerClock} from './serverClock.js';
// Race inputs and bounded communication. Physics and results never come from peers.
export class FriendSession{
 constructor({Client,endpoint,storage,onSnapshot=()=>{},onEvent=()=>{},onStatus=()=>{},onClosed=()=>{},onChat=()=>{},onChatHistory=()=>{},onVoiceStatus=()=>{},onVoiceFrame=()=>{},onConnection=()=>{}}){Object.assign(this,{client:new Client(endpoint),storage,onSnapshot,onEvent,onStatus,onClosed,onChat,onChatHistory,onVoiceStatus,onVoiceFrame,onConnection});this.room=null;this.seq=0;this.dropped=false;this.latest=null;}
 async create(config){await this.bind(await this.client.create('friend',config));}
 async createCareer(config){await this.bind(await this.client.create('career',config));}
 async createRanked(config){await this.bind(await this.client.create('ranked',config));}
 async join(code,config){if(!/^\d{6}$/.test(code))throw Error('Enter the six-digit room code.');await this.bind(await this.client.joinById(code,{...config,code}));}
 async restore(){let token;try{token=this.storage?.getItem('scrapline-friend-token');}catch{}if(!token)return false;try{await this.bind(await this.client.reconnect(token));return true;}catch(error){this.clearToken();throw Error('The previous room expired. Create or join a new room.');}}
 async bind(room){this.serverClock=new ServerClock();this.lastInputAt=-Infinity;clearInterval(this.pingTimer);this.pingMs=null;this.room=room;this.seq=0;this.dropped=false;room.reconnection.minUptime=0;room.reconnection.maxDelay=2000;room.reconnection.maxRetries=20;room.reconnection.maxEnqueuedMessages=0;
  const save=()=>{try{this.storage?.setItem('scrapline-friend-token',room.reconnectionToken);}catch{}};save();
  room.onMessage('voiceStatus',m=>{if(this.room===room&&!this.dropped)this.onVoiceStatus(m);});room.onMessage('voiceFrame',m=>{if(this.room===room&&!this.dropped)this.onVoiceFrame(m);});
  room.onMessage('chat',m=>{if(this.room===room)this.onChat(m);});room.onMessage('chatHistory',messages=>{if(this.room===room&&Array.isArray(messages))this.onChatHistory(messages.slice(-40));});
  room.onMessage('snapshot',s=>{if(this.room!==room)return;this.latest=s;this.snapshotReceivedAt=performance.now();this.onSnapshot(s);});room.onMessage('event',e=>{if(this.room===room)this.onEvent(e);});room.onMessage('pong',reply=>{
   const sent=typeof reply==='number'?reply:reply?.sent;if(this.room!==room||sent!==this.pingSent)return;
   const now=performance.now(),ms=now-sent;if(ms>=0&&ms<10000)this.pingMs=ms;
   if(reply&&typeof reply==='object'&&this.serverClock.observe(sent,now,reply.serverTime))room.send('clockAck',reply.token);
  });
  const ping=()=>{if(this.room===room&&!this.dropped){this.pingSent=performance.now();room.send('ping',{version:2,sent:this.pingSent});}};this.pingTimer=setInterval(ping,2000);this.pingTimer.unref?.();ping();
  room.onDrop(()=>{this.dropped=true;this.onConnection(false,{reconnecting:true});this.onStatus('Connection lost — reconnecting for up to 30 seconds…');});
  room.onReconnect(()=>{this.serverClock=new ServerClock();this.lastInputAt=-Infinity;this.dropped=false;ping();this.seq=0;save();this.onStatus('Connected. Restoring race…');room.send('sync');room.send('chatSync');room.send('voiceSync');this.onConnection(true);});
  room.onLeave(()=>{if(this.room===room){this.room=null;this.onConnection(false);clearInterval(this.pingTimer);this.pingMs=null;this.dropped=true;this.clearToken();this.onStatus('Room closed. Return to the garage to race again.');this.onClosed();}});
  room.onError(()=>this.onStatus('Connection error. Trying to restore the room…'));
  room.send('sync');room.send('chatSync');room.send('voiceSync');this.onConnection(true);this.onStatus('Connected. Share your room code.');
 }
 input(throttle,shift=false,steer=0,burnout=false){if(!this.room||this.dropped)return;const seq=++this.seq,at=this.inputTime(),timing=at!=null&&['countdown','running'].includes(this.latest?.phase)?{at:Math.max(this.lastInputAt,at),race:this.latest.race}:{};if(timing.at!=null)this.lastInputAt=timing.at;this.lastSentAt=timing.at;this.room.send('input',{...timing,seq,throttle:Math.max(0,Math.min(1,throttle||0)),shift:!!shift,burnout:!!burnout,steer:Math.max(-1,Math.min(1,steer||0))});return seq;}
 inputTime(now=performance.now()){const estimate=this.serverClock?.now(now);if(estimate==null)return null;const snapshot=this.latest;if(!Number.isFinite(snapshot?.serverTime)||!Number.isFinite(this.snapshotReceivedAt))return estimate;const elapsed=Math.max(0,Math.min(.05,(now-this.snapshotReceivedAt)/1000)),transit=Math.max(0,Math.min(.375,(this.pingMs||0)/2000));return Math.max(snapshot.serverTime,Math.min(estimate,snapshot.serverTime+elapsed+transit));}
 serverNow(){return this.serverClock?.now()??null;}
 chat(text){if(!this.room||this.dropped)return false;this.room.send('chat',{text});return true;}
 voice(enabled,token){if(!this.room||this.dropped)return false;this.room.send('voiceToggle',{enabled:!!enabled,token});return true;}
 voiceFrame(data){if(!this.room||this.dropped)return false;const t=this.room.connection?.transport,ws=t?.ws||t?.socket;if(Number(ws?.bufferedAmount||0)>4096)return false;this.room.send('voiceFrame',data);return true;}
 ready(){if(this.room&&!this.dropped)this.room.send('ready');}
 resume(){if(this.room&&!this.dropped)this.room.send('resume');}
 clearToken(){try{this.storage?.removeItem('scrapline-friend-token');}catch{}}
 async leave(){this.onConnection(false);clearInterval(this.pingTimer);this.pingMs=null;const room=this.room;this.room=null;this.dropped=false;this.latest=null;this.clearToken();if(room)await room.leave();}
}
