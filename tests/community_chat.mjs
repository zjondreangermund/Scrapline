
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {Client} from '@colyseus/sdk';
import {startServer} from '../server.mjs';
import {assignHandle,mentionHandles} from '../web/communityProtocol.js';
import {CommunityChat} from '../web/communityChat.js';
assert.deepEqual(mentionHandles('Hi @Fast_Racer, @fast_racer! email@no.com'),['fast_racer']);
assert.equal(assignHandle('Fast Racer',true,[{id:'x',handle:'fast_racer'}],'y'),'fast_racer_2');assert.equal(assignHandle('Racer',false,[],'x'),null);
const dom=new JSDOM(readFileSync('web/index.html','utf8')),d=dom.window.document,sent=[];
const ui=new CommunityChat({doc:d,send:(t,m)=>sent.push([t,m]),saveName:()=>{}});ui.setPlayers([{id:'a',handle:'fast_racer',meet:true}], 'b');ui.setActive(true);
d.getElementById('community-input').value='@fast';d.getElementById('community-input').dispatchEvent(new dom.window.Event('input'));assert.equal(d.querySelector('#community-suggestions button').textContent,'@fast_racer');d.querySelector('#community-suggestions button').click();assert.equal(d.getElementById('community-input').value,'@fast_racer ');
ui.receive({id:'1',sender:'a',name:'Fast',handle:'fast_racer',text:'<img src=x> @b',mentions:['b']});assert.equal(d.querySelector('#community-messages img'),null);assert.equal(d.getElementById('community-mention').hidden,false);const badge=d.getElementById('community-unread'),preview=d.getElementById('community-popover');assert.equal(badge.textContent,'1');assert.ok(badge.classList.contains('mention-unread'));assert.equal(preview.hidden,false);assert.equal(d.querySelector('#community-popover img'),null);
ui.receive({id:'2',sender:'a',name:'Fast',text:'hello',mentions:[]});assert.equal(badge.textContent,'2');ui.receive({id:'2',sender:'a',name:'Fast',text:'hello',mentions:[]});assert.equal(badge.textContent,'2');
ui.receive({id:'3',sender:'b',name:'Me',text:'mine',mentions:[]});ui.receive({id:'4',sender:'a',name:'Fast',text:'old',mentions:[]},{history:true});assert.equal(badge.textContent,'2');assert.ok(d.getElementById('meet-chat-toggle').classList.contains('chat-has-unread'));ui.setActive(false);d.getElementById('community-chat').dispatchEvent(new dom.window.CustomEvent('community-panel-toggle',{detail:false}));assert.equal(badge.textContent,'2');ui.setActive(true);
d.getElementById('community-chat').classList.remove('meet-chat-collapsed');d.getElementById('community-chat').dispatchEvent(new dom.window.CustomEvent('community-panel-toggle',{detail:true}));assert.equal(badge.hidden,true);assert.ok(!d.getElementById('meet-chat-toggle').classList.contains('chat-has-unread'));assert.equal(preview.hidden,true);
ui.receive({id:'5',sender:'a',name:'Fast',text:'while open',mentions:[]});assert.equal(badge.hidden,true);assert.equal(d.querySelectorAll('.community-delete').length,1);ui.removeMessage({id:'3'});assert.equal(d.querySelectorAll('.community-delete').length,0);ui.reset();dom.window.close();
const server=await startServer({listenPort:0,signals:false}),client=new Client('http://localhost:'+server.port),rooms=[];
const wait=async fn=>{for(let i=0;i<250;i++){if(fn())return;await delay(20);}throw Error('community timeout');};
async function join(name,meet){const r=await client.joinOrCreate('online',{name,registered:true,meet,car:'golf-mk1'});rooms.push(r);r.messages=[];r.onMessage('identity',()=>{});r.onMessage('players',p=>r.players=p);r.onMessage('communityMessage',m=>r.messages.push(m));r.onMessage('communityHistory',m=>r.history=m);r.onMessage('communityDeleted',m=>r.deleted=m);r.onMessage('communityNotice',()=>{});r.onMessage('races',()=>{});r.send('sync');return r;}
try{const a=await join('Fast Racer',true),b=await join('Fast Racer',true),c=await join('Outside',false);await wait(()=>a.players?.length===3);assert.equal(a.players.find(p=>p.id===b.sessionId).handle,'fast_racer_2');a.send('communityChat',{text:'Hi @fast_racer_2'});await wait(()=>b.messages.length===1);assert.deepEqual(b.messages[0].mentions,[b.sessionId]);assert.equal(b.messages[0].sender,a.sessionId);assert.equal(c.messages.length,0);c.send('communityChat',{text:'outside'});a.send('communityChat',{text:'spoof',sender:b.sessionId});await delay(100);assert.equal(b.messages.length,1);b.send('communitySync');await wait(()=>b.history);assert.equal(b.history[0].text,'Hi @fast_racer_2');const id=b.messages[0].id;b.send('communityDelete',{id});await delay(100);assert.equal(b.deleted,undefined);a.send('communityDelete',{id});await wait(()=>b.deleted?.id===id);console.log('COMMUNITY_CHAT_OK');}
finally{for(const r of rooms)try{await r.leave();}catch{}await server.gameServer.gracefullyShutdown(false);}
