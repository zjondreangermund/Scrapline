import assert from 'node:assert/strict';
import {RaceAudio} from '../web/raceAudio.js';
import {EngineSoundPreview} from '../web/engineSoundVoices.js';
import {vehicleProfile} from '../web/vehicles.js';
import {drivingAudioProfile} from '../web/drivingAudio.js';
const oldFetch=globalThis.fetch,oldWorklet=globalThis.AudioWorkletNode,profile=drivingAudioProfile(vehicleProfile('audi-r8-gt-2011'));
try{
 globalThis.fetch=()=>{throw Error('R8 roar must not download the old bee-like PCM or substitute loops');};globalThis.AudioWorkletNode=class{};
 for(const rejected of [false,true]){
  let disconnected=0;const processor={connect(){},disconnect(){disconnected++;},onaudioprocess:null},ctx={state:'running',currentTime:0,sampleRate:24000,destination:{},createScriptProcessor:()=>processor};
  if(rejected)ctx.audioWorklet={addModule:async()=>{throw Error('WebView rejected worklet');}};
  const audio=new RaceAudio();audio.ctx=ctx;audio.profile=profile;await audio.loadSample();assert.ok(audio.previewFallback);assert.equal(audio.engineVoices.length,0);assert.ok(!audio.recordedLayers);
  const expected=new EngineSoundPreview(ctx.sampleRate,profile.synthesis.previewVoice,profile.limiter),out=new Float32Array(1024),reference=new Float32Array(1024);audio.tick(3500,.8,true);
  for(let i=0;i<16;i++){processor.onaudioprocess({outputBuffer:{getChannelData:()=>out}});expected.render(reference,3500,.8,.42);assert.deepEqual(out,reference,'Compatibility mode uses the same R8 engine');}assert.ok(out.some(x=>Math.abs(x)>.005));
  let clicks=0;audio.playShiftClick=()=>clicks++;audio.gearChange(7000,4300,true);assert.equal(clicks,1);assert.ok(audio.previewFallback.shift);processor.onaudioprocess({outputBuffer:{getChannelData:()=>out}});assert.ok(out.every(Number.isFinite));let wind=1;audio.windGain={gain:{setTargetAtTime:v=>wind=v}};audio.stop();assert.equal(wind,0);assert.equal(audio.previewFallback.level,0);audio.clearEngine();assert.equal(audio.previewFallback,null);assert.equal(processor.onaudioprocess,null);assert.equal(disconnected,1);audio.ownerChannel?.close();
 }
 console.log('PUBLIC_R8_ROAR_FALLBACK_OK same RS3-inspired engine without worklet, no old PCM/network fallback, smooth shifts, silence and disposal');
}finally{globalThis.fetch=oldFetch;if(oldWorklet===undefined)delete globalThis.AudioWorkletNode;else globalThis.AudioWorkletNode=oldWorklet;}
