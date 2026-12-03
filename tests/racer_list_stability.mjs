import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {RacerPicker} from '../web/racerPicker.js';
import {OnlineRacers} from '../web/onlineRacers.js';
const dom=new JSDOM(readFileSync('web/index.html','utf8')),doc=dom.window.document;globalThis.document=doc;
try{
 const select=doc.getElementById('meet-racer-picker'),picker=new RacerPicker(select);let rows=Array.from({length:60},(_,i)=>({id:'r'+i,label:'Racer '+i+' · Garage'}));picker.update(rows);const nodes=[...select.options];select.dispatchEvent(new dom.window.Event('focus'));select.scrollTop=1800;
 for(let i=0;i<100;i++){rows=rows.map((r,j)=>j===i%60?{...r,label:'Racer '+j+' · Racing '+i}:r);picker.update(rows);}
 assert.deepEqual([...select.options],nodes,'refresh must not rebuild a native picker during scrolling');assert.equal(select.scrollTop,1800);select.value='r59';select.dispatchEvent(new dom.window.Event('change'));assert.equal(select.value,'r59','selection must survive a queued refresh');assert.equal(select.options[60],nodes[60]);assert.equal(select.options[40].textContent,rows[39].label);
 select.dispatchEvent(new dom.window.Event('focus'));picker.update(rows.filter(p=>p.id!=='r59'),'r59');assert.equal(select.value,'r59');select.dispatchEvent(new dom.window.Event('blur'));assert.equal(select.value,'','departed selection clears only after picker closes');
 const list=doc.getElementById('online-players'),controller={room:{sessionId:'own',send(){}},selfId:'own',profile:()=>({busy:false}),renderCount(){},community:{active:false,setPlayers(){},setActive(){}},lobbyVisible:()=>true,status(){}};
 const players=Array.from({length:60},(_,i)=>({id:'r'+i,name:'Racer '+i,car:'golf-mk1',activity:'garage'}));OnlineRacers.prototype.render.call(controller,players);const listNodes=[...list.children];list.scrollTop=1500;for(let i=0;i<50;i++)OnlineRacers.prototype.render.call(controller,players.map((p,j)=>({...p,busy:j===i,activity:j===i?'online':'garage'})));
 assert.deepEqual([...list.children],listNodes);assert.equal(list.scrollTop,1500);assert.equal(list.lastElementChild.firstElementChild.textContent,'Racer 59 · Golf Mk1 · Garage');
 console.log('RACER_LIST_STABILITY_OK 60-racer native picker and list preserve nodes, scroll and bottom selection during 100 presence changes');
}finally{delete globalThis.document;dom.window.close();}
