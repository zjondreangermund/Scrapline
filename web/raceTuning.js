// Bounded, game-balanced setup choices; no client-supplied physics multipliers.
export const TUNING_PARTS=Object.freeze({
 finalDrive:{name:'Final drive',options:[['short','Short · acceleration ↑ / top speed ↓'],['balanced','Balanced · factory gearing'],['long','Long · top speed ↑ / acceleration ↓']]},
 powerBand:{name:'Power delivery',options:[['low','Low-end · torque ↑ / high-RPM pull ↓'],['balanced','Balanced · broad delivery'],['high','High-end · high-RPM pull ↑ / low torque ↓']]},
 tyres:{name:'Tyre pressure',options:[['soft','Soft · spin recovery ↑ / rolling resistance ↑'],['balanced','Balanced · road pressure'],['firm','Firm · rolling resistance ↓ / spin recovery ↓']]},
 clutch:{name:'Clutch engagement',options:[['gentle','Gentle · shift recovery ↑ / engagement slower'],['balanced','Balanced · factory clutch'],['quick','Quick · engagement faster / bad-shift penalty ↑']]}
});
export function tuningSetup(raw){const value={};for(const [key,part] of Object.entries(TUNING_PARTS))value[key]=part.options.some(o=>o[0]===raw?.[key])?raw[key]:'balanced';return value;}
export function tuningKey(raw){return Object.values(tuningSetup(raw)).join('-');}
export function tunedDrivetrain(config,raw){const s=tuningSetup(raw),ratio=s.finalDrive==='short'?.9:s.finalDrive==='long'?1.1:1;return {...config,gears:config.gears.map(g=>g*ratio),maxSpeed:config.maxSpeed*ratio,shiftSeconds:config.shiftSeconds*(s.clutch==='quick'?.75:s.clutch==='gentle'?1.25:1)};}
export function deliveryFactor(v){const s=v.setup;if(!s)return 1;const rpm=Math.max(0,Math.min(1,(v.rpm-v.tune.idle)/(v.tune.rpmAtTop-v.tune.idle))),band=s.powerBand==='low'?1.12-.24*rpm:s.powerBand==='high'?.88+.24*rpm:1;return band*(s.finalDrive==='short'?1.08:s.finalDrive==='long'?.92:1);}
