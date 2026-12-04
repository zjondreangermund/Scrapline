// Original CRANK menu composition: an eight-bar minor-key electronic theme.
// All sound is synthesized here; no recordings, songs or third-party services.
export const MUSIC_KEY='crank-menu-music-v1';
export const MENU_SCORE=Object.freeze({bpm:92,chords:[[52,55,59,66],[48,52,55,59],[43,50,54,59],[50,55,57,64],[45,52,55,60],[48,52,55,59],[47,50,54,57],[50,55,57,64]],bass:[40,36,31,38,33,36,35,38],arp:[0,2,1,3,2,1,3,2]});
const frequency=midi=>440*2**((midi-69)/12);
export function musicPreferences(raw){return {enabled:raw?.enabled!==false,volume:Math.max(0,Math.min(1,typeof raw?.volume==='number'&&Number.isFinite(raw.volume)?raw.volume:.25))};}
export class MenuMusic{
 constructor({contextFactory=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)(),storage=globalThis.localStorage,timers=globalThis,onChange=()=>{}}={}){Object.assign(this,{contextFactory,storage,timers,onChange,allowed:true,visible:true,focused:true,muted:false,unlocked:false,playing:false,step:0,voices:new Set()});let raw;try{raw=JSON.parse(storage?.getItem(MUSIC_KEY)||'null');}catch{}this.prefs=musicPreferences(raw);}
 save(){try{this.storage?.setItem(MUSIC_KEY,JSON.stringify(this.prefs));}catch{}this.onChange();}
 setEnabled(value){this.prefs.enabled=!!value;this.save();this.sync();}
 setVolume(value){this.prefs.volume=musicPreferences({volume:value}).volume;this.save();if(this.playing)this.master.gain.setTargetAtTime(this.prefs.volume,this.ctx.currentTime,.06);this.sync();}
 async unlock(){try{this.ctx||=this.contextFactory();if(!this.master){this.master=this.ctx.createGain();this.master.gain.value=0;this.master.connect(this.ctx.destination);}await this.ctx.resume();this.unlocked=true;this.sync();}catch{this.unlocked=false;this.onChange();}}
 context({racing=false,engineTest=false,muted=false,visible=true,focused=true}={}){const allowed=!racing&&!engineTest,changed=allowed!==this.allowed||muted!==this.muted||visible!==this.visible||focused!==this.focused;Object.assign(this,{allowed,muted,visible,focused});if(changed)this.sync();}
 sync(){const wanted=this.unlocked&&this.prefs.enabled&&this.prefs.volume>0&&this.allowed&&!this.muted&&this.visible&&this.focused;if(wanted&&!this.playing)this.start();else if(!wanted&&this.playing)this.stop();this.onChange();}
 start(){this.playing=true;this.master.gain.cancelScheduledValues(this.ctx.currentTime);this.master.gain.setTargetAtTime(this.prefs.volume,this.ctx.currentTime,.15);this.next=this.ctx.currentTime+.06;this.schedule();this.timer=this.timers.setInterval(()=>this.schedule(),100);this.timer?.unref?.();}
 tone(midi,at,duration,gain=.05,type='sine'){if(this.voices.size>=48)return;const source=this.ctx.createOscillator(),envelope=this.ctx.createGain();source.type=type;source.frequency.setValueAtTime(frequency(midi),at);envelope.gain.setValueAtTime(.0001,at);envelope.gain.exponentialRampToValueAtTime(gain,at+Math.min(.12,duration*.2));envelope.gain.exponentialRampToValueAtTime(.0001,at+duration);source.connect(envelope);envelope.connect(this.master);this.voices.add(source);source.onended=()=>{this.voices.delete(source);source.disconnect();envelope.disconnect();};source.start(at);source.stop(at+duration+.02);}
 schedule(){if(!this.playing)return;const eighth=60/MENU_SCORE.bpm/2;let steps=0;while(this.next<this.ctx.currentTime+.22&&steps++<16){if(this.next<this.ctx.currentTime-.1)this.next=this.ctx.currentTime+.02;const bar=Math.floor(this.step/8)%MENU_SCORE.chords.length,beat=this.step%8,chord=MENU_SCORE.chords[bar];if(beat===0){for(const midi of chord)this.tone(midi,this.next,eighth*7.8,.035,'triangle');this.tone(MENU_SCORE.bass[bar],this.next,eighth*3.6,.09);}
   if([0,2,3,5,7].includes(beat))this.tone(chord[MENU_SCORE.arp[beat]]+24,this.next,eighth*1.7,.045,'sine');
   if(beat===4)this.tone(MENU_SCORE.bass[bar],this.next,eighth*2.8,.055);
   if(beat%2===0)this.tone(30,this.next,.11,.035,'sine');this.step=(this.step+1)%64;this.next+=eighth;
  }}
 stop(){this.playing=false;this.timers.clearInterval(this.timer);this.timer=null;if(!this.ctx)return;this.master.gain.cancelScheduledValues(this.ctx.currentTime);this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.015);for(const voice of this.voices){try{voice.stop(this.ctx.currentTime+.06);}catch{}}}
 destroy(){this.stop();this.ctx?.close?.();}
}
export function bindMenuMusic({doc=document,win=window,getState=()=>({})}={}){
 const toggle=doc.getElementById('menu-music-toggle'),volume=doc.getElementById('menu-music-volume'),status=doc.getElementById('menu-music-status');
 const music=new MenuMusic({storage:win.localStorage,onChange:()=>{if(!toggle)return;toggle.textContent=music.prefs.enabled?'MUSIC ON':'MUSIC OFF';toggle.setAttribute('aria-pressed',String(music.prefs.enabled));volume.value=String(Math.round(music.prefs.volume*100));status.textContent=music.muted?'Muted by Sound Off':!music.prefs.enabled?'Music off':!music.unlocked?'Plays after your first tap':music.allowed?'Original CRANK menu theme':'Music pauses for driving and engine tests';}});
 let focused=true;const update=()=>music.context({...getState(),visible:!doc.hidden,focused});
 const gesture=()=>{if(music.prefs.enabled&&!music.unlocked)music.unlock();};doc.addEventListener('pointerdown',gesture,{passive:true});doc.addEventListener('keydown',gesture);
 toggle?.addEventListener('click',()=>{music.setEnabled(!music.prefs.enabled);if(music.prefs.enabled)music.unlock();});volume?.addEventListener('input',()=>{music.setVolume(Number(volume.value)/100);if(music.prefs.enabled)music.unlock();});
 doc.addEventListener('visibilitychange',update);win.addEventListener('blur',()=>{focused=false;update();});win.addEventListener('focus',()=>{focused=true;update();});win.addEventListener('pagehide',()=>{focused=false;update();});win.addEventListener('pageshow',()=>{focused=true;update();});music.onChange();update();return {music,update};
}
