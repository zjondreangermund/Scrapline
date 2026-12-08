import {E36_OPTIONS,isE36Option} from './e36Catalog.js';
import {hasBumperFit,replacementBumperOptions} from './bodyBumperCatalog.js';
// Stable cosmetic IDs; used by both client and server.
export const MODULAR_OPTIONS=Object.freeze({
 roof:[['original','Source roof'],['single','Single glass sunroof'],['double','Double glass sunroof']],
 tint:[['original','Source glass'],['imported','Imported dark window tint'],['light','Light smoke'],['medium','Medium smoke'],['dark','Dark privacy']],
 front:[['original','Imported front bumper · factory pending'],['imported','Imported M-style front bumper'],['street','Street bumper · replaces factory'],['sport','Sport front lip'],['track','Track splitter'],...replacementBumperOptions],
 rear:[['original','Imported rear bumper · factory pending'],['imported','Imported M-style rear bumper'],['street','Street bumper · replaces factory'],['sport','Sport rear valance'],['track','Rear diffuser'],...replacementBumperOptions],
 skirts:[['original','Slim restoration sills · preview'],['imported','Imported oversized skirts'],['sport','Sport skirts'],['track','Track side extensions']],
 exhaust:[['original','Original exhaust'],['single','Single polished tip'],['twin','Twin polished tips'],['burnt','Burnt titanium tip']],
 lamps:[['original','Imported headlights · factory pending'],['imported','Imported projector-style headlights'],['clear','Clear headlight lenses'],['smoke','Smoked headlight lenses']],
 tails:[['original','Source rear lights'],['imported','Imported red rear lights'],['red','Red tail lights'],['smoke','Smoked tail lights']],
 spoiler:[['original','No spoiler (stock)'],['imported','Original imported spoiler'],['lip','Hatch lip extension'],['wing','Track wing']],
 mouldings:[['original','Factory black mouldings'],['paint','Imported body-colour mouldings']],
 mirrors:[['original','Original mirrors'],['paint','Body colour'],['black','Gloss black']]
});
export const stockSetup=()=>({roof:'original',tint:'original',front:'original',rear:'original',skirts:'original',exhaust:'original',lamps:'original',tails:'original',spoiler:'original',mirrors:'original',height:0});
export function modularSetup(value,defaultHeight=0){
 const src=value&&typeof value==='object'?value:{},out={};
 for(const [key,options] of Object.entries(MODULAR_OPTIONS))out[key]=[...options,...(E36_OPTIONS[key]||[])].some(([id])=>src[key]===id)?src[key]:'original';
 out.height=Number.isFinite(src.height)?Math.max(-20,Math.min(65,Math.round(src.height/5)*5)):defaultHeight;return out;
}

export function modularOptionsFor(id,key){
 if(id==='bmw-m3-e30'&&key==='tails')return [['original','Factory red / amber / white lenses'],['imported','Imported checker / clear lenses'],['red','Red lens finish'],['smoke','Smoked factory-pattern lenses']];
 if(id==='bmw-m3-e92'&&key==='mouldings')return [['original','Uniform body paint · preview'],['paint','Imported panel finish']];
 const e36=id==='bmw-e36',labels={front:'Factory standard coupe front bumper',rear:'Factory standard coupe rear bumper',skirts:'Factory plain sills',lamps:'Factory glass-covered headlights',spoiler:'No wing · standard coupe',tails:'Factory amber/red rear lights',tint:'Factory clear glass'};
 if(key==='mouldings'&&!e36)return [];return [...MODULAR_OPTIONS[key],...(e36?E36_OPTIONS[key]||[]:[])].map(([value,label])=>[value,value==='original'?(e36&&labels[key]||key==='skirts'&&'Source sills'||key==='spoiler'&&id!=='golf-mk1'&&'Source spoiler'||label):e36&&key==='spoiler'&&value==='imported'?'Imported M wing and badging':label]).filter(([value])=>(value!=='imported'||e36||key==='spoiler')&&(!e36||key!=='spoiler'||(['original','imported'].includes(value)||isE36Option(key,value)))&&(!['touring','circuit'].includes(value)||hasBumperFit(id,key)));
}
