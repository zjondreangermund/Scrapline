import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(process.env.CRANK_BROWSER_TOOLS||import.meta.url),module=require('@sparticuz/chromium'),chromium=module.default||module,{chromium:pw}=require('playwright-core');
const key='a'.repeat(32);process.env.CRANK_WORLD_PREVIEW_HASH=createHash('sha256').update(key).digest('hex');
const {startServer}=await import('../server.mjs');
const app=await startServer({listenPort:0,hostname:'127.0.0.1',signals:false,garageDirectory:null}),base='http://127.0.0.1:'+app.port+'/track-test/'+key+'/',browser=await pw.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:true}),page=await browser.newPage({viewport:{width:1000,height:720}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
const fixture=await readFile(new URL('./fixtures/world-bike-inspection.html',import.meta.url));
try{
 await page.route('**/world.html*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('</script></body>',"window.inspect=()=>({ready,car,wheels,engine,drive,scene,keys,panel,menu,spinWheel,THREE});</script></body>")});});
 await page.goto(base+'world.html?car=bmw-i8-preview');await page.waitForFunction(()=>window.inspect?.().ready,null,{timeout:90000});
 const initial=await page.evaluate(()=>{const s=window.inspect();return {wheels:s.wheels.length,axes:s.wheels.map(w=>w.userData.spinAxis),initial:s.wheels.map(w=>w.quaternion.toArray()),centres:s.wheels.map(w=>w.parent.getWorldPosition(w.position.clone()).toArray()),profile:s.engine.profile.label,landscape:!!s.scene.getObjectByName('CRANK landscaped boulevard')};});
 assert.equal(initial.wheels,4);assert.equal(new Set(initial.centres.map(p=>p.map(v=>v.toFixed(2)).join(','))).size,4,'Every i8 wheel needs its own axle centre');assert.ok(initial.landscape);assert.match(initial.profile,/three-cylinder/);assert.ok(initial.axes.every(a=>a.every(Number.isFinite)));
 const wobble=await page.evaluate(()=>{const {wheels,spinWheel,car,THREE}=window.inspect();const inverse=car.matrixWorld.clone().invert();const centres=wheels.map(w=>new THREE.Box3().setFromObject(w,true).getCenter(new THREE.Vector3()).applyMatrix4(inverse));for(const w of wheels)spinWheel(w,1.25);car.updateWorldMatrix(true,true);return wheels.map((w,i)=>new THREE.Box3().setFromObject(w,true).getCenter(new THREE.Vector3()).applyMatrix4(inverse).distanceTo(centres[i]));});assert.ok(wobble.every(v=>v<.025),'Wheel geometry must remain centred while rotating: '+wobble);
 await page.screenshot({path:'/tmp/world-bmw-i8.png'});await page.keyboard.down('ArrowUp');try{await page.waitForFunction(()=>window.inspect().drive.speed>.5,null,{timeout:45000});}catch(e){console.log('I8_DRIVE_STATE',await page.evaluate(()=>{const s=window.inspect();return {drive:s.drive,keys:[...s.keys],panelHidden:s.panel.hidden,menuHidden:s.menu.hidden,hidden:document.hidden};}));throw e;}await page.keyboard.up('ArrowUp');
 assert.ok((await page.evaluate(()=>window.inspect().wheels.map(w=>w.quaternion.toArray()))).every((q,i)=>q.some((v,j)=>Math.abs(v-initial.initial[i][j])>.001)));
 await page.screenshot({path:'/tmp/world-bmw-i8.png'});console.log('PRIVATE_I8_WORLD_OK',initial);await page.close();
 for(const ids of process.env.PRIVATE_CAR_TEST_ONLY?[]:[['bmw-s1000rr','bmw-i8-preview'],['ninja-zx6r','ninja-h2'],['ninja-zx10r-2008','gsxr750']]){
  const pages=await Promise.all(ids.map(()=>browser.newPage({viewport:{width:800,height:600}})));
  try{for(const [i,p] of pages.entries()){p.on('pageerror',e=>errors.push(e.message));await p.route('**/bike-inspect.html*',r=>r.fulfill({contentType:'text/html',body:fixture}));await p.goto(base+'bike-inspect.html?bike='+ids[i]+'&rider=1',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForSelector('body[data-ready=true]',{timeout:90000});await p.locator('#world-join').click();}
   for(const [i,p] of pages.entries()){await p.waitForFunction(id=>[...online.peers.values()].some(q=>q.config.car===id&&(q.bikeRig?.rider||q.model?.userData.vehicleId===id)),ids[1-i],{timeout:60000});}
   console.log('PRIVATE_NEXT_PAIR_RENDER_OK',ids);
  }finally{for(const p of pages){if((await p.locator('#world-join').textContent()).includes('LEAVE')){await p.locator('#world-join').click();await p.waitForFunction(()=>document.querySelector('#world-online-status').textContent==='Offline practice');}await p.close();}}
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();await app.gameServer.gracefullyShutdown(false);}
process.exit();
