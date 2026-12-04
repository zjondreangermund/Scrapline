// Browser integration on an isolated local server and disposable garage only.
import {chromium} from 'playwright';
import {startServer} from '../server.mjs';
import {mkdtemp,mkdir,rm,readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';import {tmpdir} from 'node:os';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const key='localtestonly1234567890123456789',hash=createHash('sha256').update(key).digest('hex'),directory=await mkdtemp(join(tmpdir(),'crank-story-visual-')),out=resolve('builds/career-story');await mkdir(out,{recursive:true});
const server=await startServer({listenPort:0,hostname:'127.0.0.1',signals:false,garageDirectory:directory,careerPreviewHash:hash}),origin='http://127.0.0.1:'+server.port,root=resolve('node_modules/three');let browser,page;const report={errors:[],shots:[],httpErrors:[],consoleErrors:[]};
try{
 const session=await fetch(origin+'/api/garage/session',{method:'POST',headers:{'Content-Type':'application/json','X-CRANK-Garage':'1'},body:'{}'}),cookie=session.headers.getSetCookie()[0].split(';')[0];
 const setup=await fetch(origin+'/api/garage/setup',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json','X-CRANK-Garage':'1'},body:'{}'}),cookies=setup.headers.getSetCookie().map(s=>{const [name,value]=s.split(';')[0].split('=');return {name,value,domain:'127.0.0.1',path:'/',httpOnly:true};});
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox']});
 const context=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1});await context.addCookies(cookies);page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});page.on('response',r=>{if(r.status()>=400&&r.url().includes('/api/'))report.httpErrors.push({url:new URL(r.url()).pathname,status:r.status()});});
 await page.route('https://cdn.jsdelivr.net/npm/three@0.169.0/**',async route=>{const p=new URL(route.request().url()).pathname.split('/three@0.169.0/')[1],file=resolve(root,p);assert.ok(file.startsWith(root+'/'));await route.fulfill({status:200,contentType:'text/javascript',body:await readFile(file)});});
 const capture=async name=>{const options={path:join(out,name+'.png'),animations:'disabled',timeout:45000};try{await page.screenshot(options);}catch(e){if(e.name!=='TimeoutError')throw e;report.captureRetries=(report.captureRetries||0)+1;await page.screenshot(options);}report.shots.push(name);};
 await page.goto(origin+'/career-test/'+key+'/',{waitUntil:'domcontentloaded'});await page.locator('#career-story').waitFor({state:'visible',timeout:90000});await capture('01-workshop-prologue');
 const finishScene=async()=>{while(await page.locator('#career-story').getByRole('button',{name:'NEXT →',exact:true}).count())await page.locator('#career-story').getByRole('button',{name:'NEXT →',exact:true}).click();};
 await finishScene();await page.locator('#career-story').getByRole('button',{name:'CONTINUE',exact:true}).click();await page.locator('#career-story').waitFor({state:'hidden'});
 await page.locator('[data-career-tab=garage]').click();await page.locator('#career-starters article').filter({has:page.getByText('VW Golf Mk1',{exact:true})}).getByRole('button').click();await page.locator('#career-story').waitFor({state:'visible'});await finishScene();await page.locator('#career-story').getByRole('button',{name:'Let them underestimate us.'}).click();await page.locator('#career-story').waitFor({state:'hidden'});await capture('02-first-chapter');
 await page.locator('[data-career-tab=workshop]').click();await page.locator('#career-workshop-nav').getByRole('button',{name:'GEARBOX',exact:true}).click();await capture('03-career-workshop');
 await page.getByLabel('Career gearbox',{exact:true}).selectOption('automatic-conversion');await page.locator('#career-workshop').getByRole('button',{name:'INSTALL · 5,000 CR',exact:true}).click();await page.locator('[data-career-tab=events]').click();
 await page.setViewportSize({width:390,height:844});await capture('04-phone-career');
 const overflow=await page.locator('#career-panel').evaluate(el=>el.scrollWidth>el.clientWidth+2);assert.equal(overflow,false,'career panel overflows portrait viewport');
 await page.setViewportSize({width:844,height:390});await capture('05-landscape-career');
 await page.locator('[data-career-tab=challenges]').click();await capture('06-challenges');await page.locator('#career-challenge-nav').getByRole('button',{name:'WEEKLY',exact:true}).click();assert.equal(await page.locator('#career-challenges>article').count(),3);await page.locator('[data-career-tab=events]').click();
 await page.setViewportSize({width:1280,height:720});await page.locator('#career-regions').getByRole('button',{name:'RACE · 0 CR',exact:true}).click();
 await page.locator('#warmup-controls').waitFor({state:'visible',timeout:90000});await page.waitForTimeout(1200);await capture('06-private-career-track');
 // Returning from a real connected room must preserve the entry and isolate saves.
 await page.locator('#back-garage').click();await page.locator('#career-panel').waitFor({state:'visible',timeout:15000});if(await page.locator('#career-story').isVisible())await page.locator('#career-story').getByRole('button',{name:'SKIP SCENE',exact:true}).click();await page.locator('#career-story').waitFor({state:'hidden'});await page.locator('#career-refresh').click();await capture('07-return-to-career');
 assert.deepEqual(report.errors,[]);
 console.log('CAREER_VISUAL_OK',JSON.stringify(report));
}catch(e){report.errors.push(String(e));await page?.screenshot({path:join(out,'failure.png'),timeout:10000}).catch(()=>{});throw e;}finally{await writeFile(join(out,'report.json'),JSON.stringify(report,null,2));await browser?.close();await server.gameServer.gracefullyShutdown(false);await rm(directory,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
