import {createMusicStore,trackKey,readMusicPrefs,saveMusicPrefs,nextMusicIndex} from './phoneMusicStorage.js';
// User-selected audio stays on this device. No upload, streaming, or cloud save.
export function playlistAllowed({wanted,racing,testing,muted,hidden}){return !!wanted&&!racing&&!testing&&!muted&&!hidden;}
export function appendTracks(existing,picked){const seen=new Set(existing.map(trackKey)),out=[...existing];for(const file of picked){const id=trackKey(file);if(!seen.has(id)){seen.add(id);out.push(file);}}return out;}
export const LOBBY_MUSIC_VOLUME=.35;
export function formatMusicTime(seconds){const s=Number.isFinite(seconds)?Math.max(0,Math.floor(seconds)):0;return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
export function installPhonePlaylist(doc=document,{store=createMusicStore(),getBlocked=()=>false}={}){
 const deck=doc.getElementById('quick-stereo'),nav=doc.getElementById('lobby-nav'),install=doc.getElementById('install-crank');if(!deck||!nav||!install)return null;
 // Detach the stereo from the header/build badge so mobile header layout, clipping,
 // and stacking contexts cannot hide it. Keep it as a fixed dashboard overlay.
 doc.body.appendChild(deck);
 // Minimize the stereo into a small top-edge music icon so it never blocks garage controls.
 const stereoDock=doc.createElement('button');stereoDock.type='button';stereoDock.id='stereo-dock-toggle';stereoDock.textContent='♫';stereoDock.setAttribute('aria-label','Show CRANK stereo');stereoDock.title='Show music controls';doc.body.append(stereoDock);
 const minimizeButton=doc.createElement('button');minimizeButton.type='button';minimizeButton.id='stereo-minimize';minimizeButton.textContent='−';minimizeButton.setAttribute('aria-label','Minimize stereo');minimizeButton.title='Minimize stereo';
 const setMinimized=minimized=>{deck.classList.toggle('stereo-minimized',!!minimized);stereoDock.hidden=!minimized;stereoDock.setAttribute('aria-expanded',String(!minimized));try{doc.defaultView.localStorage.setItem('crank-stereo-minimized',minimized?'1':'0');}catch{}};
 stereoDock.addEventListener('click',()=>setMinimized(false));
 // The lobby gets one simple library action; playback lives on the dashboard head unit.
 const addButton=doc.createElement('button');addButton.type='button';addButton.id='lobby-add-music';addButton.textContent='+ ADD MUSIC';install.insertAdjacentElement('afterend',addButton);
 const section=doc.createElement('div');section.className='stereo-expanded-controls';section.setAttribute('aria-label','Stereo controls');
 section.innerHTML='<div class="stereo-track-controls"><button type="button" data-music="prev" aria-label="Previous song">PREV</button><button type="button" data-music="toggle">PLAY</button><button type="button" data-music="next" aria-label="Next song">NEXT</button><label>VOLUME <input data-music-volume type="range" min="0" max="100" value="35" aria-label="Music volume"></label></div><label class="music-seek-label">TRACK POSITION <input data-music-seek type="range" min="0" max="0" step=".1" value="0" disabled aria-label="Song position"><span data-music-time>0:00 / 0:00</span></label><select aria-label="Playlist tracks" style="max-width:100%;width:100%"></select><div class="music-actions"><button type="button" data-music="shuffle">SHUFFLE OFF</button><button type="button" data-music="repeat">REPEAT ALL</button><button type="button" data-music="remove">REMOVE SONG</button><button type="button" data-music="clear">CLEAR</button></div><p role="status" data-music-status>Loading saved playlist…</p>';
 const eq=doc.createElement('details');eq.className='stereo-eq-dropdown';eq.innerHTML='<summary>♫ EQUALIZER / SOUND TUNING</summary><div class="stereo-eq-body"><div class="stereo-control"><label>SUBWOOFER / BASS <input data-dsp="bass" type="range" min="-12" max="12" value="3"><span data-dsp-value="bass">+3 dB</span></label><label>MASTER GAIN <input data-dsp="gain" type="range" min="0" max="100" value="80"><span data-dsp-value="gain">80%</span></label></div><div class="stereo-eq">'+[['60','SUB'],['250','LOW'],['1000','MID'],['4000','HIGH'],['12000','TREBLE']].map(([f,n])=>'<label>'+n+'<input data-band="'+f+'" type="range" min="-12" max="12" value="0"><span data-band-value="'+f+'">0 dB</span></label>').join('')+'</div><div class="music-actions"><button type="button" data-preset="standard">STANDARD EARBUDS</button><button type="button" data-preset="bass">BASS-CAPABLE</button><button type="button" data-preset="rock">ROCK</button><button type="button" data-preset="hiphop">HIP-HOP</button><button type="button" data-preset="electronic">ELECTRONIC</button><button type="button" data-preset="flat">FLAT</button><button type="button" data-preset="reset">RESET</button></div></div>';
 const popup=deck.querySelector('.stereo-popup');if(!popup)return null;
 const face=deck.querySelector('.stereo-face');face?.append(minimizeButton);minimizeButton.addEventListener('click',()=>setMinimized(true));let startMinimized=false;try{startMinimized=doc.defaultView.localStorage.getItem('crank-stereo-minimized')==='1';}catch{}setMinimized(startMinimized);face?.addEventListener('click',event=>{if(event.target.closest('button,details,summary'))return;const playlistDetails=face.querySelector('details');if(playlistDetails)playlistDetails.open=!playlistDetails.open;});
 popup.replaceChildren(section,eq);
 const input=doc.createElement('input');input.id='phone-music-files';input.type='file';input.accept='audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac';input.multiple=true;input.hidden=true;input.setAttribute('aria-label','Choose music files');doc.body.append(input);
 addButton.addEventListener('click',()=>input.click());
 const style=doc.createElement('style');style.textContent=`
 #lobby-add-music{margin-left:8px;padding:8px 12px;background:#e8a650;color:#101820;border:1px solid #ffd18a;border-radius:3px;font-size:10px;font-weight:950;letter-spacing:.1em}
 #quick-stereo{position:fixed!important;z-index:99999!important;right:18px;bottom:18px;top:auto;left:auto;width:min(310px,calc(100vw - 24px));display:block!important;border:1px solid #78838a;border-radius:7px;padding:7px;background:linear-gradient(145deg,#59636a,#151c22 28%,#080d12 72%);box-shadow:0 12px 34px #000b,inset 0 1px #ffffff55;color:#eef3f4}
 #quick-stereo .stereo-face{display:grid;grid-template-columns:minmax(0,1fr) repeat(4,34px);align-items:center;gap:5px}
 #quick-stereo.stereo-minimized{display:none!important}
 #stereo-dock-toggle{position:fixed;top:max(10px,env(safe-area-inset-top));right:10px;z-index:100001;width:38px;height:38px;border:1px solid #d4a15c;border-radius:50%;background:linear-gradient(145deg,#313d45,#101820);color:#f3c27c;font-size:22px;font-weight:900;box-shadow:0 4px 14px #0009}
 #stereo-dock-toggle[hidden]{display:none!important}
 #stereo-minimize{font-size:19px!important;line-height:1;padding:0}
 #quick-stereo .stereo-screen{min-width:0;display:flex;justify-content:space-between;gap:5px;align-items:center;padding:10px 9px;background:linear-gradient(90deg,#07110c,#14251a);border:1px solid #334b3b;color:#a6f0a8;font:700 10px ui-monospace,monospace;text-shadow:0 0 7px #6dff8b66;letter-spacing:.06em}
 #quick-stereo .stereo-screen span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 #quick-stereo .stereo-screen small{color:#e4b66c}
 #quick-stereo button{background:linear-gradient(#59646b,#202a31);border:1px solid #87939a;border-radius:4px;color:#f5f7f8;font-size:10px;font-weight:900;min-height:34px}
 #quick-stereo details{grid-column:1/-1}
 #quick-stereo details>summary{list-style:none;text-align:center;padding:7px;margin-top:5px;border-top:1px solid #56616a;color:#e7b86f;font-size:9px;font-weight:900;letter-spacing:.13em;cursor:pointer}
 #quick-stereo details>summary::-webkit-details-marker{display:none}
 #quick-stereo .stereo-popup{position:fixed;top:auto;right:10px;bottom:calc(max(10px,env(safe-area-inset-bottom)) + 94px);z-index:100000;width:min(290px,calc(100vw - 20px));display:grid;gap:8px;padding:9px 10px;max-height:min(65dvh,520px);overflow:auto;border:1px solid #536474;border-radius:8px;background:#101c28fa;box-shadow:0 8px 24px #000b}
 #quick-stereo .stereo-expanded-controls{display:grid;gap:8px}#quick-stereo audio{display:none}
 #quick-stereo .stereo-track-controls{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
 #quick-stereo .stereo-track-controls label{grid-column:1/-1;color:#c5d0d5;font-size:9px}
 #quick-stereo input[type=range]{width:100%;accent-color:#e8ad5f;touch-action:pan-y}
 #quick-stereo select{width:100%;padding:8px;background:#101a21;color:#edf3f5;border:1px solid #56636d;border-radius:3px}
 #quick-stereo .music-actions{display:flex;flex-wrap:wrap;gap:5px}
 #quick-stereo .music-actions button{flex:1 1 40%;padding:7px}
 #quick-stereo [data-music-status],#quick-stereo .stereo-eq-dropdown{font-size:9px;color:#aebbc4}
 #quick-stereo .stereo-eq-dropdown>summary{padding:9px;background:#18252d;border:1px solid #596873;border-radius:4px;color:#f1bf77;font-weight:900;letter-spacing:.08em;cursor:pointer}
 #quick-stereo .stereo-eq-body{display:grid;gap:9px;padding:10px 3px}
 #quick-stereo .stereo-control{display:grid;grid-template-columns:1fr 1fr;gap:8px}
 #quick-stereo .stereo-control label{display:grid;gap:5px;color:#c5d0d5;font-size:9px}
 #quick-stereo .stereo-eq{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px}
 #quick-stereo .stereo-eq label{display:grid;gap:5px;text-align:center;color:#c5d0d5;font-size:8px}
 #quick-stereo .stereo-eq input{height:88px;writing-mode:vertical-lr;direction:rtl;appearance:slider-vertical;width:100%;margin:auto}
 @media(max-width:700px){#quick-stereo{right:10px;bottom:max(10px,env(safe-area-inset-bottom));width:min(290px,calc(100vw - 20px))}#lobby-add-music{font-size:9px;padding:7px 8px}}
 .editor-open #quick-stereo{display:block!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important}
 .in-race #quick-stereo{display:none!important}
 .in-race #stereo-dock-toggle{display:none!important}
 `;doc.head.append(style);
 const musicTitle=doc.createElement('h3');musicTitle.textContent='YOUR MUSIC';section.insertBefore(musicTitle,section.firstChild);
 const dspPrefsKey='crank-stereo-dsp-v2',dspDefaults={bass:0,gain:75,bands:{60:0,250:0,1000:0,4000:0,12000:0}};
 let dspPrefs;try{dspPrefs={...dspDefaults,...JSON.parse(doc.defaultView.localStorage.getItem(dspPrefsKey)||'{}')};dspPrefs.bands={...dspDefaults.bands,...(dspPrefs.bands||{})};}catch{dspPrefs={...dspDefaults,bands:{...dspDefaults.bands}};}
 let audioCtx=null,sourceNode=null,masterNode=null,filters=[];
 function buildDSP(audio){const Ctx=doc.defaultView.AudioContext||doc.defaultView.webkitAudioContext;if(!Ctx)return;try{audioCtx=audioCtx||new Ctx();if(sourceNode)return;sourceNode=audioCtx.createMediaElementSource(audio);const freqs=[45,60,250,1000,4000,12000];filters=freqs.map((freq,i)=>{const f=audioCtx.createBiquadFilter();f.type=i===0?'lowshelf':i===5?'highshelf':i===1?'peaking':'peaking';f.frequency.value=freq;f.Q.value=i===0?0.7:1;return f;});masterNode=audioCtx.createGain();sourceNode.connect(filters[0]);for(let i=0;i<filters.length-1;i++)filters[i].connect(filters[i+1]);filters.at(-1).connect(masterNode);masterNode.connect(audioCtx.destination);applyDSP();}catch(err){console.warn('CRANK stereo DSP unavailable',err);}}
 function applyDSP(){if(!audioCtx||!masterNode)return;const now=audioCtx.currentTime;const bass=Math.max(-12,Math.min(12,Number(dspPrefs.bass)||0));const values=[bass,...[60,250,1000,4000,12000].map(f=>Math.max(-12,Math.min(12,Number(dspPrefs.bands?.[f])||0)))];filters.forEach((f,i)=>f.gain.setTargetAtTime(values[i],now,.04));const maxBoost=Math.max(0,...values);const headroom=Math.pow(10,-maxBoost/20);const output=Math.max(0,Math.min(1,(Number(dspPrefs.gain)||0)/100))*headroom;masterNode.gain.setTargetAtTime(output,now,.04);}
 function saveDSP(){try{doc.defaultView.localStorage.setItem(dspPrefsKey,JSON.stringify(dspPrefs));}catch{}applyDSP();}
 function renderDSPControls(){eq.querySelectorAll('[data-dsp]').forEach(el=>{el.value=String(dspPrefs[el.dataset.dsp]??dspDefaults[el.dataset.dsp]);const out=eq.querySelector('[data-dsp-value="'+el.dataset.dsp+'"]');if(out)out.textContent=el.dataset.dsp==='gain'?el.value+'%':(Number(el.value)>0?'+':'')+el.value+' dB';});eq.querySelectorAll('[data-band]').forEach(el=>{el.value=String(dspPrefs.bands?.[el.dataset.band]??0);const out=eq.querySelector('[data-band-value="'+el.dataset.band+'"]');if(out)out.textContent=(Number(el.value)>0?'+':'')+el.value+' dB';});}
 eq.querySelectorAll('[data-dsp]').forEach(el=>el.addEventListener('input',()=>{dspPrefs[el.dataset.dsp]=Number(el.value);renderDSPControls();saveDSP();}));
 eq.querySelectorAll('[data-band]').forEach(el=>el.addEventListener('input',()=>{dspPrefs.bands={...dspPrefs.bands,[el.dataset.band]:Number(el.value)};renderDSPControls();saveDSP();}));
 const presets={standard:{bass:0,gain:75,bands:{60:0,250:0,1000:0,4000:1,12000:1}},bass:{bass:3,gain:70,bands:{60:2,250:1,1000:0,4000:1,12000:1}},flat:{bass:0,gain:75,bands:{60:0,250:0,1000:0,4000:0,12000:0}},rock:{bass:3,gain:68,bands:{60:3,250:1,1000:-1,4000:2,12000:2}},hiphop:{bass:4,gain:65,bands:{60:4,250:2,1000:-1,4000:1,12000:1}},electronic:{bass:3,gain:65,bands:{60:3,250:0,1000:1,4000:2,12000:3}}};
 eq.querySelectorAll('[data-preset]').forEach(btn=>btn.addEventListener('click',()=>{const p=btn.dataset.preset;dspPrefs=p==='reset'?{...dspDefaults,bands:{...dspDefaults.bands}}:{...presets[p],bands:{...presets[p].bands}};renderDSPControls();saveDSP();}));
 renderDSPControls();
  const volume=section.querySelector('[data-music-volume]'),list=section.querySelector('select'),status=section.querySelector('[data-music-status]'),toggle=section.querySelector('[data-music=toggle]');
 const audio=doc.createElement('audio');audio.preload='metadata';section.append(audio);audio.addEventListener('play',()=>{buildDSP(audio);audioCtx?.resume?.();});
 let prefs=readMusicPrefs(),tracks=[],index=0,url=null,wanted=false,allowed=false,revision=0,loading=true,storageError='',pendingSeek=0,lastSave=0,writeChain=Promise.resolve(),flags={racing:false,testing:false,muted:false,hidden:doc.hidden};
 const quickToggle=deck?.querySelector('.stereo-face [data-music=toggle]'),quickStatus=deck?.querySelector('[data-music-title]'),quickCount=deck?.querySelector('[data-music-count]'),details=deck?.querySelector('.stereo-face details'),quickVolume=null,quickList=null,quickNotice=null;
 const roots=[section,deck].filter(Boolean),shufflePlayed=new Set(),seeks=roots.flatMap(root=>Array.from(root.querySelectorAll('[data-music-seek]'))),times=roots.flatMap(root=>Array.from(root.querySelectorAll('[data-music-time]')));
 function blocked(){return flags.racing||flags.testing||flags.muted||flags.hidden||doc.hidden||getBlocked();}
 function canPlay(){return !loading&&wanted&&tracks.length>0&&!blocked();}
 function silence(){audio.muted=true;audio.pause();}
 function drawSeek(){const duration=Number.isFinite(audio.duration)&&audio.duration>0?audio.duration:0,current=duration?Math.min(duration,position()):0;for(const slider of seeks){slider.disabled=!duration||!tracks.length||loading||flags.racing;slider.max=String(duration);slider.value=String(current);}for(const label of times)label.textContent=formatMusicTime(current)+' / '+formatMusicTime(duration);}
 function seekTo(value){if(loading||!tracks.length||flags.racing||!Number.isFinite(audio.duration)||audio.duration<=0)return;const target=Math.max(0,Math.min(audio.duration,Number(value)||0));try{pendingSeek=0;audio.currentTime=target;drawSeek();savePrefs();}catch{}}
 function tell(message){status.textContent=message+(storageError?' · '+storageError:'');}
 function draw(){toggle.textContent=wanted?'PAUSE':'PLAY';if(quickToggle){quickToggle.textContent=wanted?'Ⅱ':'▶';quickToggle.setAttribute('aria-label',wanted?'Pause music':'Play music');}if(quickStatus){quickStatus.textContent=loading?'LOADING…':tracks[index]?.name||'PHONE MUSIC';quickStatus.title=tracks[index]?.name||'Phone music';}if(quickCount)quickCount.textContent=tracks.length?(index+1)+'/'+tracks.length:'0';
 for(const root of roots)for(const b of root.querySelectorAll('button[data-music]')){const action=b.dataset.music;b.disabled=loading||(!tracks.length&&['prev','next','remove','clear'].includes(action));if(action==='shuffle'){b.textContent='SHUFFLE '+(prefs.shuffle?'ON':'OFF');b.setAttribute('aria-pressed',String(prefs.shuffle));}if(action==='repeat')b.textContent='REPEAT '+prefs.repeat.toUpperCase();}input.disabled=loading;}
 function rebuild(){for(const menu of [list,quickList]){if(!menu)continue;menu.replaceChildren(...tracks.map((file,i)=>{const o=doc.createElement('option');o.value=String(i);o.textContent=file.name;return o;}));menu.value=String(index);menu.disabled=!tracks.length||loading;}draw();}
 function position(){return pendingSeek|| (Number.isFinite(audio.currentTime)?audio.currentTime:0);}
 function savePrefs(){if(loading)return;prefs={...prefs,track:tracks[index]?trackKey(tracks[index]):'',position:tracks.length?position():0};saveMusicPrefs(prefs);}
 function persist(){const snapshot=tracks.slice();writeChain=writeChain.catch(()=>{}).then(()=>snapshot.length?store.save(snapshot):store.clear()).then(()=>{storageError='';tell(tracks.length?(index+1)+' / '+tracks.length+' · '+tracks[index].name:'No tracks selected');},()=>{storageError='Could not save music on this device. Storage may be full or unavailable.';tell(tracks.length?(index+1)+' / '+tracks.length+' · '+tracks[index].name:'No tracks selected');});return writeChain;}
 function sync(){draw();drawSeek();if(!canPlay()){if(allowed){allowed=false;revision++;savePrefs();}silence();return;}audio.muted=false;if(allowed&&!audio.paused)return;if(allowed)return;allowed=true;const gen=++revision;try{Promise.resolve(audio.play()).then(()=>{if(!canPlay())silence();}).catch(()=>{if(gen===revision){allowed=false;if(!blocked()){wanted=false;draw();tell('Tap PLAY to resume, or choose a supported audio file.');}silence();}});}catch{wanted=false;allowed=false;silence();draw();}}
 function release(){silence();pendingSeek=0;audio.removeAttribute('src');audio.load();if(url)URL.revokeObjectURL(url);url=null;allowed=false;revision++;}
 function select(i,seek=0){if(!tracks.length)return;release();index=(i+tracks.length)%tracks.length;if(prefs.shuffle)shufflePlayed.add(trackKey(tracks[index]));pendingSeek=Math.max(0,seek);url=URL.createObjectURL(tracks[index]);audio.src=url;list.value=String(index);if(quickList)quickList.value=String(index);tell((index+1)+' / '+tracks.length+' · '+tracks[index].name);savePrefs();sync();}
 function add(){if(!loading)input.click();}
 input.addEventListener('change',()=>{const picked=Array.from(input.files||[]);input.value='';if(!picked.length||loading)return;const first=!tracks.length;tracks=appendTracks(tracks,picked);rebuild();if(first)select(0);else tell((index+1)+' / '+tracks.length+' · '+tracks[index].name);persist();savePrefs();try{globalThis.navigator?.storage?.persist?.()?.catch?.(()=>{});}catch{}});
 function togglePlay(){if(loading)return;if(!tracks.length){add();return;}wanted=!wanted;sync();savePrefs();}
 function clear(){if(loading)return;wanted=false;release();tracks=[];index=0;shufflePlayed.clear();rebuild();tell('No tracks selected');savePrefs();persist();sync();}
 function remove(){if(loading||!tracks.length)return;const removed=index;tracks.splice(removed,1);if(!tracks.length){clear();return;}index=Math.min(removed,tracks.length-1);rebuild();select(index);persist();}
 function advance(ended=false){let next;if(prefs.shuffle&&tracks.length&&!(ended&&prefs.repeat==='one')){let choices=tracks.map((f,i)=>i).filter(i=>!shufflePlayed.has(trackKey(tracks[i])));if(!choices.length&&(!ended||prefs.repeat!=='off')){shufflePlayed.clear();shufflePlayed.add(trackKey(tracks[index]));choices=tracks.map((f,i)=>i).filter(i=>i!==index);if(!choices.length)choices=[index];}next=choices.length?choices[Math.floor(Math.random()*choices.length)]:-1;}else next=nextMusicIndex(index,tracks.length,{shuffle:prefs.shuffle,repeat:prefs.repeat,ended});if(next<0){wanted=false;allowed=false;pendingSeek=0;try{audio.currentTime=0;}catch{}sync();savePrefs();}else select(next);}
 function setVolume(value){const level=Math.max(0,Math.min(1,Number(value)||0));audio.volume=level;prefs.volume=level;volume.value=String(Math.round(level*100));if(quickVolume)quickVolume.value=volume.value;}
 const actions={add,prev:()=>select(index-1),toggle:togglePlay,next:()=>advance(),clear,remove,shuffle:()=>{prefs.shuffle=!prefs.shuffle;shufflePlayed.clear();if(prefs.shuffle&&tracks[index])shufflePlayed.add(trackKey(tracks[index]));savePrefs();draw();},repeat:()=>{prefs.repeat={all:'one',one:'off',off:'all'}[prefs.repeat];savePrefs();draw();}};
 for(const root of roots)for(const button of root.querySelectorAll('button[data-music]'))button.onclick=actions[button.dataset.music];
 for(const menu of [list,quickList])if(menu)menu.onchange=()=>{if(!loading)select(Number(menu.value));};
 for(const slider of [volume,quickVolume])if(slider)slider.oninput=()=>{setVolume(Number(slider.value)/100);savePrefs();};
 for(const slider of seeks){slider.addEventListener('input',()=>seekTo(slider.value));slider.addEventListener('change',()=>seekTo(slider.value));}
 for(const event of ['play','playing'])audio.addEventListener(event,()=>{if(!canPlay())silence();});
 audio.addEventListener('loadedmetadata',()=>{if(pendingSeek){try{audio.currentTime=Math.min(pendingSeek,Number.isFinite(audio.duration)?Math.max(0,audio.duration-.1):pendingSeek);pendingSeek=0;}catch{}}drawSeek();});
 for(const event of ['durationchange','seeked','emptied'])audio.addEventListener(event,drawSeek);
 audio.addEventListener('timeupdate',()=>{drawSeek();const now=Date.now();if(now-lastSave>=2000){lastSave=now;savePrefs();}});
 audio.addEventListener('ended',()=>{if(canPlay())advance(true);});
 audio.addEventListener('error',()=>{if(url){wanted=false;allowed=false;audio.pause();draw();tell('This audio format could not be played. Choose another track.');}});
 doc.addEventListener('visibilitychange',()=>{savePrefs();flags.hidden=doc.hidden;sync();});
 globalThis.addEventListener?.('pagehide',()=>{savePrefs();flags.hidden=true;sync();});
 if(deck){deck.hidden=false;}
 setVolume(prefs.volume);silence();draw();drawSeek();
 store.load().then(files=>{tracks=files;index=Math.max(0,tracks.findIndex(f=>trackKey(f)===prefs.track));const seek=tracks[index]&&trackKey(tracks[index])===prefs.track?prefs.position:0;loading=false;rebuild();if(tracks.length)select(index,seek);else tell('No tracks selected');},()=>{loading=false;storageError='Saved music is unavailable; new songs may only play this session.';rebuild();tell('No tracks selected');});
 // A fresh login restores the list and seek, but starts paused until a user gesture.
 return {update(next){const merged={...flags,...next};if(Object.keys(merged).every(k=>merged[k]===flags[k])){if(blocked()&&(!audio.paused||!audio.muted))silence();return;}const returning=flags.racing&&!merged.racing;flags=merged;if(flags.racing){silence();if(details)details.open=false;}if(returning){setVolume(LOBBY_MUSIC_VOLUME);savePrefs();}sync();}};
}
