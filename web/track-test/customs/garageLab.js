import {engineBlown,engineFailureMessage} from './engineFailure.js';
import {EngineFailureFx} from './engineFailureFx.js';
import * as T from 'three';
import {openEngineStand,closeEngineStand,animateEngineStand,animateInstalledEngine,setEngineCutaway,engineStandMotor,engineBayStatus,beginEngineTransfer,stepEngineTransfer,finishEngineTransfer,inspectEnginePart,stepEngineExplosion} from './engineModels.js';
import {buildDyno} from './workshopEquipment.js';
import {dynoMotion,createManualDyno,manualDynoShift,manualDynoStep,createAutoDyno,autoDynoStep} from './workshopDyno.js';
import {SERVICE_PARTS,serviceSetup,serviceCondition,partHealth,serviceRepairQuote,repairService,recordService} from './workshopService.js';
import {vehicleProfile} from './vehicles.js';
import {enginePower} from './engineUpgrades.js';
import {newVehicle,advanceFreeRev} from './racePhysics.js';
import {advanceEngineCondition} from './engineCondition.js';
import {drivingAudioProfile} from './drivingAudio.js';
import {spinWheel} from './carDetails.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function disposeEquipment(root){
 const geometry=new Set(),materials=new Set();
 root.traverse(o=>{if(o.isMesh){geometry.add(o.geometry);materials.add(o.material);}});
 root.removeFromParent();geometry.forEach(g=>g.dispose());materials.forEach(m=>{m.map?.dispose();m.dispose();});
}
export function drawDynoGraph(svg,current,previous){
 const doc=svg.ownerDocument,ns='http://www.w3.org/2000/svg';
 svg.replaceChildren();if(!current?.samples?.length)return;
 const all=[...current.samples,...(previous?.samples||[])],maxRpm=Math.max(...all.map(p=>p.rpm)),maxPower=Math.max(1,...all.map(p=>p.kw)),maxTorque=Math.max(1,...all.map(p=>p.torque));
 function element(name,attributes){const n=doc.createElementNS(ns,name);for(const [k,v] of Object.entries(attributes))n.setAttribute(k,String(v));svg.append(n);return n;}
 for(let i=0;i<=4;i++)element('line',{x1:30,x2:302,y1:12+i*30,y2:12+i*30,stroke:'#34404e','stroke-width':1});
 for(let i=0;i<=4;i++){const x=30+i*68;element('line',{x1:x,x2:x,y1:12,y2:132,stroke:'#34404e','stroke-width':1});element('text',{x,y:147,fill:'#bac5cf','font-size':9,'text-anchor':'middle'}).textContent=String(Math.round(maxRpm*i/4));}
 const plot=(data,key,max,color,dash='')=>element('polyline',{points:data.samples.map(p=>(30+p.rpm/maxRpm*272).toFixed(2)+','+(132-p[key]/max*120).toFixed(2)).join(' '),fill:'none',stroke:color,'stroke-width':2,'stroke-dasharray':dash});
 if(previous?.samples?.length)plot(previous,'kw',maxPower,'#9ba3af','5 4');
 plot(current,'kw',maxPower,'#e8ad58');plot(current,'torque',maxTorque,'#61c3d8');
 element('text',{x:30,y:10,fill:'#e8ad58','font-size':9}).textContent=maxPower.toFixed(1)+' kW';
 element('text',{x:302,y:10,fill:'#61c3d8','font-size':9,'text-anchor':'end'}).textContent=maxTorque.toFixed(1)+' Nm';
}
export function createGarageLab({doc,scene,getCar,getBuild,getRace,canWork,getService,setService,onDirty,focus,notice,onTransfer=()=>{},onStateChange=()=>{},canStart=()=>true}){
 const $=id=>doc.getElementById(id);let mode=null,stand=null,dyno=null,test=null,viewCar=null,dynoPedal=0;
 const notify=()=>onStateChange({mode,running:!!test});
 const history=new Map(),failureFx=new EngineFailureFx(scene);
 const profile=()=>{const car=getCar(),build=getBuild();return vehicleProfile(car.userData.vehicleId||'golf-mk1',build.mods,car.userData.gearbox);};
 function sync(){
  const car=getCar(),bay=engineBayStatus(car),s=serviceSetup(getService()),build=getBuild(),busy=bay.transferring;
  $('engine-stand-view').disabled=!car||!bay.supported||bay.installed||busy;
  $('dyno-view').disabled=!car||!!car.userData.engineRemoved||busy;$('installed-engine-test').disabled=!car||!!car.userData.engineRemoved;const motor=engineStandMotor(car);$('engine-cutaway').hidden=mode!=='stand'||!motor||motor.userData.layout==='authored-stock';$('engine-cutaway').textContent=motor?.userData.cutaway?'REASSEMBLE ENGINE':'EXPLODE ENGINE';$('engine-isolate-label').hidden=mode!=='stand'||!motor?.userData.cutaway;$('engine-isolate').value=motor?.userData.inspectedPart||'';
  $('workshop-lab').hidden=!mode;
  $('workshop-test-start').disabled=!mode||!!test&&!test.resultPosted||busy;
  $('workshop-test-stop').disabled=!test;
  $('workshop-rev').disabled=!test||mode==='dyno';$('dyno-gear-label').hidden=mode!=='dyno';$('dyno-gear').disabled=!!test&&!test.resultPosted;const auto=($('dyno-mode')?.value||'auto')==='auto';$('dyno-gear-label').hidden=mode!=='dyno'||!auto;if($('dyno-mode'))$('dyno-mode').disabled=!!test&&!test.resultPosted;const gears=(car?profile()?.drivetrain?.gears?.length:6)||6;if($('dyno-gear').options.length!==gears){const old=$('dyno-gear').value;$('dyno-gear').replaceChildren(new doc.defaultView.Option('Recommended (4th)','auto'),...Array.from({length:gears-1},(_,i)=>new doc.defaultView.Option('Gear '+(i+1),String(i+1))));$('dyno-gear').value=[...$('dyno-gear').options].some(o=>o.value===old)?old:'auto';}$('workshop-test-start').textContent=mode==='dyno'?(auto?'RUN AUTO DYNO':'START MANUAL DYNO'):'START ENGINE';
  $('dyno-drive-controls').hidden=mode!=='dyno'||auto;doc.body.classList.toggle('dyno-driving',mode==='dyno');
  $('dyno-pedal').disabled=mode!=='dyno'||auto;$('dyno-shift').disabled=!test||mode!=='dyno'||test.vehicle.gear>=test.vehicle.tune.gears.length-1;
  $('workshop-lab-label').textContent=mode==='transfer'?'ENGINE HOIST · TRANSFER IN PROGRESS':mode==='stand'?'ENGINE STAND · TEST BENCH':mode==='installed'?'INSTALLED ENGINE · IGNITION TEST':'CHASSIS DYNO · REFERENCE SIMULATION';
  const failure=$('engine-failure-status'),condition=serviceCondition(s,build.mods,car?.userData.vehicleId);if(failure){failure.hidden=!engineBlown(condition);failure.textContent=failure.hidden?'':engineFailureMessage(condition);}
  $('workshop-service-credits').textContent=s.credits.toLocaleString()+' service credits'+(s.repairDebt?' · '+s.repairDebt.toLocaleString()+' CR repair balance owed':'');
  for(const [id,p] of Object.entries(SERVICE_PARTS)){
   const health=partHealth(s,build.mods,id),quote=serviceRepairQuote(s,build.mods,id),button=$('service-'+id);
   button.textContent=p.label+' · '+Math.round(health)+'% · '+quote.cost+' cr'+(quote.owed&&quote.canRepair?' · '+quote.owed+' CR FROM FUTURE RACE EARNINGS':'');
   button.disabled=!car||!!test||busy||quote.cost===0||!quote.canRepair;
  }
 }
 function stopTest(){
  if(!test)return;
  failureFx.clear();const old=test;test=null;dynoPedal=0;$('dyno-pedal').classList.remove('pressed');getRace()?.audio.stop();$('workshop-rev').value='0';
  if(old.car===getCar())setService(recordService(getService(),old.mods,old.vehicle));
  if(old.mode==='stand')animateEngineStand(old.car,0,0);else if(old.mode==='installed')animateInstalledEngine(old.car,0,0);
  if(dyno){dyno.car.position.copy(dyno.loadedPosition);dyno.car.quaternion.copy(dyno.restQuaternion);dyno.updateTieDowns();}
  $('workshop-live').textContent=engineBlown(old.vehicle)?engineFailureMessage(old.vehicle):'Engine stopped · condition saved';onDirty();sync();notify();
 }
 function close(resetCamera=true){
  failureFx.clear();
  stopTest();
  if(viewCar){const transferring=engineBayStatus(viewCar).transferring;if(transferring)finishEngineTransfer(viewCar);closeEngineStand(viewCar);if(transferring)onTransfer();}
  if(dyno){dyno.car.position.copy(dyno.restPosition);disposeEquipment(dyno.root);dyno=null;}
  const wasOpen=!!mode;mode=null;stand=null;viewCar=null;
  if(wasOpen&&resetCamera)focus(null);
  onDirty();sync();notify();
 }
 function permitted(){
  if(!getCar()||!canWork()){notice('Finish or leave the current race before workshop testing.');return false;}return true;
 }
 function transfer(install){
  if(!permitted()||engineBayStatus(getCar()).transferring)return false;
  stopTest();if(mode==='dyno'||mode==='installed')close(false);
  const car=getCar();stand=beginEngineTransfer(car,install,getBuild().mods);if(!stand)return false;
  viewCar=car;mode='transfer';$('dyno-results').hidden=true;$('workshop-live').textContent='Attaching lifting slings';
  focus(car);sync();onTransfer();onDirty();return true;
 }
 function showStand(){
  if(!permitted()||!getCar().userData.engineRemoved)return false;
  close(false);const car=getCar();stand=openEngineStand(car);if(!stand)return false;
  viewCar=car;mode='stand';$('dyno-results').hidden=true;$('workshop-live').textContent='Engine off · change parts or start the test bench';focus(stand);sync();onDirty();return true;
 }
 function showInstalled(){
  if(!permitted()||getCar().userData.engineRemoved)return false;
  close(false);viewCar=getCar();mode='installed';$('dyno-results').hidden=true;$('workshop-live').textContent='Ignition off · start and rev the installed engine';focus(viewCar);sync();onDirty();return true;
 }
 function showDyno(){
  if(!permitted())return false;const car=getCar();
  if(car.userData.engineRemoved){notice('Install an engine before using the dyno.');return false;}
  close(false);viewCar=car;mode='dyno';dyno=buildDyno(car,doc);dyno.car=car;dyno.restPosition=car.position.clone();dyno.wheelRest=dyno.wheels.map(w=>w.quaternion.clone());
  car.position.y+=.15;dyno.loadedPosition=car.position.clone();dyno.restQuaternion=car.quaternion.clone();dyno.forward=new T.Vector3(0,0,-1).applyQuaternion(car.quaternion).normalize();dyno.updateTieDowns();dyno.root.visible=true;scene.add(dyno.root);
  $('dyno-results').hidden=true;$('workshop-live').textContent='Ready · select automatic or manual, then run the dyno';focus(car);sync();notify();onDirty();return true;
 }
 function start(){
  if(test?.resultPosted)stopTest();
  if(!mode||mode==='transfer'||test||!permitted()||viewCar!==getCar()||!canStart())return;
  const car=getCar(),build=getBuild(),p=profile(),condition=serviceCondition(getService(),build.mods,car.userData.vehicleId);
  if(engineBlown(condition)){notice(engineFailureMessage(condition));$('workshop-live').textContent=engineFailureMessage(condition);return;}
  failureFx.clear();const vehicle=newVehicle(enginePower(p,build.mods),p.drivetrain,build.tuning);Object.assign(vehicle,condition);
  if(mode==='stand')setEngineCutaway(car,false);
  const audio=getRace()?.audio;if(!audio)return;
  audio.setProfile(drivingAudioProfile(p));audio.unlock();audio.startEngine?.(vehicle.tune.idle);
  test={car,mods:{...build.mods},mode,vehicle,elapsed:0};
  if(mode==='dyno'){
   test.automatic=($('dyno-mode')?.value||'auto')==='auto';if(test.automatic){test.driver=createAutoDyno(vehicle,$('dyno-gear').value);test.session=test.driver.session;}else test.session=createManualDyno(vehicle);test.motion={};test.profile=p;test.turbo=!!(p.audio?.forcedInduction||p.audio?.synthesis?.turbo||/turbo/i.test(p.audio?.character||''));
   $('dyno-results').hidden=true;
  }
  sync();notify();onDirty();
 }
 function showResult(result,car){
  const key=car.userData.vehicleId||'golf-mk1',previous=history.get(key);
  drawDynoGraph($('dyno-graph'),result,previous);
  const time=x=>Number.isFinite(x)?x.toFixed(2)+' s':'not reached';
  $('dyno-peak').textContent=result.peak.hp.toFixed(1)+' hp / '+result.peak.kw.toFixed(1)+' kW @ '+result.peak.rpm+' RPM';
  $('dyno-torque').textContent=result.peakTorque.torque.toFixed(1)+' Nm equivalent @ '+result.peakTorque.rpm+' RPM';
  $('dyno-estimates').textContent='Gear '+result.gear+' · '+result.samples.length+' measured RPM bands from your simulated pull';
  $('dyno-compare').textContent=previous?'Previous '+previous.peak.hp.toFixed(1)+' hp · change '+(result.peak.hp-previous.peak.hp>=0?'+':'')+(result.peak.hp-previous.peak.hp).toFixed(1)+' hp':'First run · next run will compare against this one';
  history.set(key,result);$('dyno-results').hidden=false;
 }
 function tick(dt){
  if(mode==='transfer'&&viewCar){const result=stepEngineTransfer(viewCar,dt);if(result){$('workshop-live').textContent=result.stage+' · '+Math.round(result.progress*100)+'%';onDirty();if(result.done){if(result.installed){mode=null;stand=null;viewCar=null;focus(getCar());}else{mode='stand';focus(stand);$('workshop-live').textContent='Engine on stand · ready to rebuild';}sync();onTransfer();}}return true;}
  if(mode==='stand'&&stepEngineExplosion(getCar(),dt))onDirty();
  if(!test)return false;
  if(!canWork()||test.car!==getCar()){close(false);return true;}
  dt=clamp(dt,0,.05);test.elapsed+=dt;const v=test.vehicle;
  let throttle=Number($('workshop-rev').value)/100,speed=0;
  if(test.mode!=='dyno'){
   advanceFreeRev(v,dt,throttle);if(test.mode==='stand')animateEngineStand(test.car,v.rpm,test.elapsed);else animateInstalledEngine(test.car,v.rpm,test.elapsed);
  }else{
   const beforeGear=v.gear,beforeRpm=v.rpm;const p=test.automatic?autoDynoStep(test.driver,dt,test.profile):manualDynoStep(test.session,dt,test.resultPosted?0:dynoPedal);if(test.automatic&&v.gear!==beforeGear){const to=v.tune.idle+v.speed*3.6/v.tune.gears[v.gear]*(v.tune.rpmAtTop-v.tune.idle);getRace().audio.gearChange?.(beforeRpm,Math.max(v.tune.idle,Math.min(v.tune.limiter,to)),test.profile.factoryGearbox==='dsg');}throttle=p.throttle;speed=p.speed;test.frame=p;$('dyno-drive-readout').textContent='G'+v.gear+' · '+Math.round(v.rpm)+' RPM · '+Math.round(speed*3.6)+' km/h';
   if(dyno&&Math.floor(test.elapsed*8)!==test.displayFrame){test.displayFrame=Math.floor(test.elapsed*8);dyno.display({rpm:v.rpm,gear:v.gear,speed,heat:v.engineHeat,hp:p.hp,torque:p.torque,label:p.phase,samples:p.samples,maxRpm:v.tune.limiter,maxKw:test.session.peak?.kw||1});}
   if(dyno){const motion=dynoMotion(test.motion,p,dt,v.power,test.turbo);dyno.car.position.copy(dyno.loadedPosition).addScaledVector(dyno.forward,motion.offset);dyno.car.quaternion.copy(dyno.restQuaternion).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),motion.pitch));dyno.updateTieDowns();dyno.blades.rotation.z-=dt*15;for(const r of dyno.rollers)r.rotateY(speed*dt/0.1);for(const w of dyno.wheels)spinWheel(w,speed*dt);}
  }
  const justFailed=failureFx.tick(dt,test.car,v,getRace().audio,test.mode==='stand'?engineStandMotor(test.car):null,notice);if(justFailed){setService(recordService(getService(),test.mods,v));sync();}
  getRace().audio.tick(v.rpm,throttle,!engineBlown(v),test.mode==='dyno'?0:speed);
  $('workshop-live').textContent=(test.mode==='dyno'?test.frame.phase+' · G'+v.gear+' · '+Math.round(speed*3.6)+' km/h · ':'')+Math.round(v.rpm)+' RPM · '+Math.round(v.engineHeat)+'°C · '+Math.round(v.engineHealth)+'% condition'+(v.engineHeat>108?' · OVERHEATING':v.engineHealth<60?' · ENGINE DAMAGE':'');
  if(engineBlown(v))$('workshop-live').textContent=engineFailureMessage(v);
  if(test.mode==='dyno'&&!test.resultPosted&&(test.frame?.completed||test.frame?.automaticDone)){const result=test.frame.completed;if(result){showResult(result,test.car);test.resultPosted=true;test.coastElapsed=0;dynoPedal=0;$('dyno-pedal').classList.remove('pressed');sync();notify();}else{const failed=engineBlown(v),timedOut=test.frame.timedOut;stopTest();$('workshop-live').textContent=failed?'Engine test stopped · service required':timedOut?'Pull stopped without enough data · choose a lower test gear':'Run stopped';}}
  if(test?.resultPosted){test.coastElapsed+=dt;$('workshop-live').textContent='Run complete · '+(v.speed>.1?'COAST DOWN · '+Math.round(v.speed*3.6)+' km/h · '+Math.round(v.rpm)+' RPM':'Engine settling to idle')+' · tune or change owned parts, then run again';if(v.speed<=.1&&v.rpm<=v.tune.idle+40&&test.coastElapsed>1){stopTest();$('workshop-live').textContent='Run complete · adjust parts or tune, then run again';}}
  onDirty();return true;
 }
 const pedal=$('dyno-pedal'),release=()=>{dynoPedal=0;pedal.classList.remove('pressed');};
 pedal.addEventListener('pointerdown',e=>{if(mode!=='dyno')return;e.preventDefault();if(!test||test.resultPosted)start();if(!test)return;pedal.setPointerCapture?.(e.pointerId);dynoPedal=1;pedal.classList.add('pressed');getRace()?.audio.unlock();});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])pedal.addEventListener(event,release);
 $('dyno-shift').onclick=()=>{if(mode!=='dyno'||!test)return;const v=test.vehicle,from=v.rpm;if(manualDynoShift(test.session,test.profile)){getRace().audio.gearChange?.(from,v.rpm,test.profile.factoryGearbox==='dsg');sync();}};
 $('dyno-drive-back').onclick=()=>close();
 $('engine-stand-view').onclick=showStand;$('dyno-view').onclick=showDyno;$('installed-engine-test').onclick=showInstalled;$('engine-cutaway').onclick=()=>{if(!permitted()||mode!=='stand')return;stopTest();const motor=engineStandMotor(getCar());if(setEngineCutaway(getCar(),!motor?.userData.cutaway)){sync();onDirty();}};
 $('engine-isolate').onchange=()=>{if(mode!=='stand'||!permitted())return;stopTest();inspectEnginePart(getCar(),$('engine-isolate').value);sync();onDirty();};
 if($('dyno-mode'))$('dyno-mode').onchange=()=>{sync();notify();};
 $('workshop-lab-close').onclick=()=>close();$('workshop-test-start').onclick=start;$('workshop-test-stop').onclick=stopTest;
 for(const id of Object.keys(SERVICE_PARTS))$('service-'+id).onclick=()=>{if(!permitted()||test||engineBayStatus(getCar()).transferring)return;const next=repairService(getService(),getBuild().mods,id);if(next){setService(next);notice(next.repairDebt?'Service completed · '+next.repairDebt+' CR will be repaid from future race earnings.':'Service completed.');sync();}};
 return {sync,transfer,showStand,showDyno,showInstalled,stopTest,close,tick,get focusObject(){return mode==='stand'?stand:mode==='transfer'?viewCar:mode==='dyno'||mode==='installed'?viewCar:null;},get mode(){return mode;},get running(){return !!test&&!test.resultPosted;},get engineRunning(){return !!test;},get coasting(){return !!test?.resultPosted;},get frame(){return test?.frame||null;},get editable(){return mode==='dyno'&&(!test||test.resultPosted);},get dynoRoot(){return dyno?.root||null;}};
}
