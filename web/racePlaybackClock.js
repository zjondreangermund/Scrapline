// A single playback clock for both lanes: jitter must never give one racer a
// different visual time advantage. This affects presentation only, not race ET.
export class RacePlaybackClock {
 constructor(distance){this.distance=distance;this.offsets=[];this.gaps=[];this.delay=.12;this.target=null;this.lastNow=null;this.cachedNow=null;this.latest=null;this.canPredict=false;}
 push(snapshot,now){
  const time=snapshot.serverTime??snapshot.elapsed;
  if(!Number.isFinite(time)||!Number.isFinite(now)||this.latest&&time<this.latest.time)return;
  if(this.latest&&snapshot.phase==='running'&&this.latest.phase==='running'&&!snapshot.paused&&!this.latest.paused){
   this.gaps.push(Math.max(0,now-this.latest.at));if(this.gaps.length>24)this.gaps.shift();
   const gaps=[...this.gaps].sort((a,b)=>a-b);
   const requested=Math.max(.12,Math.min(.36,gaps[Math.floor((gaps.length-1)*.95)]+.06));
   this.delay=requested>this.delay?requested:this.delay+(requested-this.delay)*.06;
  }
  this.offsets.push(now-time);if(this.offsets.length>32)this.offsets.shift();this.offset=Math.min(...this.offsets);
  this.latest={time,at:now,phase:snapshot.phase,paused:!!snapshot.paused};
  // Keep the established buffered finish view, with no predicted crossing.
  this.canPredict=snapshot.phase==='running'&&!snapshot.paused&&snapshot.players.every(p=>!p.dnf&&p.connected&&!p.restoring&&p.finish==null&&p.vehicle.distance<this.distance-45);
  if(snapshot.paused){this.target=time;this.lastNow=now;}
  this.cachedNow=null;
 }
 sample(now){
  if(!this.latest)return 0;
  if(this.cachedNow===now)return this.target;
  const dt=this.lastNow==null?0:Math.max(0,Math.min(.2,now-this.lastNow));this.lastNow=now;this.cachedNow=now;
  if(this.latest.paused)return this.target=this.latest.time;
  const desired=now-this.offset-this.delay;
  const next=this.target==null?desired:this.target+dt*Math.max(.8,Math.min(1.08,1+(desired-this.target)*3));
  const limit=this.latest.time+(this.canPredict ? .15 : 0);
  this.target=Math.max(this.target??-Infinity,Math.min(next,limit));
  return this.target;
 }
}
