import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {mkdtemp,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';
const require=createRequire(process.env.CRANK_BROWSER_TOOLS||import.meta.url),mod=require('@sparticuz/chromium'),chromium=mod.default||mod,{chromium:pw}=require('playwright-core'),key='p'.repeat(32);
process.env.CRANK_WORLD_PREVIEW_HASH=createHash('sha256').update(key).digest('hex');
const {startServer}=await import('../server.mjs'),dir=await mkdtemp(join(tmpdir(),'powertrain-')),app=await startServer({listenPort:0,hostname:'127.0.0.1',signals:false,garageDirectory:dir}),browser=await pw.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:true}),context=await browser.newContext({viewport:{width:412,height:824}}),page=await context.newPage(),errors=[],publicWrites=[],prefix='/track-test/'+key+'/garage/';
page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(['POST','PATCH','PUT'].includes(r.method())&&new URL(r.url()).pathname.startsWith('/api/'))publicWrites.push(r.url());});
await page.route('**/world.html*',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace('</script></body>',"window.powertrainWorld=()=>({ready,drive,profile,mods});</script></body>")});});
await page.route('**/garage/app.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text())+'\nwindow.powertrainTest=()=>({currentCar,race,selectVehicle,engineMods,workshop,syncEngine});'});});
async function ready(id){await page.waitForFunction(id=>window.powertrainTest?.().currentCar?.userData.vehicleId===id&&document.querySelector('#loading').style.display==='none',id,{timeout:90000});}
try{
 await page.goto('http://127.0.0.1:'+app.port+prefix+'?car=bmw-e36');await ready('bmw-e36');
 await page.getByRole('button',{name:'Engine',exact:true}).click();await page.locator('[data-engine-filter=swap]').click();
 assert.ok(await page.locator('#engine-swap option').count()>4);
 assert.equal(await page.locator('#engine-swap').isDisabled(),false);
 await page.locator('#engine-swap + .part-row [data-part=bmw-s54]').click();
 assert.equal(await page.evaluate(()=>powertrainTest().engineMods.swap),'bmw-s54');
 assert.match(await page.locator('#engine-swap').locator('..').textContent(),/Naturally aspirated six/);
 assert.match(await page.locator('#engine-power').textContent(),/1440 kg/);
 await page.evaluate(()=>crankCloudGarage.flush());await page.reload();await ready('bmw-e36');
 assert.equal(await page.evaluate(()=>powertrainTest().engineMods.swap),'bmw-s54');
 await page.getByRole('button',{name:'Engine',exact:true}).click();await page.locator('[data-engine-filter=external]').click();
 await page.locator('#engine-cooling + .part-row [data-part=race]').click();
 assert.match(await page.locator('#engine-cooling').locator('..').textContent(),/extra plumbing adds weight/);
 const report=await page.evaluate(async prefix=>{
  const {vehicleProfile}=await import(prefix+'vehicles.js'),{enginePower}=await import(prefix+'engineUpgrades.js'),physics=await import(prefix+'racePhysics.js');
  const result={};
  function run(id,mods,distance=402.336){const profile=vehicleProfile(id,mods),v=physics.newVehicle(enginePower(profile,mods),profile.drivetrain);v.rpm=(profile.launch.min+profile.launch.max)/2;physics.beginLaunch(v,'perfect',profile.traction);for(let i=0;i<12000&&!v.stats.finished;i++)physics.advanceVehicle(v,1/120,1,true);return {et:v.stats.raceET,speed:v.speed,mass:profile.mass.massKg,heat:v.engineHeat,voice:profile.audio.synthesis?.previewVoice,axle:profile.traction.drivenAxle};}
  result.light=run('toyota-ae86',{swap:'toyota-2jz'});result.heavy=run('bmw-e39',{swap:'toyota-2jz'});result.stock=run('bmw-e36',{});result.swap=run('bmw-e36',{swap:'bmw-s54'});
  const p=vehicleProfile('bmw-e36',{}),hot=physics.newVehicle(enginePower(p,{}),p.drivetrain),coldProfile=vehicleProfile('bmw-e36',{cooling:'race'}),cold=physics.newVehicle(enginePower(coldProfile,{cooling:'race'}),coldProfile.drivetrain);
  for(let i=0;i<120*20;i++){physics.advanceFreeRev(hot,1/120,.9);physics.advanceFreeRev(cold,1/120,.9);}result.heat={hot:hot.engineHeat,cold:cold.engineHeat};
  const {advanceEngineCondition}=await import(prefix+'engineCondition.js');const weak=physics.newVehicle(1,p.drivetrain),strongP=vehicleProfile('bmw-e36',{rods:'race',bearings:'race',gasket:'race',oilpump:'race'}),strong=physics.newVehicle(1,strongP.drivetrain);
  for(let i=0;i<120*15;i++){weak.rpm=weak.tune.limiter;strong.rpm=strong.tune.limiter;advanceEngineCondition(weak,1/120,1);advanceEngineCondition(strong,1/120,1);}result.durability={weak:weak.engineHealth,strong:strong.engineHealth};
  // A changed mass only must change acceleration, with engine power held constant.
  const a=physics.newVehicle(1.5,{...p.drivetrain,massKg:1000}),b=physics.newVehicle(1.5,{...p.drivetrain,massKg:1800});a.started=b.started=true;for(let i=0;i<120;i++){physics.advanceVehicle(a,1/120,1);physics.advanceVehicle(b,1/120,1);}result.massOnly={light:a.speed,heavy:b.speed};
  return result;
 },prefix);
 assert.ok(report.light.et<report.heavy.et,JSON.stringify(report));assert.ok(report.swap.et<report.stock.et);assert.ok(report.massOnly.light>report.massOnly.heavy);assert.ok(report.heat.cold<report.heat.hot);assert.ok(report.durability.strong>report.durability.weak);assert.equal(report.swap.axle,'rear');
 console.log('PRIVATE_POWERTRAIN_PHYSICS',JSON.stringify(report));
 // Exercise dedicated engine removal/replacement on actual server-hosted models.
 for(const id of ['supra-mk4','bmw-m3-e92','bmw-m4-f82']){
  await page.evaluate(id=>powertrainTest().selectVehicle(id),id);await ready(id);
  const r=await page.evaluate(async({id,prefix})=>{
   const api=await import(prefix+'engineModels.js'),catalog=await import(prefix+'engineUpgrades.js'),car=powertrainTest().currentCar;
   if(!api.prepareEngineBay(car)){const names=[];car.traverse(o=>{if(/engine|Bonnet/.test(o.name))names.push(o.name);});return {supported:false,names};}const stock=car.getObjectByName('EngineAssembly'),stockId=stock.uuid;const original=[];stock.traverse(o=>{if(o.isMesh)original.push(o.uuid);});
   const choices=catalog.availableSwaps(id),swap=choices[0][0];api.setEngineInstalled(car,false);api.applyEngineModel(car,{swap});api.setEngineInstalled(car,true);const fitted=car.getObjectByName('EngineBayMount').children[0];const count=car.getObjectByName('EngineBayMount').children.length;
   api.setEngineInstalled(car,false);api.applyEngineModel(car,{});api.setEngineInstalled(car,true);return {supported:true,count,swap,layout:fitted.userData.layout,restored:car.getObjectByName('EngineAssembly').uuid===stockId,original:original.length};
  },{id,prefix});
  assert.equal(r.supported,true,id+' '+JSON.stringify(r));assert.equal(r.count,1);assert.equal(r.restored,true);assert.ok(r.original>0);console.log('PRIVATE_AUTHORED_ENGINE_BAY',id,JSON.stringify(r));
 }
 await page.goto('http://127.0.0.1:'+app.port+'/track-test/'+key+'/world.html?car=bmw-e36');
 await page.waitForFunction(()=>window.powertrainWorld?.().ready,null,{timeout:120000});
 const world=await page.evaluate(()=>{const w=powertrainWorld();return {swap:w.mods.swap,cooling:w.mods.cooling,mass:w.drive.tune.massKg,power:w.drive.power,profileMass:w.profile.mass.massKg};});
 assert.equal(world.swap,'bmw-s54');assert.equal(world.cooling,'race');assert.equal(world.mass,1445);assert.equal(world.profileMass,world.mass);console.log('PRIVATE_WORLD_POWERTRAIN_OK',JSON.stringify(world));
 await mkdir('builds/private-powertrain',{recursive:true});await page.screenshot({path:'builds/private-powertrain/mobile.png'});
 assert.deepEqual(errors,[]);assert.deepEqual(publicWrites,[]);console.log('PRIVATE_POWERTRAIN_BROWSER_OK mobile UI, swap filtering, distinct descriptions, save/reload, mass/heat/durability simulations, three actual authored bays, no public writes');
}finally{await browser.close();await app.gameServer.gracefullyShutdown(false);await rm(dir,{recursive:true,force:true});}
process.exit();
