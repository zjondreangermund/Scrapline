import {recordChallengeRace,claimChallenge} from '../web/careerChallenges.js';
import {randomBytes} from 'node:crypto';
import {STARTER_CARS,CAREER_REGIONS,CAREER_EVENTS,buyStarter,eventUnlocked,eventPayout,careerWins} from '../web/careerCatalog.js';
import {advanceStory} from '../web/careerStory.js';
import {ENGINE_PARTS,ENGINE_SWAPS,engineSetup,engineSwap} from '../web/engineUpgrades.js';
import {GEARBOX_OPTIONS,gearboxSelection} from '../web/vehicles.js';
import {tuningSetup} from '../web/raceTuning.js';
import {serviceSetup,serviceCost,repairService,recordService,serviceHealth} from '../web/workshopService.js';
import {replayCareerRace} from './careerReplay.js';
import {DEALER,PART_PRICES,SWAP_PRICES,GEARBOX_PRICES} from '../web/careerShop.js';
export {DEALER,PART_PRICES};
const price=PART_PRICES,swapPrices=SWAP_PRICES,gearPrices=GEARBOX_PRICES;
const opponents={'red-ridge-cup':'rook','coastal-rival':'diesel','salt-flats-speed':'ghost','elite-cup':'apex'};
const stock=car=>({mods:engineSetup({},car),gearbox:'factory',tuning:tuningSetup({}),service:serviceSetup({credits:0})});
const buildFor=(c,car)=>c.builds?.[car]||stock(car);
const charge=(c,n)=>{if(!Number.isSafeInteger(n)||n<0||c.credits<n)throw Error('Not enough career credits.');return c.credits-n;};
const change=(c,fields)=>({...c,...fields,revision:c.revision+1});
function own(c,car){if(!c.owned.includes(car))throw Error('You do not own this career car.');return buildFor(c,car);}
function saveBuild(c,car,build,credits=c.credits){return change(c,{credits,builds:{...c.builds,[car]:build}});}
export function careerAction(c,action,input,{now=Date.now(),id=()=>randomBytes(16).toString('hex'),seed=()=>randomBytes(4).readUInt32LE()}={}){
 if(action==='story')return advanceStory(c,input);
 if(action==='starter'){const result=buyStarter(c,input.car);return {...result,builds:{[input.car]:stock(input.car)}};}
 if(!c.starter)throw Error('Choose your career starter first.');
 if(c.active&&action!=='settle'&&action!=='cancel')throw Error('Finish or abandon your current event before changing the garage.');
 if(action==='claim-challenge')return claimChallenge(c,input,now);
 if(action==='buy-car'){const car=DEALER.find(x=>x.id===input.car);if(!car||c.owned.includes(car.id)||c.xp<car.xp||c.owned.length>=20)throw Error('Car not available for this career.');return change(c,{credits:charge(c,car.price),owned:[...c.owned,car.id],builds:{...c.builds,[car.id]:stock(car.id)}});}
 if(action==='part'){const b=own(c,input.car),spec=ENGINE_PARTS[input.part];if(!spec||!['sport','race'].includes(input.variant)||b.mods[input.part]===input.variant||b.mods[input.part]==='race')throw Error('Choose an available upgrade.');const n=price[input.part]*(input.variant==='race'?2:1);return saveBuild(c,input.car,{...b,mods:engineSetup({...b.mods,[input.part]:input.variant},input.car)},charge(c,n));}
 if(action==='swap'){const b=own(c,input.car),sw=ENGINE_SWAPS[input.swap];if(!sw||!engineSwap(input.car,{swap:input.swap})||b.mods.swap===input.swap||c.xp<1000)throw Error('Engine swap not available.');return saveBuild(c,input.car,{...b,mods:engineSetup({...b.mods,swap:input.swap},input.car)},charge(c,swapPrices[input.swap]));}
 if(action==='gearbox'){const b=own(c,input.car),g=gearboxSelection(input.gearbox);if(!GEARBOX_OPTIONS[input.gearbox]||g==='factory'||g===b.gearbox)throw Error('Choose an available gearbox.');return saveBuild(c,input.car,{...b,gearbox:g},charge(c,gearPrices[g]));}
 if(action==='tune'){const b=own(c,input.car);return saveBuild(c,input.car,{...b,tuning:tuningSetup(input.tuning)});}
 if(action==='repair'){const b=own(c,input.car),n=serviceCost(b.service,b.mods,input.part);if(n===null||n<=0)throw Error('No repair required.');const recovery=['clutch','gearbox','tyres'].includes(input.part)||(input.part==='engine'&&serviceHealth(b.service,b.mods)<=0);if(c.credits<n&&!recovery)throw Error('Not enough career credits.');const remaining=Math.max(0,c.credits-n),owed=Math.max(0,n-c.credits);if((c.repairDebt||0)+owed>15000)throw Error('Repay the workshop tab before adding more repairs.');const s=repairService({...b.service,credits:n},b.mods,input.part);if(!s)throw Error('Repair unavailable.');return {...saveBuild(c,input.car,{...b,service:serviceSetup({...s,credits:0,repairDebt:0})},remaining),repairDebt:(c.repairDebt||0)+owed};}
 if(action==='start'){const b=own(c,input.car),e=CAREER_EVENTS.find(x=>x.id===input.event&&x.mode==='event');if(!e||!eventUnlocked(c,e)||serviceHealth(b.service,b.mods)<=0)throw Error('Event locked or engine requires repair.');return change(c,{credits:charge(c,e.entry),active:{id:id(),event:e.id,car:input.car,build:b,distance:e.distance,rival:e.rival||opponents[e.id],seed:seed(),startedAt:now}});}
 if(action==='cancel'){if(c.active?.room)throw Error('Leave the active race before abandoning it.');if(!c.active||c.active.id!==input.id)throw Error('No matching active race.');return change(c,{active:null});}
 if(action==='settle'){const run=c.active;if(!run||run.id!==input.id)throw Error('Race already settled or not found.');if(run.room)throw Error('Live events settle on the race server.');const result=replayCareerRace(run,input.controls);if(now-run.startedAt<result.elapsed*1000-150)throw Error('Race cannot finish before its simulated time.');return settleCareer(c,run.id,result,{now});}
 throw Error('Unknown career action.');
}

