import {ENGINE_PARTS,engineSetup,internalVariant,INTERNAL_PART_KEYS} from './engineUpgrades.js';
import {PART_PRICES} from './careerShop.js';
export function ownedEngineParts(raw,mods={}){
 const owned={};for(const [field,{options}]of Object.entries(ENGINE_PARTS)){const allowed=new Set(options.map(o=>o[0]));owned[field]=[...new Set(['stock',...(Array.isArray(raw?.[field])?raw[field]:[])] .filter(x=>allowed.has(x)))];}
 // Preserve existing fitted upgrades when introducing the ownership ledger.
 const fitted=engineSetup(mods);for(const field of Object.keys(ENGINE_PARTS)){const value=INTERNAL_PART_KEYS.includes(field)?internalVariant(fitted,field):fitted[field];if(!owned[field].includes(value))owned[field].push(value);}return owned;
}
export function ownsEnginePart(owned,field,variant){return Object.hasOwn(ENGINE_PARTS,field)&&(variant==='stock'||!!owned?.[field]?.includes(variant));}
export function enginePartPrice(field,variant){return Object.hasOwn(ENGINE_PARTS,field)&&ENGINE_PARTS[field].options.some(o=>o[0]===variant)?variant==='stock'?0:(PART_PRICES[field]||0)*(variant==='race'?2:1):null;}
// Temporary public alpha policy. Toggle off when the paid parts economy launches.
export const FREE_TESTING_PARTS=true;
export function purchaseEnginePart(owned,credits,field,variant,{free=false}={}){
 const listedPrice=enginePartPrice(field,variant),price=listedPrice===null?null:free?0:listedPrice;if(price===null||!Number.isFinite(credits)||credits<0)return null;if(ownsEnginePart(owned,field,variant))return{owned,credits,cost:0};if(credits<price)return null;const next={...owned,[field]:[...(owned[field]||['stock']),variant]};return{owned:field==='internals'?ownedEngineParts(next,{internals:variant}):next,credits:credits-price,cost:price};
}
