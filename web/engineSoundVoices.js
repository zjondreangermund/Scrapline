import {SWAP_VOICES,SWAP_CUTS} from './swapSoundProfiles.js';
import {PerformanceSoundEngine} from './performanceSoundCore.js';
import {ADDITIONAL_VOICES} from './fleetSoundProfiles.js';
export {FLEET_SOUND_IDS} from './fleetSoundProfiles.js';
import {TwinTurboSoundEngine} from './twinTurboSoundCore.js';
import {TruckExhaustEngine} from './truckExhaustCore.js';
import {CombustionEngine} from './combustionCore.js';
// These are original listening previews, not factory engine specifications.
// Preserve the exact preset the user liked, then offer a small E30 voicing change.
const original={cylinders:6,banks:[0,1,0,1,0,1],displacement:3.5,exhaust:[92,310,920],intake:[230,1080],pulse:.0027,rasp:.18,turbo:.5};
export const PREVIEW_VOICES={
 ...ADDITIONAL_VOICES,
 ...SWAP_VOICES,
 'rx7-13b':{label:'RX-7 · 13B twin-turbo rotary',engine:'rotary-13b',config:{rotors:2},limiter:8000,gears:5},
 'supra-2jz':{label:'Supra · 2JZ twin-turbo six',engine:'six-2jz',config:{cylinders:6},limiter:7200,gears:6},
 'bmw-original':{label:'E30 · original approved tone',config:original,limiter:6500,gears:5},
 'bmw-grumpy':{label:'E30 · a little grumpier',config:{...original,exhaust:[86,295,880],pulse:.00295,rasp:.25,turbo:.35},limiter:6500,gears:5},
 'raptor-truck':{label:'Raptor · rebuilt heavy exhaust',engine:'truck',config:{cylinders:8,banks:[0,1,0,1,1,0,1,0]},limiter:6500,gears:10},
 'raptor-v8':{label:'Raptor · V8 rumble direction',config:{cylinders:8,banks:[0,1,0,1,1,0,1,0],displacement:6.2,exhaust:[64,195,590],intake:[155,740],pulse:.0042,rasp:.16,turbo:0},limiter:6500,gears:10},
 'raptor-v6':{label:'Raptor · deeper turbo V6 direction',config:{cylinders:6,banks:[0,1,0,1,0,1],displacement:3.5,exhaust:[68,225,690],intake:[170,800],pulse:.0038,rasp:.11,turbo:.85},limiter:6500,gears:10}
};
export function limiterIgnition(time,rpm,throttle,limiter=6500){return rpm>=limiter-55&&throttle>.6?((time*8.5)%1<.54?1:0):1;}
export class EngineSoundPreview{
 constructor(sr,voice='bmw-original',limiter=null){
  if(!PREVIEW_VOICES[voice])throw Error('Unknown sound preview');
  this.sr=sr;this.voice={...PREVIEW_VOICES[voice],...(Number.isFinite(limiter)?{limiter}: {})};this.engine=this.voice.engine==='performance'?new PerformanceSoundEngine(sr,this.voice.config,this.voice.boost):['rotary-13b','six-2jz'].includes(this.voice.engine)?new TwinTurboSoundEngine(sr,this.voice.engine):this.voice.engine==='truck'?new TruckExhaustEngine(sr):new CombustionEngine(sr,this.voice.config);this.frames=0;this.gate=1;this.swapCut=SWAP_CUTS[voice];this.cutFrames=0;this.smooth=1-Math.exp(-1/(sr*(this.swapCut?.0015:.0025)));
 }
 render(output,rpm,throttle,level){
  rpm=Math.max(0,Math.min(this.voice.limiter,Number.isFinite(rpm)?rpm:0));throttle=Math.max(0,Math.min(1,Number.isFinite(throttle)?throttle:0));
  // Swap limiters start with a crisp cut, retain the engine's own voice, and
  // use sample-clock timing. Full throttle at the actual ECU cap is required.
  const atCut=!!this.swapCut&&rpm>=this.voice.limiter-55&&throttle>.6;
  const ignitionAt=i=>this.swapCut?(atCut?((this.cutFrames+i)/this.sr*this.swapCut[0]+this.swapCut[1])%1<this.swapCut[1]?1:0:1):limiterIgnition((this.frames+i)/this.sr,rpm,throttle,this.voice.limiter);
  const cutting=ignitionAt(0)===0;
  this.engine.render(output,cutting?rpm-110:rpm,throttle,level);
  for(let i=0;i<output.length;i++){const ignition=ignitionAt(i);this.gate+=(ignition-this.gate)*this.smooth;const floor=this.swapCut?.018:.09;output[i]*=floor+(1-floor)*this.gate;}
  this.cutFrames=atCut?this.cutFrames+output.length:0;this.frames+=output.length;
 }
}
