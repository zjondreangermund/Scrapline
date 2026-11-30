// Game-balanced parts, not manufacturer horsepower or dyno claims.
// Only these catalog identifiers are accepted by the authoritative server.
export const ENGINE_PARTS=Object.freeze({
 intake:{name:'Air intake',options:[['stock','Factory airbox',0],['sport','Sport filter',.035],['race','Cold-air intake',.065]]},
 exhaust:{name:'Engine exhaust',options:[['stock','Factory exhaust',0],['sport','Sport exhaust',.045],['race','High-flow headers',.085]]},
 ecu:{name:'ECU tune',options:[['stock','Factory map',0],['sport','Stage 1 tune',.07],['race','Stage 2 tune',.13]]},
 internals:{name:'Engine internals',options:[['stock','Factory internals',0],['sport','Sport camshafts',.065],['race','Built engine',.14]]}
});
export function engineSetup(raw){
 const safe={};for(const [key,{options}] of Object.entries(ENGINE_PARTS)){const id=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw[key]:null;safe[key]=options.some(o=>o[0]===id)?id:'stock';}return safe;
}
export function engineMultiplier(raw){const setup=engineSetup(raw);return 1+Object.entries(ENGINE_PARTS).reduce((n,[k,{options}])=>n+options.find(o=>o[0]===setup[k])[2],0);}
export function enginePower(profile,raw){return (profile.engine?.power||1)*engineMultiplier(raw);}
export function engineBuildKey(raw){const setup=engineSetup(raw);return Object.values(setup).every(v=>v==='stock')?'stock':Object.values(setup).join('-');}