// Called only with the authoritative room's state, never an HTTP payload.
export function settleCareer(c,id,result,{now=Date.now()}={}){
 const run=c.active;if(!run||run.id!==id){if(c.results?.some(r=>r.id===id))return c;throw Error('Career event is no longer active.');}
 const e=CAREER_EVENTS.find(x=>x.id===run.event);if(!e)throw Error('Unknown event.');
 const payout=eventPayout(c,e),earned=result.won?payout.reward:0,xp=result.won?payout.xp:0,b=buildFor(c,run.car);
 const service=recordService(b.service,b.mods,result.vehicle,{completed:false,driven:!!result.vehicle.started});
 const repaid=Math.min(c.repairDebt||0,Math.floor(earned*.5));
 const receipt={id:run.id,event:e.id,car:run.car,won:!!result.won,own:result.own,opponent:result.opponent,reward:earned,xp,repeat:payout.repeat,repaid};
 return change(c,{challenges:recordChallengeRace(c,receipt,result.vehicle,now),active:null,credits:Math.min(10000000,c.credits+earned-repaid),repairDebt:Math.max(0,(c.repairDebt||0)-repaid),xp:Math.min(10000000,c.xp+xp),wins:{...careerWins(c),...(result.won?{[e.id]:true}:{})},builds:{...c.builds,[run.car]:{...b,service:serviceSetup({...service,credits:0,repairDebt:0})}},results:[...(c.results||[]),receipt].slice(-50)});
}
