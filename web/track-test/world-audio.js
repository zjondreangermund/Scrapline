import {bikeLayerMix} from './world-bike-mix.js';
import {dryEngineWave} from '/engineWave.js';
import {steadyEngineLoop} from '/engineLoop.js';
import {limiterIgnition} from '/engineSoundVoices.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// One bounded, compressed mono voice packet per 40ms; music 80ms.
// No files or microphone recordings are retained.
export const relayRate=16000;
export function encodeSample(v){return Math.round(128+127*Math.sign(v)*Math.log1p(255*Math.min(1,Math.abs(v)))/Math.log(256));}
export function decodeSample(v){const n=(v-128)/127;return Math.sign(n)*Math.expm1(Math.abs(n)*Math.log(256))/255;}
export function createRelayCapture(ctx,track,kind,send){
 const source=ctx.createMediaStreamSource(new MediaStream([track])),proc=ctx.createScriptProcessor(2048,1,1),silent=ctx.createGain();silent.gain.value=0;source.connect(proc);proc.connect(silent);silent.connect(ctx.destination);
 const size=kind==='voice'?640:1280;let bytes='',phase=0,sum=0,n=0;
 proc.onaudioprocess=e=>{if(!track.enabled||track.readyState!=='live'){bytes='';phase=0;sum=0;n=0;return;}const input=e.inputBuffer.getChannelData(0);for(const v of input){sum+=v;n++;phase+=relayRate;if(phase>=ctx.sampleRate){phase-=ctx.sampleRate;bytes+=String.fromCharCode(encodeSample(sum/n));sum=0;n=0;if(bytes.length===size){send(kind,btoa(bytes));bytes='';}}}};
 return ()=>{proc.onaudioprocess=null;source.disconnect();proc.disconnect();silent.disconnect();};
}
export function createRelayOutput(ctx){
 const lanes={};for(const kind of ['voice','radio']){const gain=ctx.createGain(),filter=ctx.createBiquadFilter(),pan=ctx.createStereoPanner?.();gain.gain.value=0;filter.type='lowpass';filter.frequency.value=kind==='voice'?6500:3000;filter.connect(gain);if(pan){gain.connect(pan);pan.connect(ctx.destination);}else gain.connect(ctx.destination);lanes[kind]={gain,filter,pan,next:0,sources:new Set()};}
 function receive(kind,data){const l=lanes[kind];if(!l||ctx.state!=='running')return;let raw;try{raw=atob(data);}catch{return;}if(raw.length!==(kind==='voice'?640:1280))return;const now=ctx.currentTime;if(l.next>now+.35)return;const b=ctx.createBuffer(1,raw.length,relayRate),v=b.getChannelData(0);for(let i=0;i<v.length;i++)v[i]=decodeSample(raw.charCodeAt(i));const s=ctx.createBufferSource();s.buffer=b;s.connect(l.filter);l.sources.add(s);s.onended=()=>{l.sources.delete(s);s.disconnect();};l.next=Math.max(now+.065,l.next);s.start(l.next);l.next+=b.duration;}
 function levels(voice,radio,pan){for(const [kind,value] of [['voice',voice],['radio',radio]]){const l=lanes[kind];l.gain.gain.setTargetAtTime(value,ctx.currentTime,.035);l.pan?.pan.setTargetAtTime(pan,ctx.currentTime,.1);if(value===0&&l.sources.size){for(const s of l.sources)try{s.stop();}catch{}l.next=0;}}}
 return {receive,levels,dispose(){levels(0,0,0);for(const l of Object.values(lanes)){l.filter.disconnect();l.gain.disconnect();l.pan?.disconnect();}}};
}
// Recorded engine playback independent of voice transport and AudioWorklet.
// Use an actual vehicle-specific loop where available, with original fallback.
export class WorldPeerEngine{
 constructor(ctx,profile){this.ctx=ctx;this.profile=profile;this.closed=false;this.gain=ctx.createGain();this.gain.gain.value=0;this.filter=ctx.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=3500;this.pan=ctx.createStereoPanner?.();this.filter.connect(this.gain);if(this.pan){this.gain.connect(this.pan);this.pan.connect(ctx.destination);}else this.gain.connect(ctx.destination);this.load();}
 async load(){const p=this.profile;if(p.worldBikeLayers){const buffers=await Promise.all(p.layers.map(async d=>{const r=await fetch(d.url);if(!r.ok)throw Error('Bike recording range unavailable');const buffer=await this.ctx.decodeAudioData(await r.arrayBuffer());for(let c=0;c<buffer.numberOfChannels;c++)buffer.getChannelData(c).set(steadyEngineLoop(buffer.getChannelData(c),buffer.sampleRate));return buffer;})).catch(()=>null);if(this.closed||!buffers)return;this.voices=p.layers.map((d,i)=>{const source=this.ctx.createBufferSource(),gain=this.ctx.createGain();source.buffer=buffers[i];source.loop=true;gain.gain.value=0;source.connect(gain);gain.connect(this.filter);source.start();return {...d,source,gain};});return;}const d=p.steady||p.layers?.find(x=>x.role==='load')||p.layers?.[0]||p.recordedBank?.[0]||p;this.baseRpm=d.baseRpm||p.baseRpm||3000;let buffer;try{if(!d.url)throw Error();const r=await fetch(d.url);if(!r.ok)throw Error();buffer=await this.ctx.decodeAudioData(await r.arrayBuffer());}catch{const wave=dryEngineWave(this.ctx.sampleRate,{...p,baseRpm:this.baseRpm});buffer=this.ctx.createBuffer(1,wave.length,this.ctx.sampleRate);buffer.getChannelData(0).set(wave);}if(this.closed)return;this.source=this.ctx.createBufferSource();this.source.buffer=buffer;this.source.loop=true;this.source.connect(this.filter);this.source.start();}
 tick(rpm,throttle,active,distance,side){const now=this.ctx.currentTime,t=clamp(throttle||0,0,1),falloff=clamp(1-distance/75,0,1);const bike=this.profile.worldBikeLayers;const ignition=bike ? .09+.91*limiterIgnition(now,rpm,t,this.profile.limiter):1;this.gain.gain.setTargetAtTime(active?(bike?(.13+Math.sqrt(t)*.23)*1.4:(.28+.34*t))*falloff*falloff*ignition:0,now,bike?.018:.1);this.source?.playbackRate.setTargetAtTime(clamp((rpm||900)/this.baseRpm,.18,this.profile.worldBikeLoop?12:3),now,.09);if(this.voices?.length){const mix=bikeLayerMix(rpm,t,this.profile.layers);for(const [i,v] of this.voices.entries())if(v){v.source.playbackRate.setTargetAtTime(mix[i].rate,now,.018);v.gain.gain.setTargetAtTime(mix[i].weight,now,.025);}}this.filter.frequency.setTargetAtTime(bike?(900+4400*t+Math.min(1600,(rpm||1300)*.2))*(.6+.4*falloff):950+3500*t+1600*falloff,now,.035);this.pan?.pan.setTargetAtTime(clamp(side/12,-.85,.85),now,.12);}
 stop(){this.gain.gain.setTargetAtTime(0,this.ctx.currentTime,.05);}
 clearEngine(){this.closed=true;for(const v of this.voices||[])if(v){try{v.source.stop();}catch{}v.source.disconnect();v.gain.disconnect();}try{this.source?.stop();}catch{}this.source?.disconnect();this.filter.disconnect();this.gain.disconnect();this.pan?.disconnect();}
}
