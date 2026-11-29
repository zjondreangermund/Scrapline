import {RaceAudio} from './raceAudio.js';
import {VEHICLE_CATALOG} from './vehicleCatalog.js';
import {vehicleProfile} from './vehicles.js';
const $=id=>document.getElementById(id),audio=new RaceAudio();
let profile=vehicleProfile(),rpm=850,target=850,gear=1,running=false,holding=false,previous=performance.now(),selection=0;
for(const car of VEHICLE_CATALOG){const option=document.createElement('option');option.value=car.id;option.textContent=car.title;$('car').append(option);}
function showProfile(){const c=profile.audio.synthesis;$('layout').textContent=`${c.cylinders} CYLINDERS · ${c.turbo?'TURBO':'NATURALLY ASPIRATED'}`;$('target').max=profile.tach.redline;$('target').value=850;$('gear').textContent=gear;}
function stop(){running=false;holding=false;target=rpm=850;audio.stop();$('start').textContent='START SOUND';$('rev').disabled=$('shift').disabled=true;$('status').textContent='Sound stopped.';}
$('car').addEventListener('change',async()=>{const version=++selection;audio.stop();profile=vehicleProfile($('car').value);target=rpm=850;gear=1;showProfile();audio.setProfile(profile.audio);if(running){$('status').textContent='Preparing engine…';await audio.loadSample();if(version===selection)$('status').textContent=audio.synthNode?'Engine ready. Hold to rev.':'Compatibility sound active on this browser.';}});
$('start').addEventListener('click',async()=>{if(running){stop();return;}const version=++selection;$('start').disabled=true;$('status').textContent='Preparing engine…';try{audio.setProfile(profile.audio);audio.unlock();await audio.loadSample();if(version!==selection)return;running=!!audio.ctx&&!audio.muted;$('start').textContent=running?'STOP SOUND':'START SOUND';$('rev').disabled=$('shift').disabled=!running;$('status').textContent=!running?'Audio unavailable. Try your phone browser.':audio.synthNode?'Engine ready. Hold to rev.':'Compatibility sound active on this browser.';}catch(error){$('status').textContent='Could not start audio. Reload and try again.';}finally{$('start').disabled=false;}});
$('rev').addEventListener('pointerdown',e=>{e.preventDefault();holding=true;$('rev').setPointerCapture(e.pointerId);});
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('rev').addEventListener(event,()=>{holding=false;target=850;$('target').value=850;});
$('rev').addEventListener('contextmenu',e=>e.preventDefault());
$('rev').addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();holding=true;}});$('rev').addEventListener('keyup',()=>{holding=false;target=850;});
$('shift').addEventListener('click',()=>{const next=Math.max(850,rpm*.65);audio.gearChange(rpm,next,profile.factoryGearbox==='dsg');rpm=next;gear=gear%(profile.drivetrain?.gears.length-1||5)+1;$('gear').textContent=gear;});
$('target').addEventListener('input',()=>{target=Number($('target').value);});
document.addEventListener('visibilitychange',()=>{if(document.hidden){selection++;stop();audio.setPageActive(false);}else audio.setPageActive(true);});
window.addEventListener('pagehide',()=>{stop();audio.ctx?.close();});
function tick(now){const dt=Math.min(.1,(now-previous)/1000);previous=now;const requested=holding?profile.tach.redline-80:target;rpm+=(requested-rpm)*(1-Math.exp(-dt*5));if(running)audio.tick(rpm,holding?1:Math.max(.1,(target-850)/(profile.tach.redline-850)),true);$('rpm').textContent=Math.round(rpm).toLocaleString();requestAnimationFrame(tick);}
showProfile();requestAnimationFrame(tick);
