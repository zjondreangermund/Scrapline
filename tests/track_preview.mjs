// Browser smoke and actual game screenshots, on an isolated disposable server.
import {chromium} from 'playwright';
import {startServer} from '../server.mjs';
import {mkdtemp, mkdir, rm, readFile, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
const out=resolve('builds/track-preview');await mkdir(out,{recursive:true});const directory=await mkdtemp(join(tmpdir(),'crank-preview-'));
const server=await startServer({listenPort:0,hostname:'127.0.0.1',signals:false,garageDirectory:directory});
let browser;const report={screenshots:[],errors:[],tracks:[]};const root=resolve('node_modules/three');
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1,isMobile:false});
 page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,350));});
 await page.route('https://cdn.jsdelivr.net/npm/three@0.169.0/**',async route=>{const p=new URL(route.request().url()).pathname.split('/three@0.169.0/')[1];try{const path=resolve(root,p);if(!path.startsWith(root+'/'))throw Error('Invalid dependency');await route.fulfill({status:200,contentType:'text/javascript',body:await readFile(path)});}catch(e){await route.abort();}});
 const origin='http://127.0.0.1:'+server.port;
 await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});
 await page.locator('#garage-welcome-new').click({timeout:30000});
 await page.waitForFunction(()=>document.querySelector('#quick-venue')?.options.length===5,{timeout:90000});
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('#loading')).display==='none',{timeout:120000});
 await page.locator('[data-lobby="quick"]').click();
 await page.locator('#quick-rival').selectOption('rook');
 for(const id of ['red-ridge','coastal-circuit','salt-flats','ironline']){
   await page.locator('#quick-venue').selectOption(id);
   await page.locator('#race-start').click();
   await page.waitForFunction(()=>document.body.classList.contains('in-race'),{timeout:120000});
   const light=page.locator('#lighting-mode');if(await light.count()){for(let i=0;i<3&&!(await light.innerText()).includes('DAY');i++)await light.evaluate(el=>el.click());}
   await page.waitForTimeout(2500);
   const path=join(out,id+'-staging.png');await page.screenshot({path});report.screenshots.push(id+'-staging.png');
   const name=await page.locator('#race-venue-title').innerText();const expected={'red-ridge':'Red Ridge Raceway','coastal-circuit':'Coastal Circuit','salt-flats':'Salt Flats Dragway','ironline':'Ironline Motorsports Park'}[id];if(name!==expected)throw Error('Wrong venue: '+name);
   report.tracks.push({id,name,staging:true});
   await page.locator('#back-garage').click();await page.waitForFunction(()=>!document.body.classList.contains('in-race'));
 }
}catch(e){report.errors.push(String(e));if(browser){try{const p=browser.contexts()[0]?.pages()[0];if(p)await p.screenshot({path:join(out,'failure-diagnostic.png')});}catch{}}throw e;}finally{await writeFile(join(out,'report.json'),JSON.stringify(report,null,2));console.log('TRACK_PREVIEW_REPORT',JSON.stringify(report));if(browser)await browser.close();await server.gameServer.gracefullyShutdown(false);await rm(directory,{recursive:true,force:true});}
