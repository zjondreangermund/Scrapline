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
export function tuningSetup(raw){const value={};for(const [key,part] of Object.entries(TUNING_PARTS)){const n=raw?.[key],legacy=part.options.findIndex(o=>o[0]===n);value[key]=typeof n==='number'&&Number.isFinite(n)?Math.round(Math.max(0,Math.min(10000,n))):legacy>=0?legacy*5000:5000;}return value;}
export function tuningAxis(raw,key){const n=raw?.[key];return ((typeof n==='number'&&Number.isFinite(n)?Math.max(0,Math.min(10000,n)):tuningSetup(raw)[key]??5000)-5000)/5000;}
export function tuningKey(raw){return Object.values(tuningSetup(raw)).join('-');}
export function tunedDrivetrain(config,raw){const ratio=1+.1*tuningAxis(raw,'finalDrive');return {...config,gears:config.gears.map(g=>g*ratio),maxSpeed:config.maxSpeed*ratio,shiftSeconds:config.shiftSeconds*(1-.25*tuningAxis(raw,'clutch'))};}
export function deliveryFactor(v){if(!v.setup)return 1;const rpm=Math.max(0,Math.min(1,(v.rpm-v.tune.idle)/(v.tune.rpmAtTop-v.tune.idle)));return (1+tuningAxis(v.setup,'powerBand')*(.24*rpm-.12))*(1-.08*tuningAxis(v.setup,'finalDrive'))*(1+.04*tuningAxis(v.setup,'ignition'))*(1+tuningAxis(v.setup,'mixture')*(.015-.045*rpm))*(1+tuningAxis(v.setup,'launchPreload')*(.10*Math.exp(-Math.max(0,v.launchAge||0)/2)-.025*Math.min(1,(v.speed||0)/60)));
}
