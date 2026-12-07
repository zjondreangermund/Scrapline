import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdtemp,mkdir,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startServer} from '../server.mjs';
import {parseTune} from '../web/tunePresets.js';

const require=createRequire(process.env.CRANK_BROWSER_TOOLS||import.meta.url),mod=require('@sparticuz/chromium'),chromium=mod.default||mod,{chromium:pw}=require('playwright-core');
const dir=await mkdtemp(join(tmpdir(),'crank-export-browser-')),app=await startServer({listenPort:0,hostname:'127.0.0.1',signals:false,garageDirectory:dir}),origin='http://127.0.0.1:'+app.port,browser=await pw.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:true});
await mkdir('builds/tune-export',{recursive:true});
try{
 for(const apk of [false,true]){
  const context=await browser.newContext({acceptDownloads:true,viewport:{width:412,height:824},...(apk?{userAgent:'Mozilla/5.0 Android CRANKAndroid/1.0.3'}:{})});
  await context.route('**/app.js',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text())+'\nwindow.exportTest=()=>({currentCar,tuning,tuningLock,loading});'});});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  assert.equal((await page.request.post(origin+'/api/garage/session',{headers:{'X-CRANK-Garage':'1'},data:{}})).status(),200);
  await page.goto(origin);await page.waitForFunction(()=>window.exportTest?.().currentCar&&exportTest().loading.style.display==='none',null,{timeout:90000});
  await page.click('[data-lobby=customize]');await page.getByRole('button',{name:'Engine',exact:true}).click();await page.click('[data-engine-filter=tune]');
  await page.fill('#tune-name','Quarter mile 🚗');await page.click('#tune-save-as');await page.waitForFunction(()=>document.getElementById('tune-presets').value==='Quarter mile 🚗');
  const snapshot=()=>page.evaluate(()=>({tuning:exportTest().tuning,saves:Object.fromEntries(Object.entries(localStorage).filter(([k])=>k==='crank-tune-presets-v1'||k.startsWith('scrapline-garage-preferences-')||k==='scrapline-racer-name'))}));
  const before=await snapshot(),[download]=await Promise.all([page.waitForEvent('download'),page.click('#tune-export')]);
  assert.equal(download.suggestedFilename(),'Quarter-mile---.crank-tune.json');
  const data=JSON.parse(await readFile(await download.path(),'utf8')),car=await page.evaluate(()=>exportTest().currentCar.userData.vehicleId),gearbox=await page.evaluate(()=>exportTest().currentCar.userData.gearbox||'factory');
  assert.deepEqual(parseTune(data,car,gearbox).tuning,before.tuning);assert.equal(data.name,'Quarter mile 🚗');assert.deepEqual(await snapshot(),before,'Export must preserve active tune, presets and player saves');
  const response=await fetch(download.url());assert.equal(response.status,200);assert.deepEqual(await response.json(),data,'APK external browser can download without the game cookie');
  const link=page.locator('#tune-export-link');await link.scrollIntoViewIfNeeded();assert.equal(await link.isVisible(),true);await page.screenshot({path:'builds/tune-export/'+(apk?'apk':'browser')+'.png'});
  const [retry]=await Promise.all([page.waitForEvent('download'),link.click()]);assert.deepEqual(JSON.parse(await readFile(await retry.path(),'utf8')),data);assert.deepEqual(await snapshot(),before);
  await page.locator('#tune-file').setInputFiles({name:download.suggestedFilename(),mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});await page.waitForFunction(()=>exportTest().tuningLock.editing);assert.deepEqual(await page.evaluate(()=>exportTest().tuningLock.value),data.tuning);await page.click('#tuning-cancel');assert.deepEqual(await snapshot(),before,'Import preview cancellation must preserve saves');
  assert.deepEqual(errors,[]);await context.close();console.log('TUNE_EXPORT_BROWSER_OK',apk?'APK user agent':'browser','real Export button, download fallback, cookie-free handoff, exact import preview, unchanged player saves');
 }
}finally{await browser.close();await app.gameServer.gracefullyShutdown(false);await rm(dir,{recursive:true,force:true});}
process.exit();
