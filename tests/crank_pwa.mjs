import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';const read=p=>readFileSync(p,'utf8');const m=JSON.parse(read('web/manifest.webmanifest'));assert.equal(m.id,'/');assert.equal(m.short_name,'CRANK');assert.equal(m.display,'standalone');assert.equal(m.start_url,'/');for(const i of m.icons){const b=readFileSync('web'+i.src);assert.ok(b.length>0);if(i.type==='image/png'){const n=Number(i.sizes.split('x')[0]);assert.equal(b.readUInt32BE(16),n);assert.equal(b.readUInt32BE(20),n);}}const h=read('web/index.html');assert.ok(h.includes('install-crank'));assert.ok(!h.includes('SCRAPLINE'));assert.match(read('web/install.js'),/beforeinstallprompt/);assert.match(read('web/sw.js'),/request.mode==='navigate'/);assert.match(read('server.mjs'),/application\/manifest\+json/);console.log('CRANK_PWA_OK');
assert.ok(readFileSync('web/assets/crank-golf.webp').subarray(8,12).toString()==='WEBP');assert.match(read('tools/render_crank_icons.mjs'),/CRANK_GOLF_ICONS_OK/);

for(const id of ['app-install-panel','app-install-action','app-notifications','app-storage','app-vibration','app-fullscreen'])assert.ok(h.includes('id="'+id+'"'));assert.match(h,/data-lobby="install"/);assert.match(h,/id="friend-open"[^>]*>ENTER CAR MEET/);assert.match(read('web/friendRaces.js'),/openMeet\(\)\{this.show\(\)/);assert.match(read('web/install.js'),/requestPermission\(\)/);assert.match(read('web/install.js'),/storage.persist\(\)/);assert.doesNotMatch(read('web/install.js'),/getUserMedia|geolocation/);

const {JSDOM}=await import('jsdom'),{bindInstall}=await import('../web/install.js');
const dom=new JSDOM(h,{url:'https://crank.example'}),w=dom.window,d=w.document;
let requested=0,persisted=0,vibrated=0,notified=0,prompted=0;
w.matchMedia=()=>({matches:false});w.Notification={permission:'default',requestPermission:async()=>{requested++;w.Notification.permission='granted';return 'granted';}};
Object.defineProperty(w.navigator,'serviceWorker',{value:{register:async()=>{},getRegistration:async()=>({showNotification:async()=>{notified++;}})}});
Object.defineProperty(w.navigator,'storage',{value:{persisted:async()=>persisted>0,persist:async()=>{persisted++;return true;}}});
w.navigator.vibrate=()=>{vibrated++;return true;};
bindInstall(w,d);assert.equal(requested,0);assert.equal(persisted,0);d.getElementById('install-crank').click();assert.equal(d.getElementById('app-install-panel').hidden,false);
const prompt=new w.Event('beforeinstallprompt',{cancelable:true});prompt.prompt=async()=>{prompted++;};prompt.userChoice=Promise.resolve({outcome:'accepted'});w.dispatchEvent(prompt);d.getElementById('app-install-action').click();await new Promise(r=>setTimeout(r,0));assert.equal(prompted,1);
d.getElementById('app-notifications').click();d.getElementById('app-storage').click();d.getElementById('app-vibration').click();await new Promise(r=>setTimeout(r,0));assert.equal(requested,1);assert.equal(persisted,1);assert.equal(vibrated,1);
d.body.classList.add('car-meet-open');d.dispatchEvent(new w.CustomEvent('crank-meet-mention',{detail:{name:'Racer'}}));await new Promise(r=>setTimeout(r,0));assert.equal(notified,1);assert.equal(vibrated,2);
d.getElementById('app-install-close').click();assert.equal(d.getElementById('app-install-panel').hidden,true);dom.window.close();console.log('CRANK_INSTALL_PERMISSION_UI_OK');
