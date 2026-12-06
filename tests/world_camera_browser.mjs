import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {createRequire} from 'node:module';
const require=createRequire(process.env.CRANK_BROWSER_TOOLS||import.meta.url),mod=require('@sparticuz/chromium'),chromium=mod.default||mod,{chromium:pw}=require('playwright-core');
const key='a'.repeat(32);process.env.CRANK_WORLD_PREVIEW_HASH=createHash('sha256').update(key).digest('hex');const {startServer}=await import('../server.mjs');
const app=await startServer({listenPort:0,hostname:'127.0.0.1',signals:false,garageDirectory:null}),base='http://127.0.0.1:'+app.port+'/track-test/'+key+'/',browser=await pw.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:true}),page=await browser.newPage({viewport:{width:600,height:800},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.route('**/world.html*',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace('</script></body>',"window.inspect=()=>({view,camera,car,bikeRig,drive,contacts,ready,engine,THREE});</script></body>")});});
 await page.goto(base+'world.html?car=gsxr750');await page.waitForFunction(()=>window.inspect?.().ready,null,{timeout:120000});
 const get=()=>page.evaluate(()=>{const s=inspect();return {view:{...s.view},position:s.camera.position.toArray(),project:s.car.position.clone().add(new s.THREE.Vector3(0,.95,0)).project(s.camera).toArray(),support:s.bikeRig?.supportBlend};});
 const before=await get();assert.equal(before.view.mode,'orbit');
 await page.mouse.move(270,300);await page.mouse.down();await page.mouse.move(480,360,{steps:8});await page.mouse.up();const rotated=await get();assert.ok(Math.abs(rotated.view.yaw-before.view.yaw)>.8);assert.ok(rotated.view.pitch>before.view.pitch);
 await page.waitForFunction(()=>{const s=inspect();const p=s.car.position.clone().add(new s.THREE.Vector3(0,.95,0)).project(s.camera);return Math.abs(p.x)<.01&&Math.abs(p.y)<.01;});
 await page.mouse.wheel(0,-140);assert.ok((await get()).view.distance<before.view.distance);
 const client=await page.context().newCDPSession(page);const touch=(type,points)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id])=>({x,y,id}))});
 const start=(await get()).view.distance;
 await touch('touchStart',[[220,350,1],[350,350,2]]);await touch('touchMove',[[190,350,1],[380,350,2]]);await touch('touchEnd',[]);
 const pinched=await get();assert.ok(pinched.view.distance<start,'Pinch-out must zoom in');assert.equal((await page.evaluate(()=>inspect().contacts.size)),0);
 await page.locator('#menu-toggle').click();await page.locator('#camera-nearer').click();assert.ok((await get()).view.distance<pinched.view.distance);await page.locator('#camera-further').click();
 await page.locator('#camera-reset').click();assert.equal((await get()).view.distance,4);await page.locator('#world-camera details').evaluate(el=>el.open=true);await page.locator('#camera-lock').click();assert.ok((await get()).view.locked);assert.ok(await page.locator('#camera-nearer').isDisabled());await page.locator('#camera-lock').click();await page.locator('#menu-toggle').click();
 // Moving in orbit mode must retain the chosen angle rather than recentre.
 await page.mouse.move(240,320);await page.mouse.down();await page.mouse.move(450,320,{steps:5});await page.mouse.up();const yaw=(await get()).view.yaw;await page.keyboard.down('ArrowUp');await page.waitForFunction(()=>inspect().drive.speed>1,null,{timeout:45000});await page.keyboard.up('ArrowUp');assert.ok(Math.abs((await get()).view.yaw-yaw)<.01);assert.equal((await get()).view.mode,'orbit');
 await page.locator('#menu-toggle').click();await page.locator('#camera-cycle').click();assert.equal((await get()).view.mode,'chase');await page.locator('#menu-toggle').click();
 // Reload a car: orbit framing and wheel zoom must also work on four wheels.
 await page.goto(base+'world.html?car=golf-mk1');await page.waitForFunction(()=>window.inspect?.().ready,null,{timeout:120000});await page.mouse.move(250,300);await page.mouse.down();await page.mouse.move(420,300,{steps:5});await page.mouse.up();assert.equal((await get()).view.mode,'orbit');await page.mouse.wheel(0,140);assert.ok((await get()).view.distance>4);
 assert.deepEqual(errors,[]);console.log('WORLD_CAMERA_BROWSER_OK mouse rotation, touch pinch, wheel/buttons, lock/reset, centred target, moving orbit and car/bike controls');
}finally{await browser.close();await app.gameServer.gracefullyShutdown(false);}
process.exit();
