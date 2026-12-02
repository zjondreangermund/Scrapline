
import {COMMUNITY_LIMIT,communityText,handleBase} from './communityProtocol.js';
export class CommunityChat{
 constructor({doc,send,saveName}){Object.assign(this,{doc,send,saveName,entries:[],seen:new Set(),players:[],active:false,self:null});this.$=id=>doc.getElementById(id);const $=this.$;this.root=$('community-chat');if(!this.root)return;
 $('community-name-form').addEventListener('submit',e=>{e.preventDefault();const name=$('community-name').value.trim();if(!handleBase(name)){$('community-notice').textContent='Choose a name with letters or numbers.';return;}saveName(name);});
 $('community-form').addEventListener('submit',e=>{e.preventDefault();const input=$('community-input'),text=communityText(input.value);if(!this.active||!text)return;if(send('communityChat',{text})!==false){input.value='';this.suggestions();}});
 $('community-input').addEventListener('input',()=>this.suggestions());
 for(const type of ['keydown','keyup','pointerdown','pointerup'])this.root.addEventListener(type,e=>e.stopPropagation());
 }
 setActive(active){if(!this.root)return;this.active=!!active;this.$('community-send').disabled=!this.active;this.$('community-input').disabled=!this.active;if(!active){this.$('community-mention').hidden=true;this.$('community-suggestions').replaceChildren();}}
 setPlayers(players,self){if(!this.root)return;this.players=players;this.self=self;const own=players.find(p=>p.id===self);this.$('community-handle').textContent=own?.handle?'Your mention name: @'+own.handle:'Save a racer name to receive @mentions.';this.suggestions();}
 notice(text){if(this.root)this.$('community-notice').textContent=text;}
 receive(m,{history=false}={}){if(!this.root||!m||typeof m.id!=='string'||this.seen.has(m.id)||!communityText(m.text)||typeof m.name!=='string'||typeof m.sender!=='string')return;this.entries.push(m);this.seen.add(m.id);if(this.entries.length>COMMUNITY_LIMIT)this.seen.delete(this.entries.shift().id);if(!history&&m.sender!==this.self&&Array.isArray(m.mentions)&&m.mentions.includes(this.self)){const el=this.$('community-mention');el.textContent='@ Mention from '+m.name;el.hidden=false;clearTimeout(this.mentionTimer);this.mentionTimer=setTimeout(()=>{el.hidden=true;},4500);this.mentionTimer.unref?.();}this.render();}
 history(messages){if(!Array.isArray(messages))return;for(const m of messages.slice(-COMMUNITY_LIMIT))this.receive(m,{history:true});}
 reset(){clearTimeout(this.mentionTimer);this.entries=[];this.seen.clear();this.render();this.setActive(false);}
 render(){if(!this.root)return;const list=this.$('community-messages');list.replaceChildren();for(const m of this.entries){const row=this.doc.createElement('li'),name=this.doc.createElement('b'),body=this.doc.createElement('span');name.textContent=m.handle?'@'+m.handle:m.name;body.textContent=m.text;if(Array.isArray(m.mentions)&&m.mentions.includes(this.self))row.className='community-mentioned';row.append(name,body);list.append(row);}list.scrollTop=list.scrollHeight;}
 suggestions(){if(!this.root)return;const input=this.$('community-input'),list=this.$('community-suggestions');list.replaceChildren();if(!this.active)return;const match=input.value.match(/(?:^|\s)@([a-zA-Z0-9_-]*)$/);if(!match)return;for(const p of this.players.filter(p=>p.meet&&!p.busy&&p.id!==this.self&&p.handle?.startsWith(match[1].toLowerCase())).slice(0,6)){const b=this.doc.createElement('button');b.type='button';b.textContent='@'+p.handle;b.onclick=()=>{input.value=input.value.slice(0,input.value.length-match[1].length-1)+'@'+p.handle+' ';input.focus();list.replaceChildren();};list.append(b);}}
}
