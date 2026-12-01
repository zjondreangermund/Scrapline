// Estimate the server's simulation clock from a round trip, in seconds. Use the
// least delayed recent probe so a burst of packets cannot move green suddenly.
export class ServerClock {
 constructor(){this.samples=[];this.offset=null;}
 observe(sent,received,serverTime){
  const rtt=(received-sent)/1000;
  if(![sent,received,serverTime].every(Number.isFinite)||rtt<0||rtt>3)return false;
  this.samples.push({rtt,offset:(sent+received)/2000-serverTime});if(this.samples.length>8)this.samples.shift();
  this.offset=this.samples.reduce((a,b)=>a.rtt<=b.rtt?a:b).offset;return true;
 }
 now(clientNow=performance.now()){return this.offset==null?null:clientNow/1000-this.offset;}
}
export function localRacePhase(snapshot,serverNow){
 if(snapshot.phase==='countdown'&&!snapshot.paused&&Number.isFinite(snapshot.greenAt)&&Number.isFinite(serverNow)&&serverNow>=snapshot.greenAt)return 'running';
 return snapshot.phase;
}
