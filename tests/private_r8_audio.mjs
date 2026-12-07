import assert from 'node:assert/strict';
import {readFile,readdir,copyFile,mkdtemp,mkdir,rm} from 'node:fs/promises';
import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {R8_RECORDED_BANK} from '../web/r8RecordedBank.js';
import {vehicleProfile} from '../web/vehicles.js';
import {drivingAudioProfile} from '../web/drivingAudio.js';
await mkdir('builds',{recursive:true});const dir=await mkdtemp(resolve('builds/private-r8-audio-'));
for(const from of ['web','web/track-test/customs'])for(const name of await readdir(from))if(name.endsWith('.js'))await copyFile(from+'/'+name,dir+'/'+name);
const originalFetch=globalThis.fetch,originalWorklet=globalThis.AudioWorkletNode;
try{
 const {RaceAudio}=await import(pathToFileURL(dir+'/raceAudio.js'));const profile=drivingAudioProfile(vehicleProfile('audi-r8-gt-2011'));
 const requests=[],fail=new Set();globalThis.fetch=async url=>{requests.push(url);if(fail.has(url))return {ok:false};const bytes=await readFile('.'+url);return {ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};};
 const param=()=>({value:0,setTargetAtTime(){}}),node=()=>({connect(){},disconnect(){},start(){},stop(){},gain:param(),frequency:param(),Q:param(),playbackRate:param()});
 const ctx={currentTime:0,sampleRate:24000,createBiquadFilter:node,createGain:node,createBufferSource:node,decodeAudioData:async bytes=>{const b=Buffer.from(bytes),start=b.indexOf(Buffer.from('data'))+8,pcm=Float32Array.from({length:(b.length-start)/2},(_,i)=>b.readInt16LE(start+i*2)/32768);return {numberOfChannels:1,sampleRate:24000,getChannelData:()=>pcm};}};
 globalThis.AudioWorkletNode=class{};
 for(const rejected of [false,true]){
  const audio=new RaceAudio();audio.ctx=rejected?{...ctx,audioWorklet:{addModule:async()=>{throw Error('Worklet unsupported');}}}:ctx;audio.profile=profile;requests.length=0;
  if(rejected)fail.add(R8_RECORDED_BANK[2].url);
  audio.loadSynthProfile=()=>{throw Error('R8 must not switch to generic synth');};await audio.loadSample();
  assert.equal(audio.engineVoices.length,rejected?7:8);assert.ok(audio.engineVoices.every(x=>x.recorded));assert.equal(audio.recordedLayers.length,audio.engineVoices.length);assert.ok(R8_RECORDED_BANK.every(x=>requests.includes(x.url)));
  audio.lockLaunchTone(3500,1);assert.equal(audio.launchTone,null);audio.clearEngine();assert.equal(audio.recordedLayers,null);
 }
 console.log('PRIVATE_R8_RECORDED_FALLBACK_OK eight real ranges, startup PCM, partial download recovery, worklet rejection and no generic synth');
}finally{globalThis.fetch=originalFetch;if(originalWorklet===undefined)delete globalThis.AudioWorkletNode;else globalThis.AudioWorkletNode=originalWorklet;await rm(dir,{recursive:true,force:true});}
