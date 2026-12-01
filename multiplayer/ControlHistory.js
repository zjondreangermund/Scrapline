// Bounded server-owned checkpoints. Client messages contain controls/timestamps,
// never RPM, quality, positions or results. Re-simulate with the same physics.
const stateKeys=['throttle','steer','burnout','pendingShift','finish','dnf','lastInput','ack','appliedSeq'];
function capture(p){return {vehicle:{...p.vehicle,stats:structuredClone(p.vehicle.stats)},...Object.fromEntries(stateKeys.map(k=>[k,p[k]]))};}
function restore(p,state){Object.assign(p,state,{vehicle:{...state.vehicle,stats:structuredClone(state.vehicle.stats)}});}
export function clearControls(p){p.history=[];p.controls=[];p.appliedSeq=p.seq;p.lastControlAt=-Infinity;p.announced=new Set();}
export function recordControlFrame(p,time,dt,phase,elapsed){
 p.history??=[];p.controls??=[];
 const entry={time:time-dt,end:time,dt,phase,elapsed,state:capture(p)};p.history.push(entry);
 while(p.history.length>84)p.history.shift();
 const oldest=p.history[0]?.state.appliedSeq??-1;
 p.controls=p.controls.filter(c=>c.seq>oldest);return entry;
}
export function applyControl(p,c,phase){
 p.throttle=c.throttle;p.steer=c.steer??0;p.lastInput=c.receivedAt;p.appliedSeq=c.seq;
 if(c.shift&&phase==='running'&&!p.dnf&&p.finish==null)p.pendingShift=true;
}
export function replayControls(p,at,advance){
 const history=p.history||[];
 let index=-1;for(let i=0;i<history.length;i++){if(history[i].time<=at+1e-8)index=i;else break;}
 if(index<0)return false;
 restore(p,history[index].state);
 for(let i=index;i<history.length;i++){
  const frame=history[i];frame.state=capture(p);
  for(const c of p.controls)if(c.seq>(p.appliedSeq??-1)&&c.at<frame.end-1e-8)applyControl(p,c,frame.phase);
  advance(p,frame.dt,frame.elapsed,frame.phase,frame.end);
 }
 return true;
}

// Retain references to checkpoints around the finish. A later validated input
// rewrites those checkpoints, so the final replay uses settled server physics.
export function recordFinishFrame(sim,entries){
 if(!entries.length||sim.replaySealed)return;
 sim.replayHistory??=[];
 sim.replayHistory.push({time:entries[0].entry.time,entries});
 if(sim.finishCaptureEnd==null){
  while(sim.replayHistory.length>1&&sim.time-sim.replayHistory[0].time>.75)sim.replayHistory.shift();
  if(sim.players.some(p=>p.finish!=null))sim.finishCaptureEnd=sim.time+.7;
 }
 if(sim.finishCaptureEnd!=null&&sim.time>=sim.finishCaptureEnd)sim.replaySealed=true;
}
export function finishFrames(sim){
 const history=sim.replayHistory||[],keep=new Set([history.length-1]);
 for(let i=0;i<history.length;i++){
  if(i%4===0)keep.add(i);
  if(i>0)for(let lane=0;lane<history[i].entries.length;lane++)if(history[i-1].entries[lane].entry.state.vehicle.distance<sim.distance&&history[i].entries[lane].entry.state.vehicle.distance>=sim.distance){keep.add(i-1);keep.add(i);}
 }
 return history.filter((_,i)=>keep.has(i)).map(frame=>({t:frame.time,vehicles:Object.fromEntries(frame.entries.map(({id,entry})=>{const v=entry.state.vehicle;return [id,{distance:v.distance,speed:v.speed,lateral:v.lateral||0}];}))}));
}
