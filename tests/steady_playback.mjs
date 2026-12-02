import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
import {vehicleProfile} from '../web/vehicles.js';
import {RaceAudio} from '../web/raceAudio.js';
const manifest=JSON.parse(readFileSync('game/assets/audio/steady-engines/provenance.json','utf8'));
for(const entry of manifest){
 const b=readFileSync('.'+entry.url);let data,sampleRate;
 for(let at=12;at+8<=b.length;){const id=b.toString('ascii',at,at+4),n=b.readUInt32LE(at+4);if(id==='fmt ')sampleRate=b.readUInt32LE(at+12);if(id==='data')data=b.subarray(at+8,at+8+n);at+=8+n+(n%2);}
 const a=Float64Array.from({length:data.length/2},(_,i)=>data.readInt16LE(i*2)/32768);
 assert.equal(a.length,entry.frames);assert.equal(sampleRate,24000);
 assert.ok(Math.max(...a.map(Math.abs))<.66);
 let harmonics=0,sidebands=0;
 // A constant-RPM recording must not contain independent beat/warble clocks.
 // Whole firing cycles put all legitimate harmonics at integer multiples of cycles.
 for(let k=1;k<entry.cycles*4;k++){
  let real=0,imag=0;for(let i=0;i<a.length;i++){const phase=2*Math.PI*k*i/a.length;real+=a[i]*Math.cos(phase);imag+=a[i]*Math.sin(phase);}
  const energy=real*real+imag*imag;if(k%entry.cycles===0)harmonics+=energy;else sidebands+=energy;
 }
 const ratio=sidebands/harmonics;assert.ok(ratio<1e-6,entry.name+' has repeating pitch/amplitude sidebands');
 console.log('STEADY_PCM',entry.name,'sidebands dB',Math.round(10*Math.log10(ratio)));
}
const param=()=>({value:0,setTargetAtTime(v){this.value=v}});
for(const {id} of VEHICLE_CATALOG){
 const p=vehicleProfile(id);if(!p.audio.steady)continue;
 const audio=new RaceAudio();audio.profile=p.audio;audio.ctx={currentTime:1};audio.osc={frequency:param()};audio.gain={gain:param()};audio.engineBus={gain:param()};audio.engineFilter={frequency:param()};
 audio.engineVoices=[{...p.audio.steady,source:{playbackRate:param()},gain:{gain:param()}}];
 let last=0;
 for(let rpm=p.drivetrain?.idle||850;rpm<=p.tach.redline;rpm+=17){
  audio.tick(rpm,.6,true);const v=audio.engineVoices[0];assert.equal(v.gain.gain.value,1);assert.equal(audio.gain.gain.value,0,'Sawtooth placeholder leaked');
  assert.ok(Math.abs(v.source.playbackRate.value-rpm/p.audio.steady.baseRpm)<1e-10,'Staging revs were clamped');assert.ok(v.source.playbackRate.value>last);last=v.source.playbackRate.value;
 }
 audio.lockLaunchTone((p.launch.min+p.launch.max)/2,.6);audio.tick(p.shift.min,1,true);
 assert.equal(audio.engineVoices[0].gain.gain.value,1);const before=audio.engineVoices[0].source.playbackRate.value;
 audio.gearChange(p.shift.min,p.shift.min*.65);audio.ctx.currentTime+=.08;audio.tick(p.shift.min*.65,1,true);
 assert.ok(audio.engineVoices[0].source.playbackRate.value<before);assert.ok(audio.engineBus.gain.value<.36);
 audio.tick(1000,0,false);assert.equal(audio.engineBus.gain.value,0);
 console.log('STEADY_VEHICLE',id,'single source through staging, launch, shifts and stop');
}
