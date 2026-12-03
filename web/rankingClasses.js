import {engineSetup} from './engineUpgrades.js';
import {tuningKey} from './raceTuning.js';
export const RANKING_CLASSES=Object.freeze({stock:'Stock',tuned:'Tuned',open:'Swapped / Open',legacy:'Legacy · class unverified'});
// Called on the server's normalized, locked race selection. Cosmetics and
// wear do not change class; engine swaps always enter Open.
export function rankingClass(config){const parts=engineSetup(config.engineMods,config.car);if(parts.swap)return 'open';if(Object.values(parts).some(v=>v!=='stock')||config.gearbox&&config.gearbox!=='factory'||tuningKey(config.tuning)!==tuningKey({}))return 'tuned';return 'stock';}
export function recordClass(run){if(Object.hasOwn(RANKING_CLASSES,run.classId))return run.classId;if(run.engine&&run.engine!=='stock')return 'open';if(Object.entries(run.parts||{}).some(([k,v])=>k!=='swap'&&v!=='stock')||run.gearbox&&run.gearbox!=='factory')return 'tuned';
 // Old records did not retain slider settings. They cannot prove Stock.
 return 'legacy';}
