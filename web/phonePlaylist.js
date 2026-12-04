// User-selected audio stays on this device. No upload, streaming, or cloud save.
export function playlistAllowed({wanted,racing,testing,muted,hidden}){return !!wanted&&!racing&&!testing&&!muted&&!hidden;}
export function installPhonePlaylist(doc=document){
 const panel=doc.getElementById('lobby-settings');if(!panel)return null;
 const section=doc.createElement('section');section.setAttribute('aria-label','Phone music');
 section.innerHTML='<h3>PHONE MUSIC</h3><p>Choose music saved on your phone. Plays only outside races and engine tests. Files stay on this device; select them again after reopening the game.</p><input id="phone-music-files" type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac" multiple aria-label="Choose music files"><div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0"><button type="button" data-music="prev">PREV</button><button type="button" data-music="toggle">PLAY</button><button type="button" data-music="next">NEXT</button><button type="button" data-music="clear">CLEAR</button></div><label>Music volume <input type="range" min="0" max="100" value="35" aria-label="Music volume"></label><p role="status" data-music-status>No tracks selected</p><select aria-label="Playlist tracks" style="max-width:100%;width:100%"></select>';
 panel.append(section);
 const input=section.querySelector('input[type=file]'), volume=section.querySelector('input[type=range]'), list=section.querySelector('select'), status=section.querySelector('[data-music-status]'), toggle=section.querySelector('[data-music=toggle]');
 const audio=doc.createElement('audio');audio.preload='metadata';audio.volume=.35;section.append(audio);
 let tracks=[],index=0,url=null,wanted=false,allowed=false,playingRequest=false,revision=0,flags={racing:false,testing:false,muted:false,hidden:doc.hidden};
 function sync(){const next=playlistAllowed({...flags,wanted})&&tracks.length>0;toggle.textContent=wanted?'PAUSE':'PLAY';if(!next){allowed=false;revision++;playingRequest=false;if(!audio.paused)audio.pause();return;}if(allowed)return;allowed=true;const gen=++revision;playingRequest=true;Promise.resolve(audio.play()).catch(()=>{if(gen===revision){wanted=false;allowed=false;toggle.textContent='PLAY';status.textContent='Tap PLAY to resume, or choose a supported audio file.';}}).finally(()=>{if(gen===revision)playingRequest=false;});}
 function release(){audio.pause();audio.removeAttribute('src');audio.load();if(url)URL.revokeObjectURL(url);url=null;allowed=false;revision++;playingRequest=false;}
 function select(i){if(!tracks.length)return;release();index=(i+tracks.length)%tracks.length;url=URL.createObjectURL(tracks[index]);audio.src=url;list.value=String(index);status.textContent=(index+1)+' / '+tracks.length+' · '+tracks[index].name;sync();}
 input.addEventListener('change',()=>{const picked=Array.from(input.files||[]);if(!picked.length)return;tracks=picked;list.replaceChildren(...tracks.map((file,i)=>{const o=doc.createElement('option');o.value=String(i);o.textContent=file.name;return o;}));wanted=false;select(0);input.value='';});
 toggle.addEventListener('click',()=>{if(!tracks.length){input.click();return;}wanted=!wanted;sync();});
 section.querySelector('[data-music=prev]').onclick=()=>select(index-1);
 section.querySelector('[data-music=next]').onclick=()=>select(index+1);
 section.querySelector('[data-music=clear]').onclick=()=>{wanted=false;release();tracks=[];list.replaceChildren();status.textContent='No tracks selected';sync();};
 list.onchange=()=>select(Number(list.value));volume.oninput=()=>{audio.volume=Number(volume.value)/100;};
 audio.addEventListener('ended',()=>{if(wanted)select(index+1);});
 audio.addEventListener('error',()=>{if(url){wanted=false;allowed=false;audio.pause();toggle.textContent='PLAY';status.textContent='This audio format could not be played. Choose another track.';}});
 doc.addEventListener('visibilitychange',()=>{flags.hidden=doc.hidden;sync();});
 globalThis.addEventListener?.('pagehide',()=>{flags.hidden=true;sync();});
 return {update(next){const merged={...flags,...next};if(Object.keys(merged).every(k=>merged[k]===flags[k]))return;flags=merged;sync();}};
}
