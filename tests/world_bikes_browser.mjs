import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import fs from 'node:fs/promises';import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';
// Optional browser tools can live outside the game dependency tree.
const require=createRequire(process.env.CRANK_BROWSER_TOOLS||import.meta.url);const chromiumModule=require('@sparticuz/chromium'),chromium=chromiumModule.default||chromiumModule,{chromium:pw}=require('playwright-core');
const root=fileURLToPath(new URL('../',import.meta.url)).replace(/\/$/,''),live=process.env.CRANK_WORLD_URL?new URL(process.env.CRANK_WORLD_URL):null,key=live?live.pathname.split('/')[2]:'a'.repeat(32);
if(live)assert.match(live.pathname,/^\/track-test\/[-_A-Za-z0-9]{32}\/world\.html$/,'Use the full private world URL');process.env.CRANK_WORLD_PREVIEW_HASH=createHash('sha256').update(key).digest('hex');
const {startServer}=await import(root+'/server.mjs');const {BIKES}=await import(root+'/web/track-test/world-bike-catalog.js');const app=live?null:await startServer({listenPort:0,hostname:'127.0.0.1',signals:false,garageDirectory:null}),fixture=await fs.readFile(root+'/tests/fixtures/world-bike-inspection.html'),base=live?.origin||'http://127.0.0.1:'+app.port,route='/track-test/'+key+'/bike-inspect.html';
const browser=await pw.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:true}),page=await browser.newPage({viewport:{width:1000,height:720}});const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE_ERROR',e.message);});
// Intercept only the test fixture in this browser. All game modules, models,
// decoders and multiplayer connections still use the selected server.
const inspect=p=>p.route('**/bike-inspect.html*',r=>r.fulfill({contentType:'text/html',body:fixture}));await inspect(page);
try{for(const bike of process.env.BIKE_TEST_NETWORK_ONLY?[]:BIKES.filter(b=>!process.env.BIKE_TEST_IDS||process.env.BIKE_TEST_IDS.split(',').includes(b.id))){await page.goto(base+route+'?bike='+bike.id+'&rider=1');await page.waitForSelector('body[data-ready=true]',{timeout:90000});
 const result=await page.evaluate(()=>{const r=rig,t=bikeTest;const counts={wheels:r.wheels.length,rider:r.rider.name};const initial=r.wheels.map(w=>w.bone.quaternion.toArray());t.spinBike(r,1);const moved=r.wheels.map((w,i)=>w.bone.quaternion.toArray().some((v,j)=>Math.abs(v-initial[i][j])>.001));let max=0;for(const angle of [-.48,0,.48]){t.steerBike(r,angle);for(const c of t.riderContactErrors(r))max=Math.max(max,c.hand,c.foot);}t.steerBike(r,0);const ground=()=>0;
 for(let i=0;i<90;i++)t.updateBikeRider(r,0,1/60,ground);
 let stopMax=0;for(const angle of [-.48,0,.48]){t.steerBike(r,angle);for(const c of t.riderContactErrors(r))stopMax=Math.max(stopMax,c.hand,c.foot);}
 const bones=r.rider.userData.bones,foot=bones.LeftFoot.getWorldPosition(inspection.p.position.clone().set(0,0,0)),down=foot.y,blend=r.supportBlend||0;
 for(let i=0;i<90;i++)t.updateBikeRider(r,4,1/60,ground);
 let rideMax=0;for(const c of t.riderContactErrors(r))rideMax=Math.max(rideMax,c.hand,c.foot);
 t.steerBike(r,0);return {stopMax,rideMax,down,blend,...counts,moved,maxContactError:max,lean:t.bikeLean(inspection.b,1,15)};});
 assert.equal(result.wheels,bike.atv?4:2,bike.id);assert.ok(result.moved.every(Boolean));assert.ok(result.maxContactError<.012,JSON.stringify({bike:bike.id,result}));assert.ok(result.stopMax<.015,'stopped palm/foot contacts '+bike.id+' '+result.stopMax);assert.ok(result.rideMax<.015,'riding contacts '+bike.id);if(!bike.atv){assert.equal(result.blend,1);assert.ok(Math.abs(result.down-.085)<.015,'left foot ground height '+bike.id+' '+result.down);}else assert.equal(result.blend,0);assert.equal(result.rider,'PrivateWorldBikeRider');assert.ok(bike.atv?result.lean===0:result.lean>0);await page.screenshot({path:'/tmp/world-'+bike.id+'.png'});console.log('BIKE_INDIVIDUAL_OK',bike.id,result);
 }
 // Two independent browser contexts must receive both configs and render a real peer rider.
 const other=await browser.newPage({viewport:{width:700,height:500}});await inspect(other);other.on('pageerror',e=>errors.push(e.message));await page.goto(base+route+'?bike=gsxr750&rider=1');await page.waitForSelector('body[data-ready=true]',{timeout:90000});await other.goto(base+route+'?bike=banshee350&rider=1');await other.waitForSelector('body[data-ready=true]',{timeout:90000});await page.locator('#world-join').click();await other.locator('#world-join').click();
 for(const p of [page,other]){await p.waitForFunction(()=>[...online.peers.values()].some(q=>q.bikeRig?.rider?.name==='PrivateWorldBikeRider'),{timeout:60000});await p.screenshot({path:'/tmp/online-'+(p===page?'gsxr':'banshee')+'.png'});console.log('ONLINE_PEER_OK',await p.evaluate(()=>[...online.peers.values()].map(q=>({car:q.config.car,wheels:q.bikeRig.wheels.length,rider:q.bikeRig.rider.name}))));}
 // Exercise the actual world page and private audio adapter as well as the inspection fixture.
 await other.close();
 await page.route('**/world.html*',async route=>{const response=await route.fetch();const html=(await response.text()).replace('</script></body>',"window.__crankInspect=()=>({bikeRig,engine,ready,scene,car,drive});</script></body>");await route.fulfill({response,body:html});});
 for(const id of process.env.BIKE_TEST_WORLD_IDS?process.env.BIKE_TEST_WORLD_IDS.split(','):process.env.BIKE_TEST_ALL_WORLD?BIKES.map(b=>b.id):['r6-2015','banshee350']){
  await page.goto(base+'/track-test/'+key+'/world.html?car='+id);
  await page.waitForFunction(()=>window.__crankInspect?.().ready&&window.__crankInspect().bikeRig,null,{timeout:120000});
  await page.locator('#menu-toggle').click();
  await page.evaluate(()=>{const e=window.__crankInspect().engine;e.unlock();e.startEngine();});
  await page.waitForFunction(()=>window.__crankInspect().engine.engineVoices.length>0||window.__crankInspect().engine.synthNode,null,{timeout:30000});
  const live=await page.evaluate(()=>{const {bikeRig,engine,scene}=window.__crankInspect();return {wheels:bikeRig.wheels.length,voice:engine.engineVoices[0]?.buffer.duration||0,ranges:engine.engineVoices.length,recorded:engine.engineVoices.every(v=>v.recorded),synth:!!engine.synthNode,profile:engine.profile.label,landscape:!!scene.getObjectByName('CRANK landscaped boulevard')};});
  assert.equal(live.wheels,id==='banshee350'?4:2);assert.ok(live.voice>.25||live.synth);assert.ok(live.ranges>=3);assert.ok(live.recorded,"All configured ranges must load without a generic fallback");assert.ok(live.landscape);assert.equal(await page.locator('#practice-car optgroup[label="Motorcycles & ATV · private test"] option:not(:disabled)').count(),BIKES.length);
  await page.screenshot({path:'/tmp/actual-world-'+id+'.png'});console.log('ACTUAL_WORLD_OK',id,live);
 }
 assert.deepEqual(errors,[]);console.log('WORLD_BIKES_BROWSER_OK');
}finally{await browser.close();await app?.gameServer.gracefullyShutdown(false);}
process.exit();
