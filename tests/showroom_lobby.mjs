
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {showroomPage,bindLobby} from '../web/garageShowroom.js';
import {manufacturerGroups} from '../web/manufacturers.js';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
const groups=manufacturerGroups(VEHICLE_CATALOG);for(const [make,cars] of groups){const pages=[];for(let p=0;p<Math.ceil(cars.length/3);p++)pages.push(...showroomPage(groups,make,p).cars);assert.deepEqual(pages,cars);assert.ok(showroomPage(groups,make,999).cars.length<=3);}
const dom=new JSDOM(readFileSync('web/index.html','utf8'));globalThis.document=dom.window.document;globalThis.MutationObserver=dom.window.MutationObserver;const d=dom.window.document;let closed=0,meet=0,custom=0;d.getElementById('studio-toggle').onclick=()=>custom++;
bindLobby({showroom:{close:()=>closed++},closeEditor:()=>{},closeAirbrush:()=>{},canNavigate:()=>true,openMeet:()=>meet++,notice:()=>{}});
const nav=mode=>d.querySelector('[data-lobby="'+mode+'"]').click();nav('career');assert.equal(d.body.dataset.lobby,'garage');assert.equal(d.querySelector('[data-lobby=career]').disabled,true);d.querySelector('[data-lobby=quick]').click();assert.equal(d.body.dataset.lobby,'quick');nav('settings');assert.equal(d.getElementById('lobby-settings').hidden,false);assert.equal(d.getElementById('render-quality').closest('#lobby-graphics').id,'lobby-graphics');nav('garage');assert.equal(d.getElementById('lobby-settings').hidden,true);assert.equal(d.getElementById('render-quality').closest('#customization').id,'customization');nav('multiplayer');assert.equal(meet,1);nav('customize');assert.equal(custom,1);assert.ok(closed>=5);dom.window.close();console.log('SHOWROOM_LOBBY_OK manufacturer isolation, page limits, navigation and settings');
