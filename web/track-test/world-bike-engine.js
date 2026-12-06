import {bikeLayerMix} from './world-bike-mix.js';
import {shiftEnvelope} from '/engineMix.js';
import {RaceAudio} from '/raceAudio.js';
// Private-world adapter only; original car sound controllers remain unchanged.
export class WorldBikeAudio extends RaceAudio{
 tick(rpm,throttle,active,speed=0){super.tick(rpm,throttle,active,speed);if(!this.ctx||!this.pageActive||!this.profile?.worldBikeLayers)return;const now=this.ctx.currentTime,target=shiftEnvelope(now,this.shiftState).rpm??rpm,mix=bikeLayerMix(target,throttle,this.engineVoices);for(const [i,v] of this.engineVoices.entries()){v.source.playbackRate.setTargetAtTime(mix[i].rate,now,.018);v.gain.gain.setTargetAtTime(mix[i].weight,now,.025);}}

 startEngine(idle=1300){if(!this.profile?.startUrl)return; // Do not play the default car starter on a bike.
 if(!this.ctx||this.muted||!this.pageActive)return;this.stopEngineStart();const ctx=this.ctx,generation=this.startGeneration,version=this.engineLoadVersion,url=this.profile.startUrl;this.startRecordingCache||=new Map();let pending=this.startRecordingCache.get(url);if(!pending){pending=fetch(url).then(r=>{if(!r.ok)throw Error('Bike startup recording unavailable');return r.arrayBuffer();}).then(b=>ctx.decodeAudioData(b));this.startRecordingCache.set(url,pending);pending.catch(()=>this.startRecordingCache.delete(url));}pending.then(buffer=>{if(this.startGeneration!==generation||this.engineLoadVersion!==version||!this.pageActive||this.muted)return;const source=ctx.createBufferSource();source.buffer=buffer;source.connect(ctx.destination);this.startSource=source;this.engineStartUntil=ctx.currentTime+buffer.duration;source.onended=()=>{source.disconnect();if(this.startSource===source)this.startSource=null;};source.start();}).catch(()=>{});}
}
