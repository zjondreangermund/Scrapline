// The player's RaceAudio and its profile remain unchanged. A single quiet
// opponent voice uses the same combustion processor on the player's context.
import {driveShift} from './driveShift.js';
import {shiftEffectPcm} from './gearClick.js';
export class RivalAudio {
 constructor(owner,profile){this.owner=owner;this.profile=profile;this.muted=false;this.pageActive=true;this.generation=0;this.shiftUntil=0;}
 get ctx(){return this.owner.ctx;}
 async prepare(){
  const ctx=this.ctx;if(this.node||this.loading||this.failed||!ctx?.audioWorklet||!this.profile?.synthesis||typeof AudioWorkletNode==='undefined')return;
  const version=this.generation;this.loading=true;
  try{
   await this.owner.loadSample(); // primary registers the existing worklet
   if(version!==this.generation||this.ctx!==ctx)return;
   if(!this.owner.synthNode)await ctx.audioWorklet.addModule(new URL('./combustionWorklet.js',import.meta.url));
   if(version!==this.generation)return;
   const node=new AudioWorkletNode(ctx,'scrapline-combustion',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1],processorOptions:{config:this.profile.synthesis}});
   const gain=ctx.createGain();gain.gain.value=0;let spatial=null;try{if(ctx.createPanner){spatial=ctx.createPanner();spatial.panningModel='HRTF';spatial.rolloffFactor=0;spatial.positionX.value=1;spatial.positionZ.value=-2;}}catch{spatial=null;}
   const pan=spatial?null:ctx.createStereoPanner?.();node.connect(gain);const output=spatial||pan;if(output){gain.connect(output);output.connect(ctx.destination);if(pan)pan.pan.value=.45;}else gain.connect(ctx.destination);
   this.node=node;this.outputBus=gain;this.pan=pan;this.spatial=spatial;
  }catch{this.failed=true; /* unsupported audio: preserve player engine */ }
  finally{this.loading=false;}
 }
 beginStaging(){this.shiftUntil=0;this.prepare();}
 tick(rpm,throttle,active,speed=0,separation=0,position=null){
  if(!this.node){if(active)this.prepare();return;}
  const now=this.ctx.currentTime,live=active&&this.pageActive&&!this.muted&&!this.owner.muted&&this.owner.pageActive;
  const torque=1; // Shift timing lives on the audio thread, as for the player.
  const level=live?.42*torque:0;
  this.node.parameters.get('rpm').setTargetAtTime(Math.max(0,rpm||0),now,.10);
  this.node.parameters.get('throttle').setTargetAtTime(Math.max(0,Math.min(1,throttle||0))*torque,now,.08);
  this.node.parameters.get('level').setTargetAtTime(level,now,.06);
  const spatial=rivalSpatial(position,separation);
  if(this.spatial){const p=position&&[position.x,position.y,position.z].every(Number.isFinite)?position:{x:1,y:0,z:-2};this.spatial.positionX.setTargetAtTime(p.x,now,.09);this.spatial.positionY.setTargetAtTime(p.y,now,.09);this.spatial.positionZ.setTargetAtTime(p.z,now,.09);}else this.pan?.pan.setTargetAtTime?.(spatial.pan,now,.09);
  this.outputBus.gain.setTargetAtTime(live?.28*spatial.gain:0,now,.12);
 }
 gearChange(from,to,fast=false){
  if(!this.node||this.muted||!this.pageActive||this.owner.muted||!this.owner.pageActive)return;
  const ctx=this.ctx;this.shiftUntil=ctx.currentTime+.12;
  const engineShift=driveShift(from,to,fast);if(engineShift)this.node.port.postMessage({type:"shift",...engineShift});
  if(this.click)return;
  {const pcm=shiftEffectPcm(ctx.sampleRate,this.profile?.synthesis?.turbo||0,{toRpm:to,cylinders:this.profile?.synthesis?.cylinders||4,duration:fast?.075:.17});this.clickBuffer=ctx.createBuffer(1,pcm.length,ctx.sampleRate);this.clickBuffer.getChannelData(0).set(pcm);}
  const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=this.clickBuffer;gain.gain.value=.45;source.connect(gain);gain.connect(this.outputBus);this.click=source;
  source.onended=()=>{source.disconnect();gain.disconnect();if(this.click===source)this.click=null;};source.start();
 }
 tyreSqueal(){} // never duplicate the player's tyre/wind loops
 stop(){if(this.node)this.tick(1100,0,false);if(this.click){try{this.click.stop();}catch{}this.click=null;}}
 clearEngine(){this.generation++;this.stop();if(this.click){try{this.click.stop();}catch{}this.click=null;}this.node?.port.postMessage({type:'dispose'});this.node?.disconnect();this.node?.port.close?.();this.outputBus?.disconnect();this.pan?.disconnect();this.spatial?.disconnect();this.node=this.outputBus=this.pan=this.spatial=null;}
}

// Camera-relative stereo positioning with smooth distance falloff; preserves the approved player engine mix.
export function rivalSpatial(position,separation=0){if(!position||![position.x,position.y,position.z].every(Number.isFinite))return {pan:.45,gain:1/(1+Math.abs(separation)/30)};const distance=Math.hypot(position.x,position.y,position.z);return {pan:Math.max(-1,Math.min(1,position.x/Math.max(4,Math.hypot(position.x,position.z)))),gain:1/(1+distance/30)};}
