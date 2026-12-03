import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {showroomPage,bindLobby} from '../web/garageShowroom.js';
import {bindInstall} from '../web/install.js';
import {manufacturerGroups} from '../web/manufacturers.js';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
const groups=manufacturerGroups(VEHICLE_CATALOG);
for(const [make,cars] of groups){const pages=[];for(let p=0;p<Math.ceil(cars.length/3);p++)pages.push(...showroomPage(groups,make,p).cars);assert.deepEqual(pages,cars);assert.ok(showroomPage(groups,make,999).cars.length<=3);}
const dom=new JSDOM(readFileSync('web/index.html','utf8'),{url:'https://crank.example'});
globalThis.document=dom.window.document;globalThis.MutationObserver=dom.window.MutationObserver;
const d=dom.window.document,$=id=>d.getElementById(id),nav=mode=>d.querySelector('#lobby-menu [data-lobby="'+mode+'"]').click(),tick=()=>new Promise(r=>setTimeout(r,0));
let closed=0,meet=0,custom=0,allowed=true,notices=0;
dom.window.matchMedia=()=>({matches:false});bindInstall(dom.window,d);
$('studio-toggle').onclick=()=>{custom++;d.body.classList.add('editor-open');};
const lobby=bindLobby({showroom:{close:()=>closed++},closeEditor:()=>d.body.classList.remove('editor-open'),closeAirbrush:()=>{},canNavigate:()=>allowed,openMeet:()=>meet++,openRankings:()=>{$('rankings-panel').hidden=false;},notice:()=>notices++});
try{
 assert.equal($('garage-catalog').hidden,true,'expanded menu hides the manufacturer strip');
 assert.equal(d.querySelectorAll('#install-crank').length,1);assert.equal(d.querySelector('.top #install-crank'),null,'no duplicate header install entry');assert.equal($('install-crank').closest('#lobby-menu').id,'lobby-menu');
 $('lobby-menu-toggle').click();assert.equal($('garage-catalog').hidden,false);
 $('lobby-menu-toggle').click();assert.equal($('garage-catalog').hidden,true);
 nav('garage');assert.equal($('lobby-menu').hidden,true);assert.equal($('garage-catalog').hidden,false);
 nav('career');assert.equal(d.body.dataset.lobby,'garage');assert.equal(d.querySelector('[data-lobby=career]').disabled,true);
 nav('quick');assert.equal(d.body.dataset.lobby,'quick');assert.equal($('garage-catalog').hidden,true);
 nav('settings');assert.equal($('garage-catalog').hidden,true);assert.equal($('lobby-settings').hidden,false);assert.equal($('render-quality').closest('#lobby-graphics').id,'lobby-graphics');
 nav('garage');assert.equal($('garage-catalog').hidden,false);assert.equal($('lobby-settings').hidden,true);assert.equal($('render-quality').closest('#customization').id,'customization');
 nav('multiplayer');assert.equal(meet,1);assert.equal($('garage-catalog').hidden,true);
 nav('customize');assert.equal(custom,1);assert.equal($('garage-catalog').hidden,true);d.body.classList.remove('editor-open');await tick();assert.equal($('garage-catalog').hidden,false);
 nav('rankings');assert.equal($('rankings-panel').hidden,false);assert.equal($('garage-catalog').hidden,true);$('rankings-panel').hidden=true;$('rankings-close').click();assert.equal($('garage-catalog').hidden,false);
 nav('install');assert.equal(d.body.dataset.lobby,'install');assert.equal($('app-install-panel').hidden,false,'single menu entry opens install panel');assert.equal($('garage-catalog').hidden,true);$('app-install-close').click();assert.equal($('app-install-panel').hidden,true);assert.equal($('garage-catalog').hidden,false);
 allowed=false;nav('install');assert.equal($('app-install-panel').hidden,true,'navigation guard runs before install opens');assert.equal(notices,1);allowed=true;
 $('friend-panel').hidden=false;await tick();assert.equal($('garage-catalog').hidden,true);$('friend-panel').hidden=true;await tick();assert.equal($('garage-catalog').hidden,false);
 for(const className of ['in-race','editor-open','car-meet-open','airbrush-open']){d.body.classList.add(className);await tick();assert.equal($('garage-catalog').hidden,true);d.body.classList.remove(className);await tick();assert.equal($('garage-catalog').hidden,false);}
 assert.ok(closed>=8);
 const css=readFileSync('web/style.css','utf8');assert.match(css,/#lobby-menu\{min-height:0;overflow-y:auto/);assert.match(css,/#lobby-menu #install-crank\{position:static/);assert.doesNotMatch(css,/#install-crank\{position:fixed/);
 console.log('SHOWROOM_LOBBY_OK garage-only manufacturers, menu/overlay isolation, single guarded install entry, scrollable landscape menu, navigation and settings');
}finally{lobby.disconnect();dom.window.close();}
