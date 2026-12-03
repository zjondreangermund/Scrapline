import {randomBytes} from 'node:crypto';
import {STARTER_CARS,CAREER_REGIONS,CAREER_EVENTS,buyStarter} from '../web/careerCatalog.js';
import {ENGINE_PARTS,ENGINE_SWAPS,engineSetup,engineSwap} from '../web/engineUpgrades.js';
import {GEARBOX_OPTIONS,gearboxSelection} from '../web/vehicles.js';
import {tuningSetup} from '../web/raceTuning.js';
import {serviceSetup,serviceCost,repairService,recordService,serviceHealth} from '../web/workshopService.js';
import {replayCareerRace} from './careerReplay.js';
export const DEALER=Object.freeze([...STARTER_CARS.map(c=>({...c,xp:0})),{id:'golf-gti-mk5',name:'Golf GTI Mk5',price:18500,xp:1000},{id:'honda-dc5',name:'Honda Integra DC5',price:22000,xp:1000},{id:'supra-mk4',name:'Toyota Supra Mk4',price:65000,xp:3500},{id:'skyline-r35',name:'Nissan GT-R R35',price:110000,xp:8000},{id:'porsche-gt3-rs',name:'Porsche GT3 RS',price:150000,xp:8000}]);
const price={intake:650,exhaust:1200,ecu:1600,fuel:900,cooling:950,flywheel:1400,internals:4800,pistons:1200,rods:900,crankshaft:1400,camshafts:1250,valves:650,bearings:350,gasket:450,oilpump:550,timing:500};
const swapPrices={'vw-20t':11500,'vw-32vr6':16000,'honda-k20':13500,'toyota-2jz':25000},gearPrices={'manual-5':2500,'manual-6':4200,'sequential-6':8000,'sequential-7':10500,'dsg-6':9500,'dsg-7':12000,'automatic-8':11500,'automatic-conversion':5000};
const opponents={'red-ridge-cup':'rook','coastal-rival':'diesel','salt-flats-speed':'ghost','elite-cup':'apex'};
const stock=car=>({mods:engineSetup({},car),gearbox:'factory',tuning:tuningSetup({}),service:serviceSetup({credits:0})});
const buildFor=(c,car)=>c.builds?.[car]||stock(car);
const charge=(c,n)=>{if(!Number.isSafeInteger(n)||n<0||c.credits<n)throw Error('Not enough career credits.');return c.credits-n;};
const change=(c,fields)=>({...c,...fields,revision:c.revision+1});
function own(c,car){if(!c.owned.includes(car))throw Error('You do not own this career car.');return buildFor(c,car);}
function saveBuild(c,car,build,credits=c.credits){return change(c,{credits,builds:{...c.builds,[car]:build}});}
export function careerAction(c,action,input,{now=Date.now(),id=()=>randomBytes(16).toString('hex'),seed=()=>randomBytes(4).readUInt32LE()}={}){
 if(action==='starter'){const result=buyStarter(c,input.car);return {...result,builds:{[input.car]:stock(input.car)}};}
 if(!c.starter)throw Error('Choose your career starter first.');
 if(c.active&&action!=='settle'&&action!=='cancel')throw Error('Finish or abandon your current event before changing the garage.');
 if(action==='buy-car'){const car=DEALER.find(x=>x.id===input.car);if(!car||c.owned.includes(car.id)||c.xp<car.xp||c.owned.length>=20)throw Error('Car not available for this career.');return change(c,{credits:charge(c,car.price),owned:[...c.owned,car.id],builds:{...c.builds,[car.id]:stock(car.id)}});}
 if(action==='part'){const b=own(c,input.car),spec=ENGINE_PARTS[input.part];if(!spec||!['sport','race'].includes(input.variant)||b.mods[input.part]===input.variant||b.mods[input.part]==='race')throw Error('Choose an available upgrade.');const n=price[input.part]*(input.variant==='race'?2:1);return saveBuild(c,input.car,{...b,mods:engineSetup({...b.mods,[input.part]:input.variant},input.car)},charge(c,n));}
 if(action==='swap'){const b=own(c,input.car),sw=ENGINE_SWAPS[input.swap];if(!sw||!engineSwap(input.car,{swap:input.swap})||b.mods.swap===input.swap||c.xp<1000)throw Error('Engine swap not available.');return saveBuild(c,input.car,{...b,mods:engineSetup({...b.mods,swap:input.swap},input.car)},charge(c,swapPrices[input.swap]));}
 if(action==='gearbox'){const b=own(c,input.car),g=gearboxSelection(input.gearbox);if(!GEARBOX_OPTIONS[input.gearbox]||g==='factory'||g===b.gearbox)throw Error('Choose an available gearbox.');return saveBuild(c,input.car,{...b,gearbox:g},charge(c,gearPrices[g]));}
 if(action==='tune'){const b=own(c,input.car);return saveBuild(c,input.car,{...b,tuning:tuningSetup(input.tuning)});}
 if(action==='repair'){const b=own(c,input.car),n=serviceCost(b.service,b.mods,input.part);if(n===null||n<=0)throw Error('No repair required.');const remaining=charge(c,n),s=repairService({...b.service,credits:n},b.mods,input.part);if(!s)throw Error('Repair unavailable.');return saveBuild(c,input.car,{...b,service:serviceSetup({...s,credits:0,repairDebt:0})},remaining);}
 if(action==='start'){const b=own(c,input.car),e=CAREER_EVENTS.find(x=>x.id===input.event&&x.mode==='planned'),region=CAREER_REGIONS.find(x=>x.id===e?.region);if(!e||!region||c.xp<region.xp||serviceHealth(b.service,b.mods)<=0)throw Error('Event locked or engine requires repair.');return change(c,{credits:charge(c,e.entry),active:{id:id(),event:e.id,car:input.car,build:b,distance:e.distance,rival:opponents[e.id],seed:seed(),startedAt:now}});}
 if(action==='cancel'){if(!c.active||c.active.id!==input.id)throw Error('No matching active race.');return change(c,{active:null});}
 if(action==='settle'){const run=c.active;if(!run||run.id!==input.id)throw Error('Race already settled or not found.');const e=CAREER_EVENTS.find(x=>x.id===run.event);if(!e)throw Error('Unknown event.');const result=replayCareerRace(run,input.controls);if(now-run.startedAt<result.elapsed*1000-150)throw Error('Race cannot finish before its simulated time.');const earned=result.won?e.reward:0,xp=result.won?e.xp:0,b=buildFor(c,run.car),service=recordService(b.service,b.mods,result.vehicle,{completed:false,driven:result.vehicle.started}),receipt={id:run.id,event:e.id,car:run.car,won:result.won,own:result.own,opponent:result.opponent,reward:earned,xp};return change(c,{active:null,credits:Math.min(10000000,c.credits+earned),xp:Math.min(10000000,c.xp+xp),builds:{...c.builds,[run.car]:{...b,service:serviceSetup({...service,credits:0,repairDebt:0})}},results:[...(c.results||[]),receipt].slice(-50)});}
 throw Error('Unknown career action.');
}
