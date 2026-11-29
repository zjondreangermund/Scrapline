import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {drivingAudioProfile} from '../web/drivingAudio.js';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
import {vehicleProfile} from '../web/vehicles.js';
import {RaceAudio} from '../web/raceAudio.js';
import {DragRace} from '../web/race.js';
const baseline=JSON.parse(readFileSync('tests/audio_baseline.json','utf8'));
// Only the independent shift one-shot may differ. Restore its historical
// method for hashing; all other player engine/audio code must match exactly.
for(const [path,expected] of Object.entries(baseline.files)){
 let data=readFileSync(path);
 if(path==='web/raceAudio.js'){
  const src=data.toString('utf8').replace("import {shiftEffectPcm}","import {gearClickPcm}");
  const a=src.indexOf("  playShiftClick(duration){"),b=src.indexOf("  stopShiftClicks(){",a);
  assert.ok(a>=0&&b>a);
  data=Buffer.from(src.slice(0,a)+"  playShiftClick(duration){\n    const ctx=this.ctx;if(!ctx||this.muted||!this.pageActive||ctx.state!=='running')return;\n    // The click belongs to gear engagement, just before torque returns.\n    const start=ctx.currentTime+duration*.6;\n    if(!this.shiftClickBuffer){const pcm=gearClickPcm(ctx.sampleRate);this.shiftClickBuffer=ctx.createBuffer(1,pcm.length,ctx.sampleRate);this.shiftClickBuffer.getChannelData(0).set(pcm);}\n    this.stopShiftClicks();\n    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=this.shiftClickBuffer;source.loop=false;gain.gain.value=.32;\n    source.connect(gain);gain.connect(ctx.destination);const voice={source,gain};this.shiftVoices.add(voice);\n    source.onended=()=>{this.shiftVoices.delete(voice);source.disconnect();gain.disconnect();};source.start(start);source.stop(start+this.shiftClickBuffer.duration);\n  }\n"+src.slice(b));
 }
 assert.equal(createHash('sha256').update(data).digest('hex'),expected,'Unexpected engine audio change: '+path);
}
for(const entry of VEHICLE_CATALOG){const p=vehicleProfile(entry.id);const {gearClick,...engine}=drivingAudioProfile(p);assert.equal(gearClick,true,'gearbox clack is not enabled in real races');assert.deepEqual(engine,p.audio,'race still overrides the previous engine path');assert.equal(drivingAudioProfile(p).recordedBank,undefined);assert.equal(drivingAudioProfile(p).shiftStyle,undefined);}
// Without an unlocked context, never allocate a challenger voice.
const race=Object.create(DragRace.prototype);race.audio=new RaceAudio();race.prepareRivalAudio(vehicleProfile().audio);assert.equal(race.rivalAudio,null);
// Verify both previously switched cars select their historical worklet/config.
const oldFetch=globalThis.fetch;globalThis.fetch=()=>{throw Error('Race reverted to the newer short recording banks')};
const nodes=[],param=()=>({setTargetAtTime(){}});globalThis.AudioWorkletNode=class{constructor(ctx,name,options){this.name=name;this.options=options;this.port={postMessage(){},close(){}};this.parameters=new Map(['rpm','level','throttle'].map(k=>[k,param()]));nodes.push(this)}connect(){}disconnect(){}};
const audio=new RaceAudio();audio.ctx={destination:{},audioWorklet:{async addModule(url){assert.ok(String(url).endsWith('/combustionWorklet.js'));}}};
for(const id of ['golf-mk1','bmw-m4-f82']){const p=vehicleProfile(id);audio.setProfile(drivingAudioProfile(p));await audio.loadSample();assert.equal(nodes.at(-1).name,'scrapline-combustion');assert.equal(nodes.at(-1).options.processorOptions.config,p.audio.synthesis);}
audio.clearEngine();globalThis.fetch=oldFetch;delete globalThis.AudioWorkletNode;
console.log('PRE_CHALLENGER_AUDIO_OK exact source hashes, historical race profiles/path, no rival audio controller');
