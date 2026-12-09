// PRIVATE DEVELOPMENT: game-balanced parts and estimated installed masses, not certified specifications.
// Only these catalog identifiers are accepted by the authoritative server.
import {PART_ALTERNATIVES} from './powertrainCatalog.js';
const LEGACY_PARTS={
 intake:{name:'Air intake',options:[['stock','Factory airbox',0],['sport','Sport filter',.035],['race','Cold-air intake',.065]]},
 exhaust:{name:'Engine exhaust',options:[['stock','Factory exhaust',0],['sport','Sport exhaust',.045],['race','High-flow headers',.085]]},
 ecu:{name:'ECU tune',options:[['stock','Factory map',0],['sport','Road calibration',.055],['race','Standalone competition ECU',.10]]},
 fuel:{name:'Fuel system',options:[['stock','Factory fuel system',0],['sport','Uprated fuel pump',.015],['race','Injectors and fuel rail',.03]]},
 cooling:{name:'Engine cooling',options:[['stock','Factory cooling',0],['sport','Alloy radiator',0],['race','Radiator and oil cooler',0]]},
 flywheel:{name:'Flywheel and clutch',options:[['stock','Factory clutch',0],['sport','Lightened flywheel',0],['race','Flywheel and performance clutch',0]]},
 internals:{name:'Engine rebuild package',options:[['stock','Factory internals',0],['sport','Fast-road top-end rebuild',.045],['race','Forged competition rebuild',.10]]},
 pistons:{name:'Pistons and rings',options:[['stock','Cast pistons',0],['sport','High-compression pistons',.012],['race','Forged pistons',.025]]},
 rods:{name:'Connecting rods',options:[['stock','Factory rods',0],['sport','Strengthened rods',0],['race','Forged H-beam rods',0]]},
 crankshaft:{name:'Crankshaft',options:[['stock','Factory crankshaft',0],['sport','Balanced crankshaft',0],['race','Forged crankshaft',0]]},
 camshafts:{name:'Camshafts',options:[['stock','Factory camshafts',0],['sport','Fast-road camshafts',.018],['race','Race camshafts',.035]]},
 valves:{name:'Valves and springs',options:[['stock','Factory valvetrain',0],['sport','Uprated springs',0],['race','Performance valves and springs',0]]},
 bearings:{name:'Main and rod bearings',options:[['stock','Factory bearings',0],['sport','Uprated bearings',0],['race','Race bearings',0]]},
 gasket:{name:'Head gasket',options:[['stock','Factory gasket',0],['sport','Multi-layer steel gasket',0],['race','Reinforced gasket',0]]},
 oilpump:{name:'Oil pump',options:[['stock','Factory oil pump',0],['sport','High-flow oil pump',0],['race','Race oil pump',0]]},
 timing:{name:'Timing drive',options:[['stock','Factory timing drive',0],['sport','Uprated timing set',0],['race','Race timing set',0]]}
};
export const ENGINE_PARTS=Object.freeze(Object.fromEntries(Object.entries(LEGACY_PARTS).map(([key,part])=>[key,{...part,options:[...part.options,...(PART_ALTERNATIVES[key]||[]).map(row=>row.slice(0,3))]}])));

export {PART_ALTERNATIVES,specialistPart,partVisualGrade,partTradeoff,ENGINE_SWAPS,availableSwaps,vehicleMass,partDescription,partEffects,buildEffects} from './powertrainCatalog.js';
import {ENGINE_SWAPS,buildEffects} from './powertrainCatalog.js';
export function engineSwap(carId,raw){const key=raw?.swap,swap=typeof key==='string'&&Object.hasOwn(ENGINE_SWAPS,key)?ENGINE_SWAPS[key]:null;return swap?.cars.includes(carId)?swap:null;}
export function engineSetup(raw,carId){
 const safe={};for(const [key,{options}] of Object.entries(ENGINE_PARTS)){const id=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw[key]:null;safe[key]=options.some(o=>o[0]===id)?id:'stock';}
 if(typeof raw?.swap==='string'&&Object.hasOwn(ENGINE_SWAPS,raw.swap)&&(!carId||engineSwap(carId,raw)))safe.swap=raw.swap;return safe;
}
export const INTERNAL_PART_KEYS=Object.freeze(['pistons','rods','crankshaft','camshafts','valves','bearings','gasket','oilpump','timing']);
export function internalVariant(setup,key){const selected=setup[key];return selected&&selected!=='stock'?selected:setup.internals==='race'?'race':setup.internals==='sport'&&key==='camshafts'?'sport':'stock';}
export function engineMultiplier(raw){const setup=engineSetup(raw),gain=k=>ENGINE_PARTS[k].options.find(o=>o[0]===setup[k])[2];const separate=INTERNAL_PART_KEYS.reduce((sum,k)=>sum+gain(k),0);return 1+Object.keys(ENGINE_PARTS).filter(k=>k!=='internals'&&!INTERNAL_PART_KEYS.includes(k)).reduce((sum,k)=>sum+gain(k),0)+Math.min(.10,Math.max(gain('internals'),separate));}
export function enginePower(profile,raw){return (engineSwap(profile.id,raw)?.power||profile.engine?.power||1)*engineMultiplier(raw);}
export function engineBuildKey(raw){const setup=engineSetup(raw);return Object.values(setup).every(v=>v==='stock')?'stock':Object.values(setup).join('-');}
