// Online garage service ledger. Server race physics never trusts saved wear or credits.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number.isFinite(n)?n:a));
import {ENGINE_SWAPS} from './engineUpgrades.js';
const MOTOR_IDS=['stock',...Object.keys(ENGINE_SWAPS)];
const key=mods=>MOTOR_IDS.includes(mods?.swap)?mods.swap:'stock';
const motorFields=['cooling','gasket','induction'];
export const SERVICE_PARTS={engine:{label:'Complete engine rebuild',rate:12},internals:{label:'Pistons / rods',rate:12},cooling:{label:'Cooling system',rate:7},gasket:{label:'Head gasket',rate:10},induction:{label:'Intake / turbo system',rate:9},clutch:{label:'Clutch service',rate:6},gearbox:{label:'Gearbox service',rate:9},tyres:{label:'Tyre replacement',rate:4}};
export function serviceSetup(raw){
 const motors={},motorParts={};
 for(const [id,c] of Object.entries(raw?.motors||{}))if(MOTOR_IDS.includes(id))motors[id]=clamp(c,0,100);
 for(const [id,parts] of Object.entries(raw?.motorParts||{}))if(MOTOR_IDS.includes(id)&&parts&&typeof parts==='object'){
  motorParts[id]={};for(const field of motorFields)motorParts[id][field]=clamp(parts[field]??100,0,100);
 }
 const multiplayerReceipts=Array.isArray(raw?.multiplayerReceipts)?[...new Set(raw.multiplayerReceipts.filter(x=>typeof x==='string'&&/^[-a-f0-9]{36}:\d+$/.test(x)))].slice(-1000):[];
 const failures={};for(const [id,cause] of Object.entries(raw?.failures||{}))if(MOTOR_IDS.includes(id)&&['limiter','overheat','wear'].includes(cause))failures[id]=cause;
 return {repairDebt:Math.floor(clamp(raw?.repairDebt??0,0,10000000)),failures,multiplayerReceipts,credits:Math.floor(clamp(raw?.credits??500,0,10000000)),motors,motorParts,clutch:clamp(raw?.clutch??100,40,100),gearbox:clamp(raw?.gearbox??100,40,100),tyres:clamp(raw?.tyres??100,40,100)};
}
function motorHealth(s,id,part){return part==='internals'?(s.motors[id]??100):(s.motorParts[id]?.[part]??100);}
function overall(s,id){return Math.min(...['internals',...motorFields].map(part=>motorHealth(s,id,part)));}
export function serviceHealth(raw,mods){return overall(serviceSetup(raw),key(mods));}
export function partHealth(raw,mods,part){
 const s=serviceSetup(raw),id=key(mods);
 if(part==='engine')return overall(s,id);
 if(part==='internals'||motorFields.includes(part))return motorHealth(s,id,part);
 return s[part]??100;
}
const turboCars=new Set(['ford-fiesta-st-2014','mercedes-g63-amg','mercedes-a45-2018','bmw-z4-35is','ford-focus-st-2006','supra-mk4','skyline-r33','skyline-r35','nissan-300zx','mazda-rx7','bmw-m4-f82','ford-raptor','golf-mk7','golf-gti-mk5','golf-clubsport-mk7','golf-r-2025','honda-fk8-2018','porsche-930','audi-rs7-r-2022','audi-rs3-2018','audi-tt-rs-2010']);
export function serviceCondition(raw,mods,carId){
 const s=serviceSetup(raw),id=key(mods);return {engineBlown:overall(s,id)<=0,engineFailure:overall(s,id)<=0?(s.failures[id]||'wear'):'',engineHealth:overall(s,id),engineHeat:78,engineLimiterSeconds:0,enginePeakHeat:78,engineAbuseTime:0,serviceCooling:motorHealth(s,id,'cooling'),serviceTurbocharged:(id!=='stock'&&/turbo|rotary/.test(ENGINE_SWAPS[id]?.layout||''))||(id==='stock'&&turboCars.has(carId)),serviceClutch:s.clutch,serviceGearbox:s.gearbox,serviceTyres:s.tyres};
}
export function recordService(raw,mods,vehicle,{completed=false,driven=false}={}){
 const s=serviceSetup(raw),id=key(mods),previous=overall(s,id),health=clamp(vehicle?.engineHealth??previous,0,100);
 if(vehicle?.engineBlown||health<=0)s.failures[id]=vehicle?.engineFailure||'wear';
 if(health<previous){
  const parts=s.motorParts[id]??={cooling:100,gasket:100,induction:100},heat=vehicle.enginePeakHeat??vehicle.engineHeat??78,abuse=vehicle.engineAbuseTime??vehicle.engineLimiterSeconds??0;
  // Attribute the simulated power loss to the actual recorded stress:
  // limiter abuse -> rotating assembly; extreme heat -> gasket/cooling.
  // This is a game failure model, not a diagnosis of a real motor.
  if(abuse>2||heat<108||vehicle?.engineFailure==='limiter'||vehicle?.engineFailure==='wear')s.motors[id]=Math.min(motorHealth(s,id,'internals'),health);
  if(heat>=108)parts.cooling=Math.min(parts.cooling,health);
  if(heat>=116)parts.gasket=Math.min(parts.gasket,health);
  if(heat>=112&&vehicle.serviceTurbocharged)parts.induction=Math.min(parts.induction,health);
 }
 if(driven){const shifts=vehicle?.stats?.shifts||[],poor=shifts.filter(x=>['late','early'].includes(x.quality)).length;
  s.clutch=clamp(s.clutch-(vehicle?.launchKind==='spin'?1.4:.2)-poor*.45,40,100);
  s.gearbox=clamp(s.gearbox-poor*.85,40,100);s.tyres=clamp(s.tyres-(vehicle?.launchKind==='spin'?1.3:.25)-Math.max(0,(vehicle?.tyreHeat||0)-35)*.035,40,100);}
 if(completed)addServiceCredits(s,75);
 return s;
}
export function serviceCost(raw,mods,part){
 const s=serviceSetup(raw),p=Object.hasOwn(SERVICE_PARTS,part)?SERVICE_PARTS[part]:null;if(!p)return null;
 if(part==='engine')return ['internals',...motorFields].reduce((sum,name)=>sum+Math.ceil((100-partHealth(s,mods,name))*SERVICE_PARTS[name].rate),0);
 return Math.ceil((100-partHealth(s,mods,part))*p.rate);
}
export function serviceRepairQuote(raw,mods,part){
 const s=serviceSetup(raw),cost=serviceCost(s,mods,part);if(cost===null)return null;
 const payNow=Math.min(s.credits,cost),owed=cost-payNow;
 const recovery=['clutch','gearbox','tyres'].includes(part)||(part==='engine'&&overall(s,key(mods))<=0);
 return {cost,payNow,owed,canRepair:owed===0||(recovery&&s.repairDebt+owed<=10000000)};
}
export function addServiceCredits(service,amount){const earned=Math.max(0,Math.floor(Number.isFinite(amount)?amount:0)),paid=Math.min(service.repairDebt||0,earned);service.repairDebt=Math.max(0,(service.repairDebt||0)-paid);service.credits=Math.min(10000000,service.credits+earned-paid);return service;}
export function repairService(raw,mods,part){
 const s=serviceSetup(raw),id=key(mods),quote=serviceRepairQuote(s,mods,part);if(!quote?.canRepair)return null;
 s.credits-=quote.payNow;s.repairDebt+=quote.owed;
 if(part==='engine'){s.motors[id]=100;s.motorParts[id]={cooling:100,gasket:100,induction:100};}
 else if(part==='internals')s.motors[id]=100;
 else if(motorFields.includes(part)){const parts=s.motorParts[id]??={cooling:100,gasket:100,induction:100};parts[part]=100;}
 else s[part]=100;
 if(overall(s,id)>0)delete s.failures[id];
 return s;
}
export function serviceDriveFactor(v){
 return 1-(100-clamp(v.serviceClutch??100,40,100))*.0015-(100-clamp(v.serviceGearbox??100,40,100))*.0015-(100-clamp(v.serviceTyres??100,40,100))*.001;
}
