// Bounded, game-balanced setup choices; no client-supplied physics multipliers.
export const TUNING_PARTS=Object.freeze({
 ignition:{name:'Ignition timing',options:[['retarded','Retarded · cooler / pull ↓'],['balanced','Factory timing'],['advanced','Advanced · pull ↑ / heat ↑']]},
 mixture:{name:'Fuel mixture',options:[['lean','Lean · pull ↑ / heat ↑'],['balanced','Factory mixture'],['rich','Rich · cooler / high-RPM pull ↓']]},
 launchPreload:{name:'Launch preload',options:[['soft','Soft · wheelspin ↓ / launch punch ↓'],['balanced','Balanced preload'],['hard','Hard · launch punch ↑ / wheelspin ↑']]},
 aero:{name:'Aero balance',options:[['lowDrag','Low drag · top-end ↑ / spin recovery ↓'],['balanced','Balanced aero'],['grip','Grip · spin recovery ↑ / drag ↑']]},
 finalDrive:{name:'Final drive',options:[['short','Short · acceleration ↑ / top speed ↓'],['balanced','Balanced · factory gearing'],['long','Long · top speed ↑ / acceleration ↓']]},
 powerBand:{name:'Power delivery',options:[['low','Low-end · torque ↑ / high-RPM pull ↓'],['balanced','Balanced · broad delivery'],['high','High-end · high-RPM pull ↑ / low torque ↓']]},
 tyres:{name:'Tyre pressure',options:[['soft','Soft · spin recovery ↑ / rolling resistance ↑'],['balanced','Balanced · road pressure'],['firm','Firm · rolling resistance ↓ / spin recovery ↓']]},
 clutch:{name:'Clutch engagement',options:[['gentle','Gentle · shift recovery ↑ / engagement slower'],['balanced','Balanced · factory clutch'],['quick','Quick · engagement faster / bad-shift penalty ↑']]}
});
export function tuningSetup(raw){const value={};for(const [key,part] of Object.entries(TUNING_PARTS)){const n=raw?.[key],legacy=part.options.findIndex(o=>o[0]===n);value[key]=typeof n==='number'&&Number.isFinite(n)?Math.round(Math.max(0,Math.min(10000,n))):legacy>=0?legacy*5000:5000;}value.gearRatios=Array.from({length:10},(_,i)=>{const n=raw?.gearRatios?.[i];return typeof n==='number'&&Number.isFinite(n)?Math.round(Math.max(0,Math.min(10000,n))):5000;});return value;}
// Production multiplayer accepts only the eight original controls. Ratios
// are a solo/dyno feature; never trust a peer's ratio values.
export function onlineTuning(raw){const {gearRatios,...legacy}=tuningSetup(raw);return legacy;}
export function tuningAxis(raw,key){const n=raw?.[key];return ((typeof n==='number'&&Number.isFinite(n)?Math.max(0,Math.min(10000,n)):tuningSetup(raw)[key]??5000)-5000)/5000;}
export function tuningKey(raw){const normalized=tuningSetup(raw),legacy=Object.values(onlineTuning(normalized)).join('-');return normalized.gearRatios.every(n=>n===5000)?legacy:legacy+'-ratios-'+normalized.gearRatios.join('-');}
// Gear speed is the speed at the reference RPM, not a manufacturer tooth count.
export function tunedDrivetrain(config,raw){
 const ratio=1+.1*tuningAxis(raw,'finalDrive'),setup=tuningSetup(raw),gears=config.gears.map(g=>g*ratio),driveRatios=gears.map(()=>1);
 // Preserve the exact old drivetrain shape and arithmetic for all legacy
 // setups, especially multiplayer snapshots/prediction and old best times.
 if(setup.gearRatios.every(n=>n===5000))return {...config,gears,maxSpeed:config.maxSpeed*ratio,shiftSeconds:config.shiftSeconds*(1-.25*tuningAxis(raw,'clutch'))};
 for(let i=1;i<gears.length;i++){
  const stock=config.gears[i]*ratio,requested=stock/(1+.15*(setup.gearRatios[i-1]-5000)/5000);
  // Preserve ordered shifts; close ratios must never reverse the gear order.
  const lower=i>1?(config.gears[i-1]+config.gears[i])*.5*ratio:stock*.75;
  const upper=i<gears.length-1?(config.gears[i]+config.gears[i+1])*.5*ratio:stock*1.3;
  gears[i]=Math.max(lower+.001,Math.min(upper-.001,requested));driveRatios[i]=stock/gears[i];
 }
 return {...config,gears,driveRatios,maxSpeed:config.maxSpeed*ratio/(driveRatios.at(-1)||1),shiftSeconds:config.shiftSeconds*(1-.25*tuningAxis(raw,'clutch'))};
}
export function deliveryFactor(v){if(!v.setup)return 1;const rpm=Math.max(0,Math.min(1,(v.rpm-v.tune.idle)/(v.tune.rpmAtTop-v.tune.idle)));return (1+tuningAxis(v.setup,'powerBand')*(.24*rpm-.12))*(1-.08*tuningAxis(v.setup,'finalDrive'))*(1+.04*tuningAxis(v.setup,'ignition'))*(1+tuningAxis(v.setup,'mixture')*(.015-.045*rpm))*(1+tuningAxis(v.setup,'launchPreload')*(.10*Math.exp(-Math.max(0,v.launchAge||0)/2)-.025*Math.min(1,(v.speed||0)/60)));
}
