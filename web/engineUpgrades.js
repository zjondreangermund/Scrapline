// Game-balanced parts, not manufacturer horsepower or dyno claims.
// Only these catalog identifiers are accepted by the authoritative server.
export const ENGINE_PARTS=Object.freeze({
 intake:{name:'Air intake',options:[['stock','Factory airbox',0],['sport','Sport filter',.035],['race','Cold-air intake',.065]]},
 exhaust:{name:'Engine exhaust',options:[['stock','Factory exhaust',0],['sport','Sport exhaust',.045],['race','High-flow headers',.085]]},
 ecu:{name:'ECU tune',options:[['stock','Factory map',0],['sport','Stage 1 tune',.07],['race','Stage 2 tune',.13]]},
 fuel:{name:'Fuel system',options:[['stock','Factory fuel system',0],['sport','Uprated fuel pump',.015],['race','Injectors and fuel rail',.03]]},
 cooling:{name:'Engine cooling',options:[['stock','Factory cooling',0],['sport','Alloy radiator',.01],['race','Radiator and oil cooler',.02]]},
 flywheel:{name:'Flywheel and clutch',options:[['stock','Factory clutch',0],['sport','Lightened flywheel',.01],['race','Flywheel and performance clutch',.02]]},
 internals:{name:'Engine internals',options:[['stock','Factory internals',0],['sport','Sport camshafts',.065],['race','Built engine',.14]]}
});
export const ENGINE_SWAPS=Object.freeze({
 'vw-20t':{name:'2.0 turbo inline-four',donor:'golf-gti-mk5',power:1.28,cars:['golf-mk1'],layout:'turbo-four'},
 'vw-32vr6':{name:'3.2 VR6',donor:'golf-r32-mk4',power:1.40,cars:['golf-mk1'],layout:'vr6'},
 'honda-k20':{name:'Honda K20 2.0',donor:'honda-dc5',power:1.18,cars:['golf-mk1'],layout:'k20'}
});
export function engineSwap(carId,raw){const key=raw?.swap,swap=typeof key==='string'&&Object.hasOwn(ENGINE_SWAPS,key)?ENGINE_SWAPS[key]:null;return swap?.cars?.includes(carId)?swap:null;}
export function engineSetup(raw,carId){
 const safe={};for(const [key,{options}] of Object.entries(ENGINE_PARTS)){const id=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw[key]:null;safe[key]=options.some(o=>o[0]===id)?id:'stock';}if(typeof raw?.swap==='string'&&Object.hasOwn(ENGINE_SWAPS,raw.swap)&&(!carId||engineSwap(carId,raw)))safe.swap=raw.swap;return safe;
}
export function engineMultiplier(raw){const setup=engineSetup(raw);return 1+Object.entries(ENGINE_PARTS).reduce((n,[k,{options}])=>n+options.find(o=>o[0]===setup[k])[2],0);}
export function enginePower(profile,raw){return (engineSwap(profile.id,raw)?.power||profile.engine?.power||1)*engineMultiplier(raw);}
export function engineBuildKey(raw){const setup=engineSetup(raw);return Object.values(setup).every(v=>v==='stock')?'stock':Object.values(setup).join('-');}
