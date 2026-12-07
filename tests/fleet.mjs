import assert from 'node:assert/strict';
import {EngineSoundPreview} from '../web/engineSoundVoices.js';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
import {vehicleProfile,canAutoShift,readGearbox} from '../web/vehicles.js';
import {newVehicle,pedalThrottle,advanceFreeRev,launchQuality,beginLaunch,advanceVehicle,shift,tuneVehicle} from '../web/racePhysics.js';
import {rigWheels,groundVehicle,spinWheel} from '../web/carDetails.js';
import {DragRace} from '../web/race.js';
import {RaceAudio} from '../web/raceAudio.js';
import {dryEngineWave} from '../web/engineWave.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const times={};
for(const entry of VEHICLE_CATALOG.slice(1)){
 const bytes=gunzipSync(readFileSync('.'+entry.path+'.gz'));
 const {scene:car}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const root=car.getObjectByName('ScraplinePreparedVehicle');assert.equal(root.userData.vehicleId,entry.id);
 const p=vehicleProfile(entry.id),t=tuneVehicle(p.drivetrain);
 let count=0,triangles=0,maps=0,paints=0,bonnet=car.getObjectByName('Bonnet');
 car.traverse(o=>{if(o.isMesh){count++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;if(o.material.map)maps++;if(o.material.name==='BodyPaint')paints++;}});
 assert.ok(count<=110&&triangles<130000&&(entry.id==='skyline-r33'?maps===0:maps>0)&&paints>0,{count,triangles,maps,paints});if(entry.bonnet!==false)assert.ok(bonnet?.children.length);else assert.equal(bonnet,undefined);
 const size=new THREE.Box3().setFromObject(car).getSize(new THREE.Vector3());car.scale.multiplyScalar(entry.length/Math.max(size.x,size.z));car.updateWorldMatrix(true,true);rigWheels(car);groundVehicle(car,.06);
 const wheels=[];car.traverse(o=>{if(o.name.startsWith('WheelSpin_'))wheels.push(o)});assert.equal(wheels.length,4,entry.id+' wheel count');
 const positions=wheels.map(w=>w.getWorldPosition(new THREE.Vector3()));assert.equal(positions.filter(v=>v.x<0).length,2);assert.equal(positions.filter(v=>v.x>0).length,2);
 const z=positions.map(v=>v.z);assert.ok(Math.max(...z)-Math.min(...z)>2,'Missing axle separation');
 for(const w of wheels){
  const centre=w.getWorldPosition(new THREE.Vector3()),axis=new THREE.Vector3().fromArray(w.userData.spinAxis);assert.ok(Math.abs(axis.x)>.94,'Wheel axle is wrong');
  for(let i=0;i<32;i++){spinWheel(w,0,Math.PI/16);car.updateWorldMatrix(true,true);assert.ok(centre.distanceTo(w.getWorldPosition(new THREE.Vector3()))<1e-6);}
 }
 groundVehicle(car,.06);assert.ok(Math.abs(Math.min(...wheels.map(w=>new THREE.Box3().setFromObject(w).min.y))-.06)<1e-5);
 const store=new Map();const storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 assert.equal(canAutoShift(p,readGearbox(p,storage)),['dsg','automatic'].includes(p.factoryGearbox));
 const staging=newVehicle(p.engine.power,p.drivetrain);for(let i=0;i<360;i++)advanceFreeRev(staging,1/120,pedalThrottle(.45,true,p));
 if(entry.uploaded)staging.rpm=(p.launch.min+p.launch.max)/2;assert.equal(launchQuality(staging.rpm,.2,p),'perfect');beginLaunch(staging,'perfect',p.traction);
 // Manual cars must hit their rev limiter rather than shifting themselves.
 for(let i=0;i<1500;i++)advanceVehicle(staging,1/120,1,false);assert.equal(staging.gear,1);assert.ok(staging.rpm<=t.limiter);
 const v=newVehicle(p.engine.power,p.drivetrain);v.rpm=(p.launch.min+p.launch.max)/2;beginLaunch(v,'perfect',p.traction);
 let seconds=0;for(;seconds<35&&v.distance<402.336;seconds+=1/120){if(v.rpm>=p.shift.min&&v.shiftBlend<=0)shift(v,true,p.shift.min,p.shift.max,p.traction);advanceVehicle(v,1/120,1,false);}
 assert.ok(seconds<20&&v.gear>=3,entry.id+' did not race');times[entry.id]=seconds.toFixed(2);
 // Every configured gear, including 6 and 7, must be reachable and finite.
 v.shiftBlend=0;v.started=true;while(v.gear<t.gears.length-1){v.rpm=(p.shift.min+p.shift.max)/2;assert.equal(shift(v,true,p.shift.min,p.shift.max,p.traction),'perfect');v.shiftBlend=0;}
 assert.equal(shift(v,true),'max');assert.ok(Number.isFinite(v.rpm));
 const d=Object.create(DragRace.prototype);d.profile=p;assert.equal(d.drivenWheels(wheels).size,p.traction.drivenAxle==='all'?4:2);assert.ok(d.bestKey().endsWith(entry.id));
 if(p.audio.synthesis?.rs3Roar){const engine=new EngineSoundPreview(24000,p.audio.synthesis.previewVoice,p.audio.limiter),pcm=new Float32Array(1024);for(let i=0;i<40;i++)engine.render(pcm,3500,.8,.42);assert.ok(pcm.every(Number.isFinite)&&pcm.some(x=>Math.abs(x)>.01));}else{
 const wav=readFileSync('.'+p.audio.url);assert.equal(wav.toString('ascii',0,4),'RIFF');const start=wav.indexOf(Buffer.from('data'));const frames=wav.subarray(start+8);let peak=0,energy=0;for(let i=0;i<frames.length;i+=2){const x=frames.readInt16LE(i)/32768;peak=Math.max(peak,Math.abs(x));energy+=x*x;}assert.ok(peak<.9&&Math.sqrt(energy/(frames.length/2))>.1);assert.ok(Math.abs(frames.readInt16LE(0)-frames.readInt16LE(frames.length-2))<16,'Engine loop clicks');
 }
 const fallback=dryEngineWave(24000,p.audio);assert.ok(fallback.every(Number.isFinite));
 console.log('FLEET_MODEL_OK',entry.id,{count,triangles,maps,wheels:wheels.length,gears:t.gears.length-1});
}
assert.ok(Number(times['porsche-gt3-rs'])<Number(times['bmw-m3-e92']));
// Recorded source is actually fetched/decoded for each profile and old voices stop.
const fetchOriginal=globalThis.fetch,requests=[],sources=[],processors=[];globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>{requests.push(url);return new ArrayBuffer(8)}});
const param={value:0,setTargetAtTime(){}};
const audio=new RaceAudio();audio.ctx={sampleRate:24000,currentTime:1,destination:{},createScriptProcessor(){const p={connect(){},disconnect(){this.disconnected=true},onaudioprocess:null};processors.push(p);return p;},decodeAudioData:async()=>{const pcm=new Float32Array(24000);for(let i=0;i<pcm.length;i++)pcm[i]=.2*Math.sin(2*Math.PI*100*i/24000);return {recorded:true,numberOfChannels:1,sampleRate:24000,length:pcm.length,duration:1,getChannelData:()=>pcm};},createBufferSource(){const s={playbackRate:{...param},connect(){},disconnect(){},start(){},stop(){this.stopped=true}};sources.push(s);return s;},createGain(){return {gain:{...param},connect(){},disconnect(){}}},createBiquadFilter(){return {frequency:{...param},Q:{value:0},connect(){},disconnect(){}}}};
for(const entry of VEHICLE_CATALOG.slice(1)){const profile=vehicleProfile(entry.id).audio;audio.setProfile(profile);await audio.loadSample();if(profile.synthesis?.rs3Roar){assert.ok(audio.sample.procedural&&audio.previewFallback);assert.equal(audio.sampleSource,null);}else{assert.ok(audio.sample.recorded);assert.equal(audio.sampleSource.loop,true);}}
assert.ok(processors.length===1&&processors.every(p=>p.disconnected),'Procedural R8 voice was not released on vehicle change');
assert.ok(sources.slice(0,-1).every(s=>s.stopped));assert.ok(requests.includes(vehicleProfile('supra-mk4').audio.steady.url));globalThis.fetch=fetchOriginal;
console.log('SCRAPLINE_FLEET_OK',times);
