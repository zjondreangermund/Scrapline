import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {createHash} from 'node:crypto';import {mkdtemp,mkdir,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
const require=createRequire(process.env.CRANK_BROWSER_TOOLS||import.meta.url),mod=require('@sparticuz/chromium'),chromium=mod.default||mod,{chromium:pw}=require('playwright-core'),key='m'.repeat(32);
process.env.CRANK_WORLD_PREVIEW_HASH=createHash('sha256').update(key).digest('hex');
const {startServer}=await import('../server.mjs'),dir=await mkdtemp(join(tmpdir(),'engine-models-')),app=await startServer({listenPort:0,hostname:'127.0.0.1',signals:false,garageDirectory:dir}),browser=await pw.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:true}),context=await browser.newContext({viewport:{width:412,height:824}}),page=await context.newPage(),prefix='/track-test/'+key+'/garage/',origin='http://127.0.0.1:'+app.port,errors=[],publicWrites=[],artifacts='builds/engine-models';
await mkdir(artifacts,{recursive:true});page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(['POST','PATCH','PUT'].includes(r.method())&&new URL(r.url()).pathname.startsWith('/api/'))publicWrites.push(r.url());});
await page.route('**/engine-models.html*',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace('</script></body>',"window.engineModelTest=()=>({engine,parts,amount,target,renderer,camera,controls});</script></body>")});});
await page.route('**/garage/app.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text())+'\nwindow.engineGarageTest=()=>({currentCar,engineMods,garageLab,loading,race,renderer});'});});
async function viewerReady(id){await page.waitForFunction(id=>window.engineModelTest?.().engine?.userData.layout===(id==='bmw-s54'?'inline-six':'v8')&&!document.getElementById('engine').disabled,id,{timeout:60000});}
try{
 await page.goto(origin+prefix+'engine-models.html');await viewerReady('bmw-s54');let prior;
 for(const id of ['bmw-s54','bmw-s65','bmw-s54']){
  if(await page.locator('#engine').inputValue()!==id)await page.selectOption('#engine',id);await viewerReady(id);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const normal=await page.evaluate(()=>{const s=engineModelTest();return {parts:s.parts.length,geometry:s.renderer.info.memory.geometries,triangles:s.renderer.info.render.triangles,pos:s.parts.map(p=>p.o.position.toArray())};});assert.ok(normal.parts>=40&&normal.parts<=70);assert.ok(normal.triangles<70000);if(id==='bmw-s54'&&prior)assert.equal(normal.geometry,prior.geometry,'Repeat switching does not retain old GPU geometry');if(id==='bmw-s54')prior=normal;
  await page.screenshot({path:join(artifacts,id+'-mobile.png')});await page.click('#explode');await page.waitForFunction(()=>engineModelTest().amount===1);
  assert.ok(await page.evaluate(()=>engineModelTest().parts.some(p=>p.o.position.distanceTo(p.base)>.2)));await page.screenshot({path:join(artifacts,id+'-exploded.png')});await page.click('#explode');await page.waitForFunction(()=>engineModelTest().amount===0);assert.ok(await page.evaluate(()=>engineModelTest().parts.every(p=>p.o.position.distanceTo(p.base)<1e-8)));
  console.log('PRIVATE_ENGINE_VIEWER_OK',id,normal.parts,'drawables',normal.triangles,'triangles',normal.geometry,'geometries');
 }
 // Use the actual private F82 bay, which supports both conversions.
 await page.goto(origin+prefix+'?screen=customize&car=bmw-m4-f82');await page.waitForFunction(()=>window.engineGarageTest?.().currentCar?.userData.vehicleId==='bmw-m4-f82'&&engineGarageTest().loading.style.display==='none',null,{timeout:90000});
 await page.getByRole('button',{name:'Engine',exact:true}).click();assert.equal(await page.getByRole('link',{name:'VIEW NEW 3D ENGINE MODELS'}).count(),1);
 const report=await page.evaluate(async prefix=>{
  const {loadEngineReplica}=await import(prefix+'engineReplicas.js'),api=await import(prefix+'engineModels.js'),car=engineGarageTest().currentCar,result=[];
  for(const swap of ['bmw-s54','bmw-s65','bmw-s54']){
   await loadEngineReplica(swap);api.setEngineInstalled(car,false);api.applyEngineModel(car,{swap});api.openEngineStand(car);let motor=api.engineStandMotor(car);if(!motor?.userData.modularReplica)throw Error('New model was not fitted: '+swap);const names=motor.children.map(o=>o.name);api.setEngineCutaway(car,true);for(let i=0;i<30;i++)api.stepEngineExplosion(car,.05);const expanded=motor.children.some(o=>o.position.y>.30);api.setEngineCutaway(car,false);for(let i=0;i<30;i++)api.stepEngineExplosion(car,.05);api.setEngineInstalled(car,true);const mount=car.getObjectByName('EngineBayMount');result.push({swap,layout:mount.children[0].userData.layout,count:mount.children.length,expanded,names,modular:mount.children[0].userData.modularReplica});
  }
  api.setEngineInstalled(car,false);api.applyEngineModel(car,{});api.setEngineInstalled(car,true);result.push({restored:car.getObjectByName('EngineBayMount').children[0].userData.layout==='authored-stock'});return result;
 },prefix);
 for(const r of report.slice(0,-1)){assert.equal(r.count,1);assert.equal(r.modular,true);assert.equal(r.expanded,true);for(const n of ['EngineBlock','Piston','ValveCover','IntakePlenum'])assert.ok(r.names.includes(n));}assert.equal(report.at(-1).restored,true);
 assert.deepEqual(errors,[]);assert.deepEqual(publicWrites,[]);console.log('PRIVATE_ENGINE_GARAGE_OK actual F82 bay, both modular models, repeated exclusive replacement, physical cutaway/reassembly, original restoration and public-write isolation');
}finally{await browser.close();await app.gameServer.gracefullyShutdown(false);await rm(dir,{recursive:true,force:true});}
process.exit();
