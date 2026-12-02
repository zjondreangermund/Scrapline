// Local single-player service ledger; multiplayer begins at the server's
// canonical condition and does not read or trust this device's saved values.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number.isFinite(n)?n:b));
const key=mods=>typeof mods?.swap==='string'?mods.swap:'stock';
export const SERVICE_PARTS={engine:{label:'Engine rebuild',rate:12},clutch:{label:'Clutch service',rate:6},gearbox:{label:'Gearbox service',rate:9},tyres:{label:'Tyre replacement',rate:4}};
export function serviceSetup(raw){
 const motors={};for(const [id,c] of Object.entries(raw?.motors||{}))if(['stock','vw-20t','vw-32vr6','honda-k20'].includes(id))motors[id]=clamp(c,25,100);
 return {credits:Math.floor(clamp(raw?.credits??500,0,10000000)),motors,clutch:clamp(raw?.clutch??100,40,100),gearbox:clamp(raw?.gearbox??100,40,100),tyres:clamp(raw?.tyres??100,40,100)};
}
export function serviceHealth(raw,mods){const s=serviceSetup(raw);return s.motors[key(mods)]??100;}
export function serviceCondition(raw,mods){
 const s=serviceSetup(raw);return {engineHealth:serviceHealth(s,mods),engineHeat:78,engineLimiterSeconds:0,serviceClutch:s.clutch,serviceGearbox:s.gearbox,serviceTyres:s.tyres};
}
export function recordService(raw,mods,vehicle,{completed=false,driven=false}={}){
 const s=serviceSetup(raw),id=key(mods);s.motors[id]=Math.min(serviceHealth(s,mods),clamp(vehicle?.engineHealth,25,100));
 if(driven){const shifts=vehicle?.stats?.shifts||[],poor=shifts.filter(x=>['late','early'].includes(x.quality)).length;
  s.clutch=clamp(s.clutch-(vehicle?.launchKind==='spin'?1.4:.2)-poor*.45,40,100);
  s.gearbox=clamp(s.gearbox-poor*.85,40,100);s.tyres=clamp(s.tyres-(vehicle?.launchKind==='spin'?1.3:.25)-Math.max(0,(vehicle?.tyreHeat||0)-35)*.035,40,100);}
 if(completed)s.credits=Math.min(10000000,s.credits+75);
 return s;
}
export function serviceCost(raw,mods,part){
 const s=serviceSetup(raw),p=SERVICE_PARTS[part];if(!p)return null;
 return Math.ceil((100-(part==='engine'?serviceHealth(s,mods):s[part]))*p.rate);
}
export function repairService(raw,mods,part){
 const s=serviceSetup(raw),cost=serviceCost(s,mods,part);if(cost===null||cost>s.credits)return null;
 s.credits-=cost;if(part==='engine')s.motors[key(mods)]=100;else s[part]=100;return s;
}
export function serviceDriveFactor(v){
 return 1-(100-clamp(v.serviceClutch??100,40,100))*.0015-(100-clamp(v.serviceGearbox??100,40,100))*.0015-(100-clamp(v.serviceTyres??100,40,100))*.001;
}
