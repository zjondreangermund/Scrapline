// Small, bounded client-only history. Official race time is never slowed.
export const FINISH_REPLAY_RATE=.175;
// Use the official result, not the sampled camera poses, to select the winner.
// The recorded crossing only determines when the label appears.
export function replayWinnerLabel(frame,distance,winner){
 if(!frame||!winner)return '';
 if(winner==='p'&&frame.p.distance>=distance)return 'YOU WIN';
 if(winner==='a'&&frame.a.distance>=distance)return 'OPPONENT WINS';
 if(winner==='draw'&&Math.min(frame.p.distance,frame.a.distance)>=distance)return 'DRAW';
 return '';
}
export class FinishReplay {
 constructor(distance){this.distance=distance;this.history=[];this.frames=null;this.time=0;this.captureEnd=Infinity;this.played=false;this.cursor=0;this.lastSample=-Infinity;}
 record(dt,p,a){
  if(this.frames||this.played)return;
  this.time+=Math.max(0,Math.min(.2,dt));
  if(this.time-this.lastSample<1/30)return;
  this.lastSample=this.time;
  const pose=v=>({distance:v.distance,speed:v.speed,lateral:v.lateral||0});
  this.history.push({t:this.time,p:pose(p),a:pose(a)});
  if(this.captureEnd===Infinity){
   while(this.history.length>1&&this.time-this.history[0].t>.7)this.history.shift();
   if(Math.max(p.distance,a.distance)>=this.distance)this.captureEnd=this.time+.65;
  }
  if(this.time>=this.captureEnd)this.frames=this.history.slice();
 }
 start(){
  if(this.played||!this.frames||this.frames.length<2)return false;
  this.played=true;this.cursor=this.frames[0].t;return true;
 }
 sample(dt){
  this.cursor+=Math.max(0,Math.min(.1,dt))*FINISH_REPLAY_RATE;
  const last=this.frames.at(-1);if(this.cursor>=last.t)return null;
  let i=1;while(i<this.frames.length-1&&this.frames[i].t<this.cursor)i++;
  const a=this.frames[i-1],b=this.frames[i],u=Math.max(0,Math.min(1,(this.cursor-a.t)/(b.t-a.t||1)));
  const mix=k=>Object.fromEntries(['distance','speed','lateral'].map(f=>[f,a[k][f]+(b[k][f]-a[k][f])*u]));
  return {p:mix('p'),a:mix('a')};
 }
}
