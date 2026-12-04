// User-selected audio stays on this device. No upload, streaming, or cloud save.
export function playlistAllowed({wanted,racing,testing,muted,hidden}){return !!wanted&&!racing&&!testing&&!muted&&!hidden;}
export function appendTracks(existing,picked){const key=f=>JSON.stringify([f.name,f.size,f.lastModified]);const seen=new Set(existing.map(key)),out=[...existing];for(const file of picked){const id=key(file);if(!seen.has(id)){seen.add(id);out.push(file);}}return out;}
export function installPhonePlaylist(doc=document){
 const panel=doc.getElementById('lobby-settings'),deck=doc.getElementById('quick-stereo');if(!panel)return null;
 const section=doc.createElement('section');section.setAttribute('aria-label','Phone music');
 section.innerHTML='<h3>PHONE MUSIC</h3><p>Select multiple songs or use ADD MUSIC repeatedly. New songs are added to your playlist. Files stay on this device; select them again after reopening the game.</p><input id="phone-music-files" type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac" multiple aria-label="Choose music files"><div class="music-actions"><button type="button" data-music="add">+ ADD MUSIC</button><button type="button" data-music="prev">PREV</button><button type="button" data-music="toggle">PLAY</button><button type="button" data-music="next">NEXT</button><button type="button" data-music="clear">CLEAR</button></div><label>Music volume <input type="range" min="0" max="100" value="35" aria-label="Music volume"></label><p role="status" data-music-status>No tracks selected</p><select aria-label="Playlist tracks" style="max-width:100%;width:100%"></select>';
 panel.append(section);
 const input=section.querySelector('input[type=file]'),volume=section.querySelector('input[type=range]'),list=section.querySelector('select'),status=section.querySelector('[data-music-status]'),toggle=section.querySelector('[data-music=toggle]');
 const audio=doc.createElement('audio');audio.preload='metadata';audio.volume=.35;section.append(audio);
 let tracks=[],index=0,url=null,wanted=false,allowed=false,revision=0,flags={racing:false,testing:false,muted:false,hidden:doc.hidden};
 const quickToggle=deck?.querySelector('[data-music=toggle]'),quickStatus=deck?.querySelector('[data-music-title]'),quickCount=deck?.querySelector('[data-music-count]'),details=deck?.querySelector('details'),quickVolume=deck?.querySelector('input[type=range]'),quickList=deck?.querySelector('select');
 function draw(){toggle.textContent=wanted?'PAUSE':'PLAY';if(quickToggle){quickToggle.textContent=wanted?'Ⅱ':'▶';quickToggle.setAttribute('aria-label',wanted?'Pause music':'Play music');}if(quickStatus){quickStatus.textContent=tracks[index]?.name||'PHONE MUSIC';quickStatus.title=tracks[index]?.name||'Phone music';}if(quickCount)quickCount.textContent=tracks.length?(index+1)+'/'+tracks.length:'0';}
 function rebuild(){for(const menu of [list,quickList]){if(!menu)continue;menu.replaceChildren(...tracks.map((file,i)=>{const o=doc.createElement('option');o.value=String(i);o.textContent=file.name;return o;}));menu.value=String(index);}draw();}
 function sync(){draw();const next=playlistAllowed({...flags,wanted})&&tracks.length>0;if(!next){if(allowed){allowed=false;revision++;}if(!audio.paused)audio.pause();return;}if(allowed)return;allowed=true;const gen=++revision;try{Promise.resolve(audio.play()).catch(()=>{if(gen===revision){wanted=false;allowed=false;draw();status.textContent='Tap PLAY to resume, or choose a supported audio file.';}});}catch{wanted=false;allowed=false;draw();}}
 function release(){audio.pause();audio.removeAttribute('src');audio.load();if(url)URL.revokeObjectURL(url);url=null;allowed=false;revision++;}
 function select(i){if(!tracks.length)return;release();index=(i+tracks.length)%tracks.length;url=URL.createObjectURL(tracks[index]);audio.src=url;list.value=String(index);if(quickList)quickList.value=String(index);status.textContent=(index+1)+' / '+tracks.length+' · '+tracks[index].name;sync();}
 function add(){input.click();}
 input.addEventListener('change',()=>{const picked=Array.from(input.files||[]);input.value='';if(!picked.length)return;const first=!tracks.length;tracks=appendTracks(tracks,picked);rebuild();if(first)select(0);else status.textContent=(index+1)+' / '+tracks.length+' · '+tracks[index].name;});
 function togglePlay(){if(!tracks.length){add();return;}wanted=!wanted;sync();}
 function clear(){wanted=false;release();tracks=[];index=0;rebuild();status.textContent='No tracks selected';sync();}
 const actions={add,prev:()=>select(index-1),toggle:togglePlay,next:()=>select(index+1),clear};
 for(const root of [section,deck])if(root)for(const button of root.querySelectorAll('button[data-music]'))button.onclick=actions[button.dataset.music];
 for(const menu of [list,quickList])if(menu)menu.onchange=()=>select(Number(menu.value));
 for(const slider of [volume,quickVolume])if(slider)slider.oninput=()=>{audio.volume=Number(slider.value)/100;volume.value=slider.value;if(quickVolume)quickVolume.value=slider.value;};
 audio.addEventListener('ended',()=>{if(wanted)select(index+1);});
 audio.addEventListener('error',()=>{if(url){wanted=false;allowed=false;audio.pause();draw();status.textContent='This audio format could not be played. Choose another track.';}});
 doc.addEventListener('visibilitychange',()=>{flags.hidden=doc.hidden;sync();});
 globalThis.addEventListener?.('pagehide',()=>{flags.hidden=true;sync();});
 if(deck){deck.hidden=false;doc.addEventListener('pointerdown',e=>{if(details?.open&&!deck.contains(e.target))details.open=false;});}
 draw();
 return {update(next){const merged={...flags,...next};if(Object.keys(merged).every(k=>merged[k]===flags[k]))return;flags=merged;if(flags.racing&&details)details.open=false;sync();}};
}
