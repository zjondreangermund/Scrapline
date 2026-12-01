import {manufacturerGroups} from './manufacturers.js';
import {previewShift,advancePreviewRpm} from './recordedDrive.js';
import {RECORDED_BANKS} from './recordedBanks.js';
import {RaceAudio} from './raceAudio.js';
import {VEHICLE_CATALOG} from './vehicleCatalog.js';
import {vehicleProfile} from './vehicles.js';
const $=id=>document.getElementById(id),audio=new RaceAudio(),recorded=document.body.dataset.mode==='recorded';
function getProfile(id='golf-mk1'){const p=vehicleProfile(id);return recorded?{...p,audio:{...p.audio,synthesis:null,steady:null,recordedBank:RECORDED_BANKS[id],gearClick:id==='golf-mk1'}}:p;}
function maxRpm(){return recorded?profile.tach.redline:profile.audio.limiter||profile.drivetrain?.limiter||profile.tach.redline;}
function readyText(){return recorded?'Recorded engine ready. Hold to rev.':audio.synthNode?'Engine ready. Hold to rev.':'Compatibility sound active on this browser.';}
let profile=getProfile(),rpm=850,target=850,gear=1,running=false,holding=false,previous=performance.now(),selection=0,shiftLeft=0;
for(const [make,cars] of manufacturerGroups(VEHICLE_CATALOG.filter(c=>!recorded||RECORDED_BANKS[c.id]))){const group=document.createElement('optgroup');group.label=make;for(const car of cars){const option=document.createElement('option');option.value=car.id;option.textContent=car.title;group.append(option);}$('car').append(group);}
const requested=new URLSearchParams(window.location?.search||'').get('car');if(requested&&Array.from($('car').options).some(o=>o.value===requested)){profile=getProfile(requested);$('car').value=requested;}
function showProfile(){const c=vehicleProfile(profile.id).audio.synthesis;const layout=c.rotors?c.rotors+' ROTORS':c.cylinders+' CYLINDERS';$('layout').textContent=(profile.id==='bmw-m3-e30'&&!recorded?'APPROVED CUSTOM E30 TONE':(recorded?'REAL RECORDING · ':profile.audio.forcedInduction?'TURBO · ':'NATURALLY ASPIRATED · ')+layout);$('target').max=maxRpm();$('target').value=850;$('full-revs')?.setAttribute('aria-pressed','false');$('gear').textContent=gear;}
function enableControls(enabled){for(const id of ['rev','shift','full-revs']){const button=$(id);if(button)button.disabled=!enabled;}}
function setTarget(value){target=Math.max(850,Math.min(maxRpm(),Number(value)||850));$('target').value=target;$('full-revs')?.setAttribute('aria-pressed',String(target===maxRpm()));}
function stop(){running=false;holding=false;gear=1;shiftLeft=0;$('gear').textContent=gear;rpm=850;setTarget(850);$('rpm').textContent='850';audio.stop();$('start').textContent='START SOUND';enableControls(false);$('status').textContent='Sound stopped.';}
$('car').addEventListener('change',async()=>{const version=++selection;audio.stop();profile=getProfile($('car').value);target=rpm=850;gear=1;shiftLeft=0;showProfile();audio.setProfile(profile.audio);if(running){$('status').textContent='Preparing engine…';try{await audio.loadSample();if(version===selection)$('status').textContent=readyText();}catch(error){stop();$('status').textContent='Could not load this recording. Reload and try again.';}}});
$('start').addEventListener('click',async()=>{if(running){stop();return;}const version=++selection;$('start').disabled=true;$('status').textContent='Preparing engine…';try{audio.setProfile(profile.audio);audio.unlock();await audio.loadSample();if(version!==selection)return;running=!!audio.ctx&&!audio.muted;$('start').textContent=running?'STOP SOUND':'START SOUND';enableControls(running);$('status').textContent=!running?'Audio unavailable. Try your phone browser.':readyText();}catch(error){$('status').textContent='Could not start audio. Reload and try again.';}finally{$('start').disabled=false;}});
$('rev').addEventListener('pointerdown',e=>{e.preventDefault();holding=true;$('rev').setPointerCapture(e.pointerId);});
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('rev').addEventListener(event,()=>{holding=false;setTarget(850);});
$('rev').addEventListener('contextmenu',e=>e.preventDefault());
$('rev').addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();holding=true;}});$('rev').addEventListener('keyup',()=>{holding=false;setTarget(850);});
$('shift').addEventListener('click',()=>{
 if(recorded){
  if(shiftLeft>0)return;
  const next=previewShift(profile,rpm,gear);
  if(!next){$('status').textContent='Top gear. Use RESET TO 1ST to start another run.';return;}
  audio.gearChange(rpm,next.rpm,profile.factoryGearbox==='dsg');rpm=next.rpm;gear=next.gear;shiftLeft=next.seconds;
 }else{const next=Math.max(850,rpm*.65);audio.gearChange(rpm,next,profile.factoryGearbox==='dsg');rpm=next;gear=gear%(profile.drivetrain?.gears.length-1||5)+1;}
 $('gear').textContent=gear;
});
$('reset-drive')?.addEventListener('click',()=>{holding=false;gear=1;shiftLeft=0;rpm=850;setTarget(850);$('gear').textContent=gear;$('rpm').textContent='850';audio.shiftState=null;audio.stopShiftClicks();$('status').textContent=running?readyText():'Ready when you are.';});
$('target').addEventListener('input',()=>setTarget($('target').value));
$('full-revs')?.addEventListener('click',()=>{holding=false;setTarget(target===maxRpm()?850:maxRpm());$('status').textContent=target===850?readyText():'Full throttle toward '+target.toLocaleString()+' RPM. Change gear near the redline; tap FULL THROTTLE again to lift.';});
document.addEventListener('visibilitychange',()=>{if(document.hidden){selection++;stop();audio.setPageActive(false);}else audio.setPageActive(true);});
window.addEventListener('pagehide',()=>{stop();audio.ctx?.close();});
function tick(now){const dt=Math.min(.1,(now-previous)/1000);previous=now;const requested=holding?maxRpm():target;if(recorded){const blocked=Math.min(dt,shiftLeft);shiftLeft=Math.max(0,shiftLeft-dt);rpm=advancePreviewRpm(profile,rpm,requested,gear,dt-blocked);}else rpm+=(requested-rpm)*(1-Math.exp(-dt*(requested>rpm?9:5)));if(holding)$('target').value=Math.round(rpm);if(running)audio.tick(rpm,holding?1:Math.max(.1,(target-850)/(maxRpm()-850)),true);$('rpm').textContent=Math.round(rpm).toLocaleString();requestAnimationFrame(tick);}
showProfile();requestAnimationFrame(tick);
