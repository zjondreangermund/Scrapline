import {PREVIEW_VOICES,limiterIgnition} from './engineSoundVoices.js';
const $=id=>document.getElementById(id);
const groups={bmw:['bmw-grumpy','bmw-original'],raptor:['raptor-truck'],rx7:['rx7-13b'],supra:['supra-2jz']};
const choices=groups[document.body.dataset.sound]||groups.raptor;
for(const id of choices){const option=document.createElement('option');option.value=id;option.textContent=PREVIEW_VOICES[id].label;$('voice').append(option);}
let voice=choices[0];
function limiterRpm(){return PREVIEW_VOICES[voice].limiter;}
function syncVoice(){ $('target').max=limiterRpm();const label=document.querySelector('label[for="target"]');if(label)label.textContent='RPM: idle to '+limiterRpm().toLocaleString();}
syncVoice();
let ctx=null,node=null,running=false,holding=false,target=850,rpm=850,gear=1,shiftLeft=0,frame=0,previous=0,demoAt=null,demoShifted=false,generation=0;
function controls(on){for(const id of ['rev','shift','reset','target'])$(id).disabled=!on;}
function stop(message='Sound stopped.'){
 generation++;running=false;holding=false;demoAt=null;cancelAnimationFrame(frame);
 if(node){node.port.postMessage({type:'dispose'});node.disconnect();node.port.close();node=null;}
 const old=ctx;ctx=null;old?.close().catch(()=>{});
 $('start').disabled=false;$('demo').disabled=false;$('start').textContent='START ENGINE';controls(false);
 $('status').textContent=message;$('limiter').textContent='';rpm=850;target=850;gear=1;shiftLeft=0;$('rpm').textContent='850';$('gear').textContent='1';$('target').value=850;
}
async function start(demo=false){
 $('reference')?.pause();
 if(running){if(!demo){stop();return;}demoAt=performance.now();demoShifted=false;gear=1;rpm=target=850;shiftLeft=0;$('gear').textContent='1';return;}
 const version=++generation;$('start').disabled=true;$('demo').disabled=true;$('status').textContent='Preparing '+PREVIEW_VOICES[voice].label+'…';
 let fresh=null;
 try{
  const Ctor=window.AudioContext||window.webkitAudioContext;if(!Ctor)throw Error('This browser has no audio support.');
  fresh=new Ctor();await fresh.resume();
  if(!fresh.audioWorklet)throw Error('Use a current Chrome or Safari browser for this preview.');
  await fresh.audioWorklet.addModule(new URL('./raptorPreviewWorklet.js',import.meta.url));
  if(version!==generation){await fresh.close();return;}
  ctx=fresh;node=new AudioWorkletNode(ctx,'scrapline-raptor-preview',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1],processorOptions:{voice}});node.connect(ctx.destination);
  running=true;controls(true);$('start').textContent='STOP ENGINE';$('start').disabled=false;$('demo').disabled=false;
  demoAt=demo?performance.now():null;demoShifted=false;previous=performance.now();$('status').textContent=demo?'Playing idle, acceleration, limiter cuts and a gear change.':'Hold to rev, or move the RPM slider. Hold '+limiterRpm().toLocaleString()+' RPM to hear the limiter.';frame=requestAnimationFrame(tick);
 }catch(e){if(fresh&&fresh!==ctx)fresh.close().catch(()=>{});if(version===generation)stop(e.message||'Could not start audio.');}
}
function shift(){
 if(!running)return;if(gear>=PREVIEW_VOICES[voice].gears){$('status').textContent='Top gear. Tap RESET TO 1ST.';return;}
 gear++;rpm=Math.max(850,rpm*.64);shiftLeft=.15;$('gear').textContent=gear;
}
function tick(now){
 if(!running)return;
 const dt=Math.min(.1,(now-previous)/1000);previous=now;
 if(demoAt!==null){
  const t=(now-demoAt)/1000;
  if(t>=14){stop('Demo complete. Start the engine to try it yourself.');return;}
  target=t<1?850:t<5?850+(t-1)/4*(limiterRpm()-850):t<12?limiterRpm():850;
  if(t>=7&&!demoShifted){shift();demoShifted=true;}
 }
 const requested=holding?limiterRpm():target;
 rpm+=(requested-rpm)*(1-Math.exp(-dt*(requested>rpm?5:4)));
 shiftLeft=Math.max(0,shiftLeft-dt);const torque=shiftLeft>0?.09:1;
 const load=(holding?1:Math.max(.04,(target-850)/(limiterRpm()-850)))*torque,at=ctx.currentTime;
 node.parameters.get('rpm').setTargetAtTime(rpm,at,.012);node.parameters.get('throttle').setTargetAtTime(load,at,.012);node.parameters.get('level').setTargetAtTime(.55*torque,at,.006);
 const cut=limiterIgnition(now/1000,rpm,load,limiterRpm())===0;$('rpm').textContent=Math.round(rpm-(cut?110:0)).toLocaleString();$('limiter').textContent=rpm>limiterRpm()-55&&load>.6?'REV LIMITER · IGNITION CUT':'';
 if(holding||demoAt!==null)$('target').value=Math.round(rpm);
 frame=requestAnimationFrame(tick);
}
$('start').addEventListener('click',()=>start(false));$('demo').addEventListener('click',()=>start(true));
$('rev').addEventListener('pointerdown',e=>{if(!running)return;e.preventDefault();demoAt=null;holding=true;$('rev').setPointerCapture(e.pointerId);});
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('rev').addEventListener(event,()=>{holding=false;target=850;$('target').value=850;});
$('rev').addEventListener('contextmenu',e=>e.preventDefault());
$('rev').addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();demoAt=null;holding=true;}});
$('rev').addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='Enter'){holding=false;target=850;$('target').value=850;}});
$('shift').addEventListener('click',()=>{demoAt=null;shift();});
$('reset').addEventListener('click',()=>{demoAt=null;holding=false;gear=1;rpm=target=850;shiftLeft=0;$('target').value=850;$('gear').textContent='1';});
$('target').addEventListener('input',()=>{demoAt=null;holding=false;target=Number($('target').value);});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('Paused while the page is hidden.');});
window.addEventListener('pagehide',()=>stop());
controls(false);
$('voice').addEventListener('change',()=>{const resume=running;stop();voice=$('voice').value;syncVoice();$('status').textContent=PREVIEW_VOICES[voice].label+' selected.';if(resume)start(false);});

$('reference')?.addEventListener('play',()=>stop('Playing the real Ford V8 reference.'));
