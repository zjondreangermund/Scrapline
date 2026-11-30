import {RaceAudio} from './raceAudio.js';
import {drivingAudioProfile} from './drivingAudio.js';
import {VEHICLES} from './vehicles.js';
import {newVehicle,advanceFreeRev,beginLaunch,advanceVehicle,shift} from './racePhysics.js';
const car=document.getElementById('car'),status=document.getElementById('status'),audio=new RaceAudio();
for(const p of Object.values(VEHICLES)){if(!p.audio)continue;const o=document.createElement('option');o.value=p.id;o.textContent=p.name;car.appendChild(o);}
let frame=0,generation=0;
function stop(){generation++;cancelAnimationFrame(frame);audio.stop();car.disabled=false;status.textContent='Stopped';}
document.getElementById('stop').addEventListener('click',stop);
car.addEventListener('change',stop);
document.getElementById('play').addEventListener('click',async()=>{
 stop();const version=generation,p=VEHICLES[car.value];audio.setProfile(drivingAudioProfile(p));audio.beginStaging();audio.unlock();status.textContent='Preparing audio…';
 if(!audio.ctx||audio.muted){status.textContent='Audio unavailable. Check browser sound permissions.';return;}
 await audio.loadSample();if(version!==generation)return;car.disabled=true;const v=newVehicle(p.engine.power,p.drivetrain);let age=0,last=performance.now(),remainder=0;
 const stage=((p.launch.min+p.launch.max)/2-v.tune.idle)/(v.tune.limiter-300-v.tune.idle);
 function tick(now){
  remainder+=Math.min(.25,(now-last)/1000);last=now;
  while(remainder>=1/120){const dt=1/120;age+=dt;remainder-=dt;
   if(age<2)advanceFreeRev(v,dt,stage);else{
    if(!v.started){audio.lockLaunchTone(v.rpm,stage);beginLaunch(v,'perfect',p.traction);}
    if(v.rpm>=p.shift.min&&v.gear<v.tune.gears.length-1){const q=shift(v,true,p.shift.min,p.shift.max,p.traction);if(q!=='busy'&&q!=='max')audio.gearChange(v.shiftFromRpm,v.rpm,p.factoryGearbox==='dsg');}
    advanceVehicle(v,dt,1);
   }
  }
  if(age>=20){stop();status.textContent='Drive complete';return;}
  audio.tick(v.rpm,v.started?1:stage,true,v.speed);status.textContent=(v.started?'GEAR '+v.gear:'STAGING')+' · '+Math.round(v.rpm)+' RPM · '+Math.round(v.speed*3.6)+' KM/H';frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});window.addEventListener('pagehide',stop);
