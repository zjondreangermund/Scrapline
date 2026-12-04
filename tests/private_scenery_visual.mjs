// Use actual private preview code in a disposable local browser only.
// The real access gate is separately tested; no owner access token in CI.
import {chromium} from 'playwright';
import {startServer} from '../server.mjs';
import {mkdtemp,mkdir,rm,readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
const out=resolve('builds/private-scenery');await mkdir(out,{recursive:true});const dir=await mkdtemp(join(tmpdir(),'crank-visual-'));
const server=await startServer({listenPort:0,hostname:'127.0.0.1',signals:false,garageDirectory:dir});
const origin='http://127.0.0.1:'+server.port,root=resolve('node_modules/three'),report={screenshots:[],errors:[],venues:[]};let browser,page;
try{
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox']});
 page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
 page.on('pageerror',e=>report.errors.push(e.message));
 await page.route(origin+'/track-test/ci-fixture/**',async route=>{const n=new URL(route.request().url()).pathname.split('/').pop()||'index.html';if(!['index.html','preview.js','scene.js'].includes(n)){await route.abort();return;}await route.fulfill({status:200,contentType:n.endsWith('.html')?'text/html':'text/javascript',body:await readFile('web/track-test/'+n)});});
 await page.route('https://cdn.jsdelivr.net/npm/three@0.169.0/**',async route=>{const p=new URL(route.request().url()).pathname.split('/three@0.169.0/')[1];try{const path=resolve(root,p);if(!path.startsWith(root+'/'))throw Error('Invalid dependency');await route.fulfill({status:200,contentType:'text/javascript',body:await readFile(path)});}catch{await route.abort();}});
 await page.goto(origin+'/track-test/ci-fixture/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelector('#venue')?.options.length===5&&!!document.querySelector('canvas'),{timeout:90000});
 const capture=async name=>{await page.waitForTimeout(600);await page.screenshot({path:join(out,name+'.png'),timeout:45000});report.screenshots.push(name+'.png');};
 for(const id of ['coastal-circuit','ironline','red-ridge','salt-flats','street']){
  await page.locator('#venue').selectOption(id);if(id==='ironline')await page.waitForFunction(()=>Number(document.querySelector('#status').dataset.cars)===24,{timeout:90000});await page.waitForFunction(()=>!document.getElementById('status').textContent.includes('Loading'),{timeout:90000});
  const status=await page.locator('#status').innerText();assert.doesNotMatch(status,/unavailable/i);const crowd=Number(await page.locator('#status').getAttribute('data-people')||0);if(['coastal-circuit','ironline','red-ridge'].includes(id))assert.ok(crowd>=2,'Crowd missing '+id);if(id==='ironline'){assert.equal(crowd,320);assert.equal(await page.locator('#buildings').textContent(),'PADDOCK');}report.venues.push({id,crowd,cars:Number(await page.locator('#status').getAttribute('data-cars')),status});
  await capture(id+'-start');if(id!=='salt-flats'){await page.locator('#buildings').click();await capture(id+'-buildings');}
  if(['coastal-circuit','ironline'].includes(id)){await page.locator('#crowd-view').click();await capture(id+'-stands');await page.locator('#distance').selectOption('800');await page.locator('#finish').click();await capture(id+'-800m-finish');}
 }
 await page.setViewportSize({width:390,height:844});await page.locator('#venue').selectOption('coastal-circuit');await page.waitForFunction(()=>!document.getElementById('status').textContent.includes('Loading'));await capture('coastal-mobile');assert.deepEqual(report.errors,[]);
}catch(e){report.errors.push(String(e));try{await page?.screenshot({path:join(out,'failure.png')});}catch{}throw e;}finally{await writeFile(join(out,'report.json'),JSON.stringify(report,null,2));console.log('PRIVATE_SCENERY_VISUAL',JSON.stringify(report));await browser?.close();await server.gameServer.gracefullyShutdown(false);await rm(dir,{recursive:true,force:true});}
