import {RECORDED_BANKS} from './recordedBanks.js';
import {RaceAudio} from './raceAudio.js';
import {VEHICLE_CATALOG} from './vehicleCatalog.js';
import {vehicleProfile} from './vehicles.js';
const $=id=>document.getElementById(id),audio=new RaceAudio(),recorded=document.body.dataset.mode==='recorded';
function getProfile(id='golf-mk1'){const p=vehicleProfile(id);return recorded?{...p,audio:{...p.audio,synthesis:null,steady:null,recordedBank:RECORDED_BANKS[id]}}:p;}
function readyText(){return recorded?'Recorded engine ready. Hold to rev.':audio.synthNode?'Engine ready. Hold to rev.':'Compatibility sound active on this browser.';}
let profile=getProfile(),rpm=850,target=850,gear=1,running=false,holding=false,previous=performance.now(),selection=0;
for(const car of VEHICLE_CATALOG.filter(c=>!recorded||RECORDED_BANKS[c.id])){const option=document.createElement('option');option.value=car.id;option.textContent=car.title;$('car').append(option);}
function showProfile(){const c=vehicleProfile(profile.id).audio.synthesis;$('layout').textContent=recorded?'REAL RECORDING · '+c.cylinders+' CYLINDERS':`${c.cylinders} CYLINDERS · ${c.turbo?'TURBO':'NATURALLY ASPIRATED'}`;$('target').max=profile.tach.redline;$('target').value=850;$('full-revs')?.setAttribute('aria-pressed','false');$('gear').textContent=gear;}
function enableControls(enabled){for(const id of ['rev','shift','full-revs']){const button=$(id);if(button)button.disabled=!enabled;}}
function setTarget(value){target=Math.max(850,Math.min(profile.tach.redline,Number(value)||850));$('target').value=target;$('full-revs')?.setAttribute('aria-pressed',String(target===profile.tach.redline));}
function stop(){running=false;holding=false;rpm=850;setTarget(850);$('rpm').textContent='850';audio.stop();$('start').textContent='START SOUND';enableControls(false);$('status').textContent='Sound stopped.';}
$('car').addEventListener('change',async()=>{const version=++selection;audio.stop();profile=getProfile($('car').value);target=rpm=850;gear=1;showProfile();audio.setProfile(profile.audio);if(running){$('status').textContent='Preparing engine…';try{await audio.loadSample();if(version===selection)$('status').textContent=readyText();}catch(error){stop();$('status').textContent='Could not load this recording. Reload and try again.';}}});
$('start').addEventListener('click',async()=>{if(running){stop();return;}const version=++selection;$('start').disabled=true;$('status').textContent='Preparing engine…';try{audio.setProfile(profile.audio);audio.unlock();await audio.loadSample();if(version!==selection)return;running=!!audio.ctx&&!audio.muted;$('start').textContent=running?'STOP SOUND':'START SOUND';enableControls(running);$('status').textContent=!running?'Audio unavailable. Try your phone browser.':readyText();}catch(error){$('status').textContent='Could not start audio. Reload and try again.';}finally{$('start').disabled=false;}});
$('rev').addEventListener('pointerdown',e=>{e.preventDefault();holding=true;$('rev').setPointerCapture(e.pointerId);});
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('rev').addEventListener(event,()=>{holding=false;setTarget(850);});
$('rev').addEventListener('contextmenu',e=>e.preventDefault());
$('rev').addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();holding=true;}});$('rev').addEventListener('keyup',()=>{holding=false;setTarget(850);});
$('shift').addEventListener('click',()=>{const next=Math.max(850,rpm*.65);audio.gearChange(rpm,next,profile.factoryGearbox==='dsg');rpm=next;gear=gear%(profile.drivetrain?.gears.length-1||5)+1;$('gear').textContent=gear;});
$('target').addEventListener('input',()=>setTarget($('target').value));
$('full-revs')?.addEventListener('click',()=>{holding=false;setTarget(target===profile.tach.redline?850:profile.tach.redline);$('status').textContent=target===850?readyText():'Holding '+target.toLocaleString()+' RPM. Tap FULL REVS again for idle.';});
document.addEventListener('visibilitychange',()=>{if(document.hidden){selection++;stop();audio.setPageActive(false);}else audio.setPageActive(true);});
window.addEventListener('pagehide',()=>{stop();audio.ctx?.close();});
function tick(now){const dt=Math.min(.1,(now-previous)/1000);previous=now;const requested=holding?profile.tach.redline:target;rpm+=(requested-rpm)*(1-Math.exp(-dt*(requested>rpm?9:5)));if(holding)$('target').value=Math.round(rpm);if(running)audio.tick(rpm,holding?1:Math.max(.1,(target-850)/(profile.tach.redline-850)),true);$('rpm').textContent=Math.round(rpm).toLocaleString();requestAnimationFrame(tick);}
showProfile();requestAnimationFrame(tick);
