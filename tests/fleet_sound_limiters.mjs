import {manufacturerGroups} from '../web/manufacturers.js';
import assert from 'node:assert/strict';
import {RaceAudio} from '../web/raceAudio.js';
import {JSDOM} from 'jsdom';
import {readFileSync} from 'node:fs';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
import {vehicleProfile} from '../web/vehicles.js';
import {COMBUSTION_PROFILES} from '../web/combustionProfiles.js';
import {CombustionEngine} from '../web/combustionCore.js';
import {EngineSoundPreview,FLEET_SOUND_IDS,PREVIEW_VOICES,limiterIgnition} from '../web/engineSoundVoices.js';
import {newVehicle,advanceFreeRev,advanceVehicle,beginLaunch,pedalThrottle,launchQuality,tuneVehicle} from '../web/racePhysics.js';
const fingerprints=[];
assert.equal(new Set(Object.values(FLEET_SOUND_IDS)).size,VEHICLE_CATALOG.length);
for(const car of VEHICLE_CATALOG){
 const p=vehicleProfile(car.id),t=tuneVehicle(p.drivetrain),cfg=p.audio.synthesis;assert.equal(cfg.previewVoice,FLEET_SOUND_IDS[car.id]);assert.equal(cfg.limiter,t.limiter);assert.equal(p.audio.limiter,t.limiter);
 const v=newVehicle(p.engine.power,p.drivetrain);for(let i=0;i<600;i++)advanceFreeRev(v,1/120,1);assert.ok(Math.abs(v.rpm-t.limiter)<1e-6,car.id+' never reached its limiter before launch');
 const stage=newVehicle(p.engine.power,p.drivetrain);for(let i=0;i<500;i++)advanceFreeRev(stage,1/120,pedalThrottle(.45,true,p));assert.equal(launchQuality(stage.rpm,.1,p),'perfect',car.id+' staging assist changed');
 const held=newVehicle(p.engine.power,p.drivetrain);held.rpm=(p.launch.min+p.launch.max)/2;beginLaunch(held,'perfect',p.traction);let reachedCut=false;for(let i=0;i<3000;i++){advanceVehicle(held,1/120,1,false);reachedCut ||= held.rpm>t.limiter-55&&held.rpm<=t.limiter;if(held.engineBlown)break;}assert.equal(held.gear,1);assert.ok(reachedCut,car.id+' held gear did not reach fuel cut before damage');if(held.engineBlown)assert.equal(held.rpm,0);
 assert.equal(limiterIgnition(.08,p.shift.max,1,t.limiter),1,car.id+' fuel cut entered perfect shift band');
 const sr=24000,engine=new EngineSoundPreview(sr,cfg.previewVoice,cfg.limiter),b=new Float32Array(128);let minGate=1,maxGate=0,quiet=0,loud=0,q=0,l=0;
 for(let i=0;i<400;i++){engine.render(b,t.limiter,1,.42);if(i>100){minGate=Math.min(minGate,engine.gate);maxGate=Math.max(maxGate,engine.gate);for(const x of b){assert.ok(Number.isFinite(x)&&Math.abs(x)<.71);if(engine.gate<.02){quiet+=x*x;q++;}if(engine.gate>.98){loud+=x*x;l++;}}}}
 assert.ok(minGate<.02&&maxGate>.98&&q>0&&l>0);assert.ok(quiet/q<loud/l*.25,car.id+' limiter is not audible');
 const normal=new EngineSoundPreview(sr,cfg.previewVoice,cfg.limiter);for(let i=0;i<200;i++)normal.render(b,3500,.7,.42);const sample=new Float32Array(4096);normal.render(sample,3500,.7,.42);assert.equal(normal.gate,1);fingerprints.push({id:car.id,sample});
}
for(let i=0;i<fingerprints.length;i++)for(let j=i+1;j<fingerprints.length;j++){const a=fingerprints[i],b=fingerprints[j];let d=0;for(let k=0;k<a.sample.length;k++)d+=(a.sample[k]-b.sample[k])**2;assert.ok(d/a.sample.length>1e-7,a.id+' and '+b.id+' share identical audio');}
// The approved Golf engine body is sample-identical below fuel cut.
const raw=new CombustionEngine(44100,COMBUSTION_PROFILES['golf-mk1']),golf=new EngineSoundPreview(44100,'golf-approved',7500),a=new Float32Array(128),b=new Float32Array(128);
for(let i=0;i<300;i++){raw.render(a,4500,.7,.42);golf.render(b,4500,.7,.42);assert.deepEqual(a,b);}
// All-car preview is usable for every profile, including rotary layout labels.
const src=readFileSync('web/soundCheck.js','utf8').replace(/^import .*;\n/gm,'');
for(const id of VEHICLE_CATALOG.map(c=>c.id)){
 const dom=new JSDOM(readFileSync('web/sound-check.html','utf8'),{url:'https://example.invalid/sound-check.html?car='+id});
 class Audio{stop(){}setPageActive(){}};
 new Function('manufacturerGroups','previewShift','advancePreviewRpm','RECORDED_BANKS','RaceAudio','VEHICLE_CATALOG','vehicleProfile','document','window','performance','requestAnimationFrame',src)(manufacturerGroups,()=>null,()=>850,{},Audio,VEHICLE_CATALOG,vehicleProfile,dom.window.document,dom.window,{now:()=>0},()=>1);
 assert.equal(dom.window.document.getElementById('car').value,id);assert.equal(Number(dom.window.document.getElementById('target').max),vehicleProfile(id).audio.limiter);assert.ok(!dom.window.document.getElementById('layout').textContent.includes('undefined'));dom.window.close();
}
console.log('FLEET_SOUND_LIMITERS_OK all 38 unique profiles; staging/held-gear fuel cut; no cut in shift band; approved Golf body identical; all-car UI');

// Browsers using the recording fallback still hear a limiter cut.
const fallback=new RaceAudio(),param=()=>({value:0,setTargetAtTime(v){this.value=v;}});
fallback.profile=vehicleProfile('golf-mk1').audio;fallback.ctx={currentTime:0};fallback.osc={frequency:param()};fallback.gain={gain:param()};fallback.engineBus={gain:param()};fallback.engineFilter={frequency:param()};fallback.engineVoices=[{...fallback.profile.steady,source:{playbackRate:param()},gain:{gain:param()}}];
fallback.tick(7500,1,true);const loud=fallback.engineBus.gain.value;fallback.ctx.currentTime=.08;fallback.tick(7500,1,true);assert.ok(fallback.engineBus.gain.value<loud*.25);fallback.tick(4500,1,true);assert.equal(fallback.engineBus.gain.value,loud);
console.log('COMPATIBILITY_LIMITER_OK fuel-cut gate applies without AudioWorklet');
