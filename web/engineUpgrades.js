// Game-balanced parts, not manufacturer horsepower or dyno claims.
// Only these catalog identifiers are accepted by the authoritative server.
export const ENGINE_PARTS=Object.freeze({
 intake:{name:'Air intake',options:[['stock','Factory airbox',0],['sport','Sport filter',.035],['race','Cold-air intake',.065]]},
 exhaust:{name:'Engine exhaust',options:[['stock','Factory exhaust',0],['sport','Sport exhaust',.045],['race','High-flow headers',.085]]},
 ecu:{name:'ECU tune',options:[['stock','Factory map',0],['sport','Stage 1 tune',.07],['race','Stage 2 tune',.13]]},
 fuel:{name:'Fuel system',options:[['stock','Factory fuel system',0],['sport','Uprated fuel pump',.015],['race','Injectors and fuel rail',.03]]},
 cooling:{name:'Engine cooling',options:[['stock','Factory cooling',0],['sport','Alloy radiator',.01],['race','Radiator and oil cooler',.02]]},
 flywheel:{name:'Flywheel and clutch',options:[['stock','Factory clutch',0],['sport','Lightened flywheel',.01],['race','Flywheel and performance clutch',.02]]},
 internals:{name:'Engine rebuild package',options:[['stock','Factory internals',0],['sport','Sport camshafts',.065],['race','Built engine',.14]]},
 pistons:{name:'Pistons and rings',options:[['stock','Cast pistons',0],['sport','High-compression pistons',.012],['race','Forged pistons',.025]]},
 rods:{name:'Connecting rods',options:[['stock','Factory rods',0],['sport','Strengthened rods',.006],['race','Forged H-beam rods',.012]]},
 crankshaft:{name:'Crankshaft',options:[['stock','Factory crankshaft',0],['sport','Balanced crankshaft',.008],['race','Forged crankshaft',.015]]},
 camshafts:{name:'Camshafts',options:[['stock','Factory camshafts',0],['sport','Fast-road camshafts',.018],['race','Race camshafts',.035]]},
 valves:{name:'Valves and springs',options:[['stock','Factory valvetrain',0],['sport','Uprated springs',.010],['race','Performance valves and springs',.020]]},
 bearings:{name:'Main and rod bearings',options:[['stock','Factory bearings',0],['sport','Uprated bearings',.004],['race','Race bearings',.008]]},
 gasket:{name:'Head gasket',options:[['stock','Factory gasket',0],['sport','Multi-layer steel gasket',.004],['race','Reinforced gasket',.008]]},
 oilpump:{name:'Oil pump',options:[['stock','Factory oil pump',0],['sport','High-flow oil pump',.004],['race','Race oil pump',.009]]},
 timing:{name:'Timing drive',options:[['stock','Factory timing drive',0],['sport','Uprated timing set',.004],['race','Race timing set',.008]]}
});
export const ENGINE_SWAPS=Object.freeze({
 'vw-20t':{name:'2.0 turbo inline-four',donor:'golf-gti-mk5',power:1.28,cars:['golf-mk1'],layout:'turbo-four'},
 'vw-32vr6':{name:'3.2 VR6',donor:'golf-r32-mk4',power:1.40,cars:['golf-mk1'],layout:'vr6'},
 'honda-k20':{name:'Honda K20 2.0',donor:'honda-dc5',power:1.18,cars:['golf-mk1'],layout:'k20'},
 'toyota-2jz':{name:'Toyota 2JZ-GTE 3.0',donor:'supra-mk4',power:1.55,cars:['golf-mk1'],layout:'turbo-six'}
});
export function engineSwap(carId,raw){const key=raw?.swap,swap=typeof key==='string'&&Object.hasOwn(ENGINE_SWAPS,key)?ENGINE_SWAPS[key]:null;return swap?.cars?.includes(carId)?swap:null;}
export function engineSetup(raw,carId){
 const safe={};for(const [key,{options}] of Object.entries(ENGINE_PARTS)){const id=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw[key]:null;safe[key]=options.some(o=>o[0]===id)?id:'stock';}if(typeof raw?.swap==='string'&&Object.hasOwn(ENGINE_SWAPS,raw.swap)&&(!carId||engineSwap(carId,raw)))safe.swap=raw.swap;return safe;
}
export const INTERNAL_PART_KEYS=Object.freeze(['pistons','rods','crankshaft','camshafts','valves','bearings','gasket','oilpump','timing']);
export function internalVariant(setup,key){const selected=setup[key];return selected&&selected!=='stock'?selected:setup.internals==='race'?'race':setup.internals==='sport'&&key==='camshafts'?'sport':'stock';}
export function engineMultiplier(raw){const setup=engineSetup(raw),gain=k=>ENGINE_PARTS[k].options.find(o=>o[0]===setup[k])[2];const separate=INTERNAL_PART_KEYS.reduce((sum,k)=>sum+gain(k),0);return 1+Object.keys(ENGINE_PARTS).filter(k=>k!=='internals'&&!INTERNAL_PART_KEYS.includes(k)).reduce((sum,k)=>sum+gain(k),0)+Math.min(.14,Math.max(gain('internals'),separate));}
export function enginePower(profile,raw){return (engineSwap(profile.id,raw)?.power||profile.engine?.power||1)*engineMultiplier(raw);}
export function engineBuildKey(raw){const setup=engineSetup(raw);return Object.values(setup).every(v=>v==='stock')?'stock':Object.values(setup).join('-');}
